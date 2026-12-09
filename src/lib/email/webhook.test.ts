import { describe, expect, it } from "vitest";

import { classify, svixSign, verifySvix } from "./webhook";

const secret = `whsec_${btoa("a-test-secret-of-some-length!!")}`;

describe("verifySvix", () => {
  it("accepts a correct signature and rejects tampering, age and junk", async () => {
    const now = 1_765_000_000_000;
    const ts = String(now / 1000);
    const body = '{"type":"email.delivered"}';
    const sig = await svixSign(secret, "msg_1", ts, body);
    const h = { id: "msg_1", timestamp: ts, signature: `v1,bogus v1,${sig}` };
    expect(await verifySvix(secret, h, body, now)).toBe(true);
    expect(await verifySvix(secret, h, body + " ", now)).toBe(false);
    expect(await verifySvix(secret, h, body, now + 400_000)).toBe(false);
    expect(await verifySvix(secret, { ...h, signature: null }, body, now)).toBe(false);
    expect(await verifySvix(secret, { ...h, signature: `v2,${sig}` }, body, now)).toBe(false);
  });
});

describe("classify", () => {
  it("maps events", () => {
    expect(classify({ type: "email.delivered" })).toEqual({ status: "delivered", suppress: false });
    expect(classify({ type: "email.complained" })).toEqual({ status: "complained", suppress: true });
    expect(classify({ type: "email.bounced", data: { bounce: { type: "Permanent" } } })).toEqual({ status: "bounced", suppress: true });
    expect(classify({ type: "email.bounced", data: { bounce: { type: "Transient" } } })).toEqual({ status: "bounced", suppress: false });
    expect(classify({ type: "email.opened" })).toEqual({ status: null, suppress: false });
  });
});
