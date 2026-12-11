import { writeFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { renderEmail } from "./template";

describe("renderEmail", () => {
  const out = renderEmail({
    to: "a@b.c",
    subject: "Test <subject>",
    eyebrow: "Account security",
    heading: "New sign-in from a device we haven't seen",
    body: "Your account was just signed in to from a new device.\n\nIf this wasn't you, change your password <script>.",
    code: "123456",
    details: [
      { label: "Device", value: "Chrome · Android" },
      { label: "Time", value: "11 Dec 2026, 21:40 (Bangladesh time)" },
    ],
    items: ["2 replies to your comments or questions", "1 exam result is ready"],
    cta: { label: "Review your devices", url: "https://nirdeshona.com/bn/account#security" },
    footnote: "Not you? Change your password right away.",
    unsubscribeUrl: "https://nirdeshona.com/api/email/unsubscribe?u=1&s=all&t=x",
  });

  it("uses the logo and escapes text", () => {
    expect(out.html).toContain("/brand/logo.png");
    expect(out.html).not.toContain("<script>");
    expect(out.html).toContain("&lt;script&gt;");
    if (process.env.EMAIL_PREVIEW) writeFileSync(process.env.EMAIL_PREVIEW, out.html);
  });

  it("is English and shows every block", () => {
    expect(out.html).toContain('<html lang="en">');
    expect(out.html).not.toMatch(/[ঀ-৿]/); // no Bengali in the layout
    for (const s of ["Account security", "Chrome · Android", "1 exam result is ready", "Review your devices", "Unsubscribe"]) expect(out.html).toContain(s);
    expect(out.text).toContain("Your code: 123456");
    expect(out.text).toContain("Device: Chrome · Android");
    expect(out.text).toContain("- 1 exam result is ready");
  });

  it("leaves out empty blocks", () => {
    const plain = renderEmail({ to: "a@b.c", subject: "s", heading: "h", body: "b" });
    expect(plain.html).not.toContain("Your code");
    expect(plain.html).not.toContain("Unsubscribe");
    expect(plain.html).not.toContain("Button not working");
  });
});
