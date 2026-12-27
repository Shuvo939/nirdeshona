import { describe, expect, it } from "vitest";

import { cleanReport, pageOf } from "./report-rules";
import { topicOf } from "./topics";

describe("what a report on Disha keeps", () => {
  it("leaves out phone numbers, e-mail, links and the reader's name", () => {
    expect(cleanReport("আমি রাফি আহমেদ, ফোন ০১৭১২৩৪৫৬৭৮, rafi@x.com, https://a.b/c", "রাফি আহমেদ", 500)).toBe("আমি [name] [name], ফোন [phone], [email], [link]");
    expect(cleanReport("Hello Rafi! rafid is a word", "Rafi Al", 500)).toBe("Hello [name]! rafid is a word");
    expect(cleanReport("x".repeat(50), "a.b*c (d", 10)).toHaveLength(10);
  });
  it("keeps the kind of page, never a person's", () => {
    expect(pageOf("/bn/u/rafi-ahmed")).toBe("/u");
    expect(pageOf("/bn/messages/3f1c2a9e-1111-2222-3333-444455556666")).toBe("/messages");
    expect(pageOf("/en/ict/ch3/logic-gates?x=1")).toBe("/ict/ch3/logic-gates");
    expect(pageOf("/bn/exams/attempt/3f1c2a9e-1111-2222-3333-444455556666")).toBe("/exams/attempt/:id");
    expect(pageOf("/bn")).toBe("/");
    expect(pageOf(undefined)).toBeNull();
  });
  it("sorts a question by what it is about", () => {
    expect(topicOf("আমার ক্রেডিট কত বাকি?", "kb", null)).toBe("credits");
    expect(topicOf("প্রো প্ল্যানের দাম কত?", "data", null)).toBe("plans");
    expect(topicOf("সালোকসংশ্লেষণ কী?", "ai", null)).toBe("study");
    expect(topicOf("মন খারাপ", "chat", null)).toBe("talk");
    expect(topicOf("এটা কী?", "ai", "/ict/ch3/x")).toBe("ict");
  });
});
