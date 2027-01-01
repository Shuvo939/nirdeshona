import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { db } from "@/lib/db";
import { ictProjects, reports, users } from "@/lib/db/schema";
import { fileReport, listReportGroups } from "@/lib/reports";

import { createProject, listProjects, updateProject } from "./progress";
import { blockShare, endShare, sharedCode, shareOf, shareProject } from "./share";

vi.mock("server-only", () => ({}));

/* A project's read-only link, on a real database (ITEST=1). */
describe.runIf(process.env.ITEST)("sharing code", () => {
  const me = `t-${randomUUID()}`;
  const other = `t-${randomUUID()}`;
  let id = "";
  beforeAll(async () => {
    await db.insert(users).values([me, other].map((x) => ({ id: x, name: "Test", email: `${x}@example.com` })));
    const r = await createProject(me, { title: "P", kind: "c", files: [{ name: "main.c", code: "one" }, { name: "tests.json", code: "[]" }] });
    id = "id" in r ? r.id! : "";
  });
  afterAll(async () => {
    await db.delete(reports).where(eq(reports.reporterId, other));
    for (const x of [me, other]) await db.delete(users).where(eq(users.id, x));
  });

  it("only the owner makes, sees and ends the link; it shows the project as it is now, without tests or a name", async () => {
    expect(await shareProject(other, id)).toEqual({ error: "not_found" });
    expect(await shareOf(other, id)).toBeUndefined();
    expect(await shareOf(me, id)).toBeNull();
    // Two taps at once give one link.
    const [a, b] = await Promise.all([shareProject(me, id), shareProject(me, id)]);
    expect(a).toEqual(b);
    const link = "id" in a ? a.id : "";
    await updateProject(me, id, { files: [{ name: "main.c", code: "two" }, { name: "tests.json", code: "[]" }] });
    const seen = await sharedCode(link);
    expect(seen).toMatchObject({ title: "P", kind: "c", files: [{ name: "main.c", code: "two" }] });
    expect(JSON.stringify(seen)).not.toContain(me);
    expect((await listProjects(me))[0].shared).toBe(true);
    expect(await endShare(other, id)).toBe(false);
    expect(await sharedCode(link)).not.toBeNull();
    expect(await endShare(me, id)).toBe(true);
    expect(await sharedCode(link)).toBeNull();
    expect((await listProjects(me))[0].shared).toBe(false);
    const again = await shareProject(me, id);
    expect("id" in again && again.id !== link).toBe(true);
    expect(await sharedCode(link)).toBeNull();
  });

  it("a report reaches the staff; once they close it the project can't be shared again", async () => {
    const link = (await shareOf(me, id))!;
    const say = { type: "code" as const, id: link, reason: "abuse" as const, note: "" };
    expect(await fileReport(me, say)).toBe("not_found"); // nobody reports their own
    expect(await fileReport(other, say)).toBe("ok");
    const { rows } = await listReportGroups({ status: "open", type: "code", page: 1 });
    expect(rows.find((r) => r.id === link)).toMatchObject({ title: "P", link: `/bn/ict/code/shared/${link}`, targetStatus: "visible" });
    await blockShare(link);
    expect(await sharedCode(link)).toBeNull();
    expect(await shareProject(me, id)).toEqual({ error: "blocked" });
  });

  it("goes with its project", async () => {
    const r = await createProject(me, { title: "Q", kind: "web", files: [{ name: "index.html", code: "x" }] });
    const q = "id" in r ? r.id! : "";
    const s = await shareProject(me, q);
    await db.delete(ictProjects).where(eq(ictProjects.id, q));
    expect(await sharedCode("id" in s ? s.id : "")).toBeNull();
  });
});
