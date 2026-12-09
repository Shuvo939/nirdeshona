import { describe, expect, it } from "vitest";

import { checkUnsubToken, unsubToken } from "./token";

describe("unsubscribe token", () => {
  it("is bound to the user, the scope and the secret", async () => {
    const t = await unsubToken("user-1", "digest", "s3cret");
    expect(t).toHaveLength(32);
    expect(await checkUnsubToken("user-1", "digest", t, "s3cret")).toBe(true);
    expect(await checkUnsubToken("user-2", "digest", t, "s3cret")).toBe(false);
    expect(await checkUnsubToken("user-1", "all", t, "s3cret")).toBe(false);
    expect(await checkUnsubToken("user-1", "digest", t, "other")).toBe(false);
    expect(await checkUnsubToken("user-1", "digest", "short", "s3cret")).toBe(false);
  });
});
