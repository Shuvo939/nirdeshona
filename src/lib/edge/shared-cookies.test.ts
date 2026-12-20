import { describe, expect, it } from "vitest";

import { onSharedHost, shareCookies, shareSetCookie } from "./shared-cookies.mjs";

describe("one sign-in across subdomains", () => {
  it("knows the site's hosts", () => {
    expect(onSharedHost("nirdeshona.com")).toBe(true);
    expect(onSharedHost("blog.nirdeshona.com")).toBe(true);
    expect(onSharedHost("evilnirdeshona.com")).toBe(false);
    expect(onSharedHost("localhost")).toBe(false);
  });

  it("adds the domain to the site's own cookies only", () => {
    expect(shareSetCookie("__Secure-nd.session_token=abc; Path=/; HttpOnly; Secure; SameSite=Lax")).toBe(
      "__Secure-nd.session_token=abc; Path=/; HttpOnly; Secure; SameSite=Lax; Domain=nirdeshona.com",
    );
    expect(shareSetCookie("nd.in=; Path=/; Max-Age=0")).toContain("Domain=nirdeshona.com");
    expect(shareSetCookie("nd_locale=bn; Path=/")).toContain("Domain=nirdeshona.com");
    expect(shareSetCookie("nd.in=1; Path=/; Domain=nirdeshona.com")).toBe("nd.in=1; Path=/; Domain=nirdeshona.com");
    expect(shareSetCookie("cf_clearance=x; Path=/")).toBe("cf_clearance=x; Path=/");
  });

  it("moves an old host-only login to the domain once", () => {
    const r = shareCookies("__Secure-nd.session_token=tok; nd.in=1; other=x");
    expect(r.header).toBe("__Secure-nd.session_token=tok; nd.in=1; other=x");
    expect(r.fix).toContain("__Secure-nd.session_token=; Path=/; Max-Age=0; Secure");
    expect(r.fix).toContain("__Secure-nd.session_token=tok; Domain=nirdeshona.com; Path=/; Max-Age=2592000; SameSite=Lax; Secure; HttpOnly");
    expect(r.fix.some((l: string) => l.startsWith("nd.in=1; Domain="))).toBe(true);
    expect(r.fix.some((l: string) => l.startsWith("other="))).toBe(false);
    expect(r.fix.at(-1)).toMatch(/^nd\.d=1; Domain=nirdeshona\.com/);
  });

  it("does nothing more once moved, and nothing for visitors without cookies", () => {
    expect(shareCookies("nd.d=1; __Secure-nd.session_token=tok").fix).toEqual([]);
    expect(shareCookies("").fix).toEqual([]);
    expect(shareCookies("_ga=1").fix).toEqual([]);
  });

  it("keeps the newer copy when a name comes twice and deletes the host-only one", () => {
    const r = shareCookies("__Secure-nd.session_token=old; nd.d=1; __Secure-nd.session_token=new");
    expect(r.header).toBe("__Secure-nd.session_token=new; nd.d=1");
    expect(r.fix).toEqual(["__Secure-nd.session_token=; Path=/; Max-Age=0; Secure"]);
    expect(r.changed).toBe(true);
  });
});
