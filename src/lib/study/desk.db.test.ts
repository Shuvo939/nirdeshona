import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

import { DESK_TOOLS } from "./tools";

describe.runIf(process.env.ITEST)("a study tool's start (local Postgres)", () => {
  // The page gets it as it is, Disha through JSON: a Date or a Map in it would differ there.
  it("is the same after a trip through JSON, for a member and a guest", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { eq } = await import("drizzle-orm");
    const { deskData } = await import("./desk");
    const id = `itest-desk-${Date.now()}`;
    await db.insert(s.users).values({ id, name: "Desk test", email: `${id}@example.invalid`, emailVerified: true });
    try {
      for (const who of [null, id])
        for (const tool of DESK_TOOLS) {
          const data = await deskData(tool, "bn", who, { run: "00000000-0000-4000-8000-000000000000" });
          expect(data.tool, tool).toBe(tool);
          expect(JSON.parse(JSON.stringify(data)), `${tool} ${who ? "member" : "guest"}`).toEqual(data);
        }
    } finally {
      await db.delete(s.users).where(eq(s.users.id, id));
    }
  });
});
