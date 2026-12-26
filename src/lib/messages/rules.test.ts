import { describe, expect, it } from "vitest";

import { isSchoolStudent, isUnread, pair, sendProblem, startProblem, type Party } from "./rules";

const old = new Date("2026-01-01");
const now = new Date("2026-12-10T12:00:00Z");
const p = (o: Partial<Party> = {}): Party => ({ id: "u" + Math.random(), role: "student", banned: false, createdAt: old, levelSlug: null, accountType: "general", messagesFrom: "all", ...o });

describe("minor safety", () => {
  const kid = p({ id: "kid", levelSlug: "class-8", accountType: "student" });
  it("treats class 6 to HSC as school students, never staff or teachers", () => {
    expect(isSchoolStudent(kid)).toBe(true);
    expect(isSchoolStudent(p({ levelSlug: "admission" }))).toBe(false);
    expect(isSchoolStudent(p({ levelSlug: "hsc", role: "teacher" }))).toBe(false);
    expect(isSchoolStudent(p({ levelSlug: "ssc", accountType: "teacher" }))).toBe(false);
  });
  it("blocks other adults both ways", () => {
    const adult = p({ id: "adult" });
    expect(startProblem(adult, kid, false, now)).toBe("minor");
    expect(startProblem(kid, adult, false, now)).toBe("minor");
    expect(sendProblem(adult, kid, false, "hi", 0, false)).toBe("minor");
  });
  it("blocks two school students talking privately", () => {
    expect(startProblem(kid, p({ levelSlug: "ssc" }), false, now)).toBe("minor");
  });
  it("lets only the team talk with students", () => {
    expect(startProblem(kid, p({ role: "teacher" }), false, now)).toBeNull();
  });
  it("no links to or from a student, except from staff", () => {
    expect(sendProblem(kid, p({ role: "teacher" }), false, "https://x.org", 0, false)).toBe("link");
    expect(sendProblem(p({ role: "editor" }), kid, false, "https://nirdeshona.com/help", 0, false)).toBeNull();
    expect(sendProblem(p(), p(), false, "https://x.org", 0, false)).toBeNull();
  });
});

describe("start and send", () => {
  it("self, banned and blocked", () => {
    const a = p({ id: "a" });
    expect(startProblem(a, a, false, now)).toBe("self");
    expect(startProblem(a, p({ banned: true }), false, now)).toBe("unavailable");
    expect(startProblem(a, p(), true, now)).toBe("blocked");
    expect(sendProblem(a, p(), true, "x", 0, false)).toBe("blocked");
  });
  it("respects who may write to me", () => {
    expect(startProblem(p(), p({ messagesFrom: "none" }), false, now)).toBe("closed");
    expect(startProblem(p(), p({ messagesFrom: "tutors" }), false, now)).toBe("closed");
    expect(startProblem(p({ role: "teacher" }), p({ messagesFrom: "tutors" }), false, now)).toBeNull();
    expect(startProblem(p({ role: "editor" }), p({ messagesFrom: "none" }), false, now)).toBeNull();
  });
  it("new accounts wait a day unless trusted", () => {
    const fresh = new Date(now.getTime() - 3600_000);
    expect(startProblem(p({ createdAt: fresh }), p(), false, now)).toBe("new_account");
    expect(startProblem(p({ createdAt: fresh, role: "teacher" }), p(), false, now)).toBeNull();
  });
  it("the starter waits for a reply after three messages", () => {
    expect(sendProblem(p(), p(), false, "x", 2, true)).toBeNull();
    expect(sendProblem(p(), p(), false, "x", 3, true)).toBe("wait");
    expect(sendProblem(p(), p(), false, "x", 3, false)).toBeNull();
  });
});

describe("helpers", () => {
  it("pair is order-independent", () => {
    expect(pair("b", "a")).toEqual(["a", "b"]);
    expect(pair("a", "b")).toEqual(["a", "b"]);
  });
  it("unread", () => {
    const t = new Date("2026-12-10");
    expect(isUnread({ lastSenderId: "x", lastMessageAt: t }, "me", null)).toBe(true);
    expect(isUnread({ lastSenderId: "me", lastMessageAt: t }, "me", null)).toBe(false);
    expect(isUnread({ lastSenderId: "x", lastMessageAt: t }, "me", new Date("2026-12-11"))).toBe(false);
    expect(isUnread({ lastSenderId: null, lastMessageAt: t }, "me", null)).toBe(false);
  });
});
