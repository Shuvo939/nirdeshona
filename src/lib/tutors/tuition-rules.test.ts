import { describe, expect, it } from "vitest";

import { applyProblem, canSetApplication, isListed, normalizePhone, seesPosterPhone, TuitionInput } from "./tuition-rules";

const later = new Date(Date.now() + 86400_000);
const post = { status: "open", expiresAt: later, authorId: "p", tutorGender: "any" };
const tutor = { userId: "t", status: "verified", gender: "male" as string | null };

describe("tuition rules", () => {
  it("normalises Bangladeshi mobile numbers", () => {
    expect(normalizePhone("01712-345678")).toBe("01712345678");
    expect(normalizePhone("+8801812345678")).toBe("01812345678");
    expect(normalizePhone("০১৯১২৩৪৫৬৭৮")).toBe("01912345678");
    expect(normalizePhone("01212345678")).toBeNull();
    expect(normalizePhone("1712345678")).toBeNull();
  });

  it("validates a post", () => {
    const base = { levelSlug: "ssc", subjects: "গণিত, ইংরেজি", medium: "bangla", mode: "home", district: "dhaka", salary: 6000, daysPerWeek: 4, phone: "01712345678" };
    expect(TuitionInput.safeParse(base).success).toBe(true);
    expect(TuitionInput.safeParse({ ...base, phone: "12345" }).success).toBe(false);
    expect(TuitionInput.safeParse({ ...base, salary: 100 }).success).toBe(false);
    expect(TuitionInput.safeParse({ ...base, daysPerWeek: 8 }).success).toBe(false);
    expect(TuitionInput.safeParse({ ...base, subjects: "" }).success).toBe(false);
  });

  it("shows the poster's phone only to the poster and shortlisted or hired tutors", () => {
    expect(seesPosterPhone(null, post, null)).toBe(false);
    expect(seesPosterPhone({ id: "p" }, post, null)).toBe(true);
    expect(seesPosterPhone({ id: "t" }, post, null)).toBe(false);
    expect(seesPosterPhone({ id: "t" }, post, { status: "sent" })).toBe(false);
    expect(seesPosterPhone({ id: "t" }, post, { status: "declined" })).toBe(false);
    expect(seesPosterPhone({ id: "t" }, post, { status: "shortlisted" })).toBe(true);
    expect(seesPosterPhone({ id: "t" }, post, { status: "hired" })).toBe(true);
  });

  it("lets only verified tutors apply to open posts", () => {
    expect(applyProblem(post, tutor)).toBeNull();
    expect(applyProblem({ ...post, authorId: "t" }, tutor)).toBe("own");
    expect(applyProblem(post, { ...tutor, status: "pending" })).toBe("not_verified");
    expect(applyProblem({ ...post, status: "filled" }, tutor)).toBe("not_open");
    expect(applyProblem({ ...post, expiresAt: new Date(Date.now() - 1000) }, tutor)).toBe("not_open");
    expect(applyProblem({ ...post, tutorGender: "female" }, tutor)).toBe("gender");
    expect(isListed({ status: "open", expiresAt: later })).toBe(true);
  });

  it("moves applications sensibly", () => {
    expect(canSetApplication("sent", "shortlisted")).toBe(true);
    expect(canSetApplication("shortlisted", "hired")).toBe(true);
    expect(canSetApplication("withdrawn", "shortlisted")).toBe(false);
    expect(canSetApplication("hired", "declined")).toBe(false);
  });
});
