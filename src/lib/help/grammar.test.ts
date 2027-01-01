import { describe, expect, it, vi } from "vitest";

import { kitContent } from "@/lib/course-kit/all";
import { byKeyIn } from "@/lib/course-kit/content";
import { readKey } from "@/lib/course-kit/kit";

import { ALL_RULES, grammarReply, sentenceIn, TOPIC_LABS, TOPIC_RULES } from "./grammar";

vi.mock("server-only", () => ({}));

describe("grammar from our own rules", () => {
  it("leads every rule to a real lesson, and every topic to real rules and labs", async () => {
    const courses = [await kitContent("eng2"), await kitContent("eng1")];
    const lessons = new Set(courses.flatMap((c) => c.units.flatMap((u) => u.lessons.map((l) => `${c.kit.path}/${u.slug}/${l.slug}`))));
    expect(ALL_RULES.filter((r) => !lessons.has(r.path)).map((r) => `${r.ref} ${r.path}`)).toEqual([]);
    expect(new Set(ALL_RULES.map((r) => r.ref)).size).toBe(ALL_RULES.length);
    expect(TOPIC_RULES.filter((t) => !ALL_RULES.some((r) => r.ref === t))).toEqual([]);
    expect(TOPIC_LABS.filter((l) => !(courses[0]!.homeLabs as string[]).includes(l))).toEqual([]);
    expect(byKeyIn(courses[0]!, "m5/passive-verbs")?.lesson.title).toBeTruthy();
    expect(readKey("m5/passive-verbs")?.kit.id).toBe("eng2");
  });

  it("answers a why from the rule, and offers the sentence itself after it", () => {
    const r = grammarReply("The letter was written by him, এই বাক্যটা passive কেন?")!;
    expect(r.text).toContain("passive");
    expect(r.from?.path).toBe("/english-2nd/right-form-of-verbs/passive-verbs");
    expect(r.suggestions).toHaveLength(1);
    expect(grammarReply("narration-এর নিয়ম কী?")?.from?.path).toMatch(/narration/);
    expect(grammarReply("had better এর পরে base form কেন?")?.text).toContain("base form");
  });

  it("looks at a text for what the rules can see, and asks for the text when it is missing", () => {
    expect(grammarReply("আমার narration-টা দেখো")?.text).toMatch(/^লেখাটা এখানে দাও/);
    const r = grammarReply("আমার narration-টা দেখো: he said that that he was ill and could not come to school")!;
    expect(r.text).toContain("Capital letter");
    // Nothing the rules can see: the teacher reads it, nobody says "all right".
    expect(grammarReply("আমার narration-টা দেখো: He said that he was ill and could not come.")).toBeNull();
  });

  it("keeps out of other subjects, other languages and ordinary talk", () => {
    for (const q of ["passive immunity কখন হয়?", "passive transport কেন হয়?", "Why is this sentence passive?", "আমার ফলাফল দেখো", "কমা কেন?", "simple pendulum-এর নিয়ম কী?", "articles পড়ার নিয়ম কী? আমি প্রতিদিন অনেকগুলো পত্রিকার লেখা পড়ি কিন্তু মনে রাখতে পারি না একদমই", "আইসিটি কী?"]) expect(grammarReply(q), q).toBeNull();
    expect(sentenceIn("কেন had better হয়")).toBeNull();
  });
});
