import { expect, it } from "vitest";

import { chatText, lean } from "./chat-text";

const turn = (i: number, text = "উত্তর") => ({ id: i, from: i % 2 ? ("agent" as const) : ("user" as const), text, ...(i % 2 && { sig: "s", suggestions: ["a"], of: "o", ref: "r" }) });

it("older answers go without what only the newest need, and keep what rates them", () => {
  const out = lean(Array.from({ length: 30 }, (_, i) => turn(i)));
  expect(out).toHaveLength(30);
  expect(out[1]).toMatchObject({ sig: undefined, suggestions: undefined, of: undefined, ref: "r" });
  expect(out[29]).toMatchObject({ sig: "s", suggestions: ["a"], of: "o" });
});
it("a long conversation stays under what the server takes, its newest part whole", () => {
  const out = lean(Array.from({ length: 260 }, (_, i) => turn(i, "ক".repeat(6000))));
  expect(JSON.stringify(out).length).toBeLessThan(300_000);
  expect(out.at(-1)).toMatchObject({ id: 259 });
  expect(lean(Array.from({ length: 260 }, (_, i) => turn(i)))).toHaveLength(200);
});
it("as a text", () => {
  expect(chatText({ title: "হাব", when: "২ জানুয়ারি", msgs: [{ from: "user", text: "হাব কী?", photo: true }, { from: "agent", text: "একটি যন্ত্র।" }] }, "bn")).toBe("হাব\n২ জানুয়ারি\n\nআমি:\n[ছবি] হাব কী?\n\nদিশা:\nএকটি যন্ত্র।");
});
