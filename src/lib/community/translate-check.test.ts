import { expect, it } from "vitest";

import { readItems, translatePrompt, translationProblem } from "./translate-check";

it("a translation keeps every sentence, link, mention, number and emoji", () => {
  const src = "@rafi_99 see https://nirdeshona.com/bn/blog 😊. My marks went from 62 to 81. I sleep 7 hours now.";
  const good = "@rafi_99 দেখো https://nirdeshona.com/bn/blog 😊। আমার নম্বর ৬২ থেকে ৮১ হয়েছে। এখন আমি ৭ ঘণ্টা ঘুমাই।";
  expect(translationProblem(src, good, "bn")).toBeNull();
  expect(translationProblem(src, good.replace("৮১", "৮০"), "bn")).toBe("number changed");
  expect(translationProblem(src, good.replace("@rafi_99", "@রাফি"), "bn")).toBe("mention changed");
  expect(translationProblem(src, good.replace("😊", ""), "bn")).toBe("emoji changed");
  expect(translationProblem(src, good.replace("/bn/blog", "/blog"), "bn")).toBe("link changed");
  expect(translationProblem(src, "", "bn")).toBe("empty");
  expect(translationProblem("Great post. It helped me a lot today. Please write more.", "দারুণ লেখা ছিল এটা সত্যিই ভালো।", "bn")).toBe("sentence missing");
  expect(translationProblem("অনেক সুন্দর লেখা, ধন্যবাদ!", "অনেক সুন্দর লেখা, ধন্যবাদ!", "en")).toBe("language");
});

it("matches replies to comments by short ids", () => {
  const items = [{ id: "uuid-a", text: "one" }, { id: "uuid-b", text: "two" }];
  expect(translatePrompt(items, "bn").user).not.toContain("uuid");
  expect([...readItems('{"items":[{"id":"2","text":"দুই"},{"id":"9","text":"x"},{"id":"1","text":" "}]}', items)]).toEqual([["uuid-b", "দুই"]]);
});
