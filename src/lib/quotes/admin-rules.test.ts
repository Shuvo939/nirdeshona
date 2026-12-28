import { describe, expect, it } from "vitest";

import { lifeDate, quotationLd } from "@/lib/seo/json-ld";

import { readQuoteCsv } from "./import-rules";
import { repeats } from "./repeats";

describe("quotes from a CSV file", () => {
  it("reads the columns in any order and says what is wrong, row by row", () => {
    const { rows, problem } = readQuoteCsv(`author,quote,source,checked,tags,url,language\nTagore,"Where the mind is, without fear",Gitanjali 35,yes,Freedom|courage,https://example.org/g35,\nকেউ,সত্যের জয় হয়,,yes,,,\n,No author here,x,,,,\nA,Bad link here,x,,,nolink,\nA,Other language,x,,,,fr`);
    expect(problem).toBeNull();
    expect(rows[0]).toMatchObject({ line: 2, text: "Where the mind is, without fear", locale: "en", checked: true, tags: ["freedom", "courage"], error: null });
    expect(rows[1]).toMatchObject({ locale: "bn", error: "Checked, but no source" });
    expect(rows.slice(2).map((r) => r.error)).toEqual(["No author", "The url is not a web address", "The language is bn or en"]);
  });
  it("needs its three columns and some quotes", () => {
    expect(readQuoteCsv("text,by\na,b").problem).toMatch(/quote, author and source/);
    expect(readQuoteCsv("quote,author,source\n").problem).toMatch(/no quotes/);
    expect(readQuoteCsv("").rows).toEqual([]);
  });
});

describe("the same quote twice", () => {
  const q = (id: string, text: string, locale = "bn") => ({ id, text, locale });
  it("finds the same words whatever the punctuation, and nearly the same ones", () => {
    const found = repeats([
      q("a", "যদি তোর ডাক শুনে কেউ না আসে, তবে একলা চলো রে।"),
      q("b", "যদি তোর ডাক শুনে কেউ না আসে তবে একলা চলো রে"),
      q("c", "যদি তোর ডাক শুনে কেউ না আসে তবে একলা চল রে"),
      q("d", "চিত্ত যেথা ভয়শূন্য, উচ্চ যেথা শির"),
      q("e", "Imagination is more important than knowledge", "en"),
    ]);
    expect(found).toHaveLength(1);
    expect(found[0].items.map((x) => x.id).sort()).toEqual(["a", "b", "c"]);
    expect(repeats([q("a", "একই কথা।"), q("b", "একই  কথা")])[0].same).toBe(true);
  });
  it("leaves different quotes and other languages alone", () => {
    expect(repeats([q("a", "জ্ঞানই শক্তি"), q("b", "একতাই শক্তি"), q("c", "I think, therefore I am", "en"), q("d", "I think, therefore I am", "bn")])).toEqual([]);
  });
});

describe("structured data", () => {
  it("writes years before Christ as schema.org reads them", () => {
    expect([lifeDate(1861, "05-07"), lifeDate(1890, null), lifeDate(-470, null), lifeDate(null, "01-01")]).toEqual(["1861-05-07", "1890", "-0469", null]);
  });
  it("cites a source only when it was checked", () => {
    const q = { text: "x", author: "A", authorSlug: "a", source: "Book", locale: "en", path: "/en/quotes/life/1", topic: "Life" };
    expect(quotationLd({ ...q, checked: true })).toMatchObject({ "@type": "Quotation", citation: "Book", creator: { "@type": "Person", name: "A" } });
    expect(quotationLd({ ...q, checked: false })).not.toHaveProperty("citation");
  });
});
