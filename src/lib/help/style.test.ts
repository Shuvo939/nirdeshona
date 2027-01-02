import { describe, expect, it } from "vitest";

import { PLAIN_STYLE, readStyle, styleNote, styleReply, styleSaid } from "./style";

describe("how somebody likes the answers", () => {
  it.each([
    ["এখন থেকে ছোট করে উত্তর দিও", { length: "short" }],
    ["সবসময় সংক্ষেপে বলবে", { length: "short" }],
    ["উত্তর বিস্তারিত দেবেন", { length: "long" }],
    ["From now on keep your answers short", { length: "short" }],
    ["আমাকে তুমি করে বলো", { address: "tumi" }],
    ["আমাকে আপনি করে বলবেন", { address: "apni" }],
    ["তুমি করে বলবেন না", { address: "apni" }],
    ["আপনি করে না, তুমি করে বলো", { address: "tumi" }],
    ["ekhon theke amake tumi kore bolo", { address: "tumi" }],
    ["অঙ্কে আগে ইঙ্গিত দিও, উত্তর পরে", { first: "hint" }],
    ["সবসময় সরাসরি উত্তর দেবে", { first: "direct" }],
    ["এখন থেকে তুমি করে বলো আর ছোট করে উত্তর দিও", { address: "tumi", length: "short" }],
    ["এখন থেকে আগের মতো উত্তর দিও", PLAIN_STYLE],
  ])("%s", (said, want) => expect(styleSaid(said)).toEqual(want));

  it.each(["সংক্ষেপে বলো", "আরও ছোট করে বলো", "ছোট প্রশ্নের উত্তর দাও", "তুমি বলো সালোকসংশ্লেষণ কী", "তুমি কে?", "বিস্তারিত বলো", "একটা ইঙ্গিত দাও", "always ব্যবহার করে বাক্য বানাও", "এখন থেকে কী পড়ব?", "আপনি কেমন আছেন", "short note on ICT", "সবসময় ছোট পোশাক পরা ভালো"])("not: %s", (m) => expect(styleSaid(m)).toBeNull());

  it("is read safely, told to the AI only when chosen, and said back", () => {
    expect(readStyle({ length: "huge", first: "hint" })).toEqual({ ...PLAIN_STYLE, first: "hint" });
    expect(readStyle(null)).toEqual(PLAIN_STYLE);
    expect(styleNote(PLAIN_STYLE)).toBe("");
    expect(styleNote({ ...PLAIN_STYLE, address: "tumi" })).toContain("তুমি");
    expect(styleReply({ length: "short" }, PLAIN_STYLE, "bn", true)).toContain("ছোট করে উত্তর দেব");
    expect(styleReply({ length: "short" }, PLAIN_STYLE, "bn", false)).toContain("অস্থায়ী");
  });
});
