import { describe, expect, it } from "vitest";

import { isBotAgent, isScannerPath } from "./bots";

describe("isScannerPath", () => {
  it.each(["/wp-admin", "/wp-login.php", "/bn/wp-admin/setup.php", "/.env", "/xmlrpc.php", "/.git/config", "/index.php", "/cgi-bin/luci", "/phpmyadmin/"])("blocks %s", (p) => {
    expect(isScannerPath(p)).toBe(true);
  });
  it.each(["/", "/bn", "/bn/health/nutrition/vitamin-d", "/en/courses/study-smart", "/bn/exams", "/bn/legal/php-basics-for-lawyers"])("lets %s through", (p) => {
    expect(isScannerPath(p)).toBe(false);
  });
});

describe("isBotAgent", () => {
  const chrome = "Mozilla/5.0 (Linux; Android 14; SM-A146B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
  const safari = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
  it("accepts real browsers", () => {
    expect(isBotAgent(chrome)).toBe(false);
    expect(isBotAgent(safari)).toBe(false);
  });
  it.each([
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36",
    "curl/8.5.0",
    "python-requests/2.32.3",
    "",
  ])("rejects %s", (ua) => {
    expect(isBotAgent(ua)).toBe(true);
  });
});
