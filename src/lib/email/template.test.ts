import { writeFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { renderEmail } from "./template";

describe("renderEmail", () => {
  const out = renderEmail({
    to: "a@b.c",
    subject: "Test <subject>",
    heading: "আপনার অ্যাকাউন্টে নতুন লগইন",
    body: "Chrome · Android থেকে লগইন হয়েছে।\n\nএটা আপনি না হলে পাসওয়ার্ড বদলান <script>.",
    code: "123456",
    cta: { label: "ডিভাইসগুলো দেখুন", url: "https://nirdeshona.com/bn/account#security" },
    footnote: "আপনি এই ই-মেইল চাননি? উপেক্ষা করুন।",
  });

  it("uses the logo and escapes text", () => {
    expect(out.html).toContain("/brand/logo.png");
    expect(out.html).not.toContain("<script>");
    expect(out.html).toContain("&lt;script&gt;");
    expect(out.text).toContain("123456");
    if (process.env.EMAIL_PREVIEW) writeFileSync(process.env.EMAIL_PREVIEW, out.html);
  });
});
