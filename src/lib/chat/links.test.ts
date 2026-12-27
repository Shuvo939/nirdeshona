import { describe, expect, it } from "vitest";

import { chatTarget, isPhone, linkTarget, pageUnder, readTarget } from "./links";

const ID = "0b5c1a52-7a0e-4b55-9d5e-2f3f5f1f0a11";

describe("chat addresses", () => {
  it("knows what each address opens", () => {
    expect(chatTarget("/bn/messages")).toBe("list");
    expect(chatTarget("/messages/")).toBe("list");
    expect(chatTarget(`/en/messages/${ID}`)).toBe(ID);
    expect(chatTarget("/bn/messages/settings")).toBe("settings");
    expect(chatTarget("/bn/messages/disha")).toBe("disha");
    expect(chatTarget("/bn/docs/learners/messages")).toBeNull();
    expect(chatTarget("/bn/messages/nothing")).toBeNull();
    expect(chatTarget("/bn/study/tutor")).toBeNull();
    expect(linkTarget("/bn/study/tutor")).toBe("disha");
    expect(linkTarget("/bn/study/pdf")).toBeNull();
  });
  it("reads only our own ?chat= values", () => {
    expect(readTarget(ID)).toBe(ID);
    expect(readTarget("disha")).toBe("disha");
    for (const v of [null, "", "../admin", "javascript:1", `${ID}x`]) expect(readTarget(v)).toBeNull();
  });
  it("opens over the page someone came from, only if it is ours", () => {
    expect(pageUnder("https://nirdeshona.com/bn/study?x=1", "nirdeshona.com", "bn")).toBe("/bn/study?x=1");
    for (const r of [null, "nonsense", "https://evil.test/bn/study", "https://nirdeshona.com/bn/login?next=/bn/messages", "https://nirdeshona.com/bn/messages"]) expect(pageUnder(r, "nirdeshona.com", "en")).toBe("/en");
  });
  it("tells phones apart", () => {
    const h = (o: Record<string, string>) => new Headers(o);
    expect(isPhone(h({ "sec-ch-ua-mobile": "?1" }))).toBe(true);
    expect(isPhone(h({ "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148" }))).toBe(true);
    expect(isPhone(h({ "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140" }))).toBe(false);
  });
});
