import { describe, expect, it } from "vitest";

import { sessionTokenFrom } from "./session-token";

describe("sessionTokenFrom", () => {
  it("reads the token part of the signed cookie", () => {
    expect(sessionTokenFrom("nd_locale=bn; nd.session_token=abc123.c2ln%3D; nd.in=1")).toBe("abc123");
    expect(sessionTokenFrom("__Secure-nd.session_token=xyz.sig")).toBe("xyz");
    expect(sessionTokenFrom("nd_locale=bn")).toBeNull();
    expect(sessionTokenFrom(null)).toBeNull();
  });
});
