import { toBijoy, toUnicode } from "@kovapdf/bijoy-unicode";
import { describe, expect, it } from "vitest";

import { letters, transform } from "../text";
import { diff, sumOf } from "./diff";
import { hits, pattern, replaceAll, replaceOne } from "./find";
import { sms, usedOf, xLength } from "./limits";
import { bare, blocksOf, paperDocx } from "./paper";
import { cite, cleanDoi, cleanIsbn, editionOf, emptyRef, fromCrossref, fromOpenLibrary, inText, initials, missing, plain, sorted, splitName, type Ref } from "./refs";

const ref = (p: Partial<Ref>): Ref => ({ ...emptyRef("x"), ...p });
const who = (...n: string[]) => n.map((x) => ({ first: x.split("|")[1] ?? "", last: x.split("|")[0] }));

describe("limits", () => {
  it("counts an SMS as the phone company does", () => {
    expect(sms("a".repeat(160))).toMatchObject({ parts: 1, room: 160 });
    expect(sms("a".repeat(161))).toMatchObject({ parts: 2, room: 153 });
    expect(sms("[a]").used).toBe(5);
    expect(sms("ক".repeat(70)).parts).toBe(1);
    expect(sms("ক".repeat(71))).toMatchObject({ parts: 2, room: 67, unicode: true });
    expect(sms("")).toMatchObject({ used: 0, parts: 0 });
  });
  it("counts a post on X: links are 23, emoji 2, Bangla letters 1", () => {
    expect(xLength("দেখুন https://www.nirdeshona.com/bn/very/long/address/here")).toBe(6 + 23);
    expect(xLength("👨‍👩‍👧 ok")).toBe(5);
    expect(xLength("漢字")).toBe(4);
  });
  it("own limits count letters as a reader sees them", () => {
    expect(letters("ক্ষ")).toBe(1);
    expect(usedOf("own", "ক্ষমা চাই", { unit: "chars", max: 5 }).used).toBe(5);
    expect(usedOf("ielts2", "one two — three", { unit: "words", max: 1 })).toMatchObject({ used: 3, max: 250, least: true });
  });
});

describe("find and replace", () => {
  const find = (t: string, f: string, how = {}) => hits(t, pattern(f, how)).length;
  it("finds both ways a Bangla letter can be typed", () => {
    expect(find("\u09b8\u09ae\u09df \u09b8\u09ae\u09af\u09bc", "\u09b8\u09ae\u09df")).toBe(2);
    expect(find("\u09b8\u09ae\u09df \u09b8\u09ae\u09af\u09bc", "\u09b8\u09ae\u09af\u09bc")).toBe(2);
  });
  it("whole words, case and signs that mean something in an expression", () => {
    expect(find("বই বইমেলা বই।", "বই", { whole: true })).toBe(2);
    expect(find("Cat cat CAT", "cat")).toBe(3);
    expect(find("Cat cat CAT", "cat", { exact: true })).toBe(1);
    expect(find("a.b a+b (a)", "a.b")).toBe(1);
    expect(find("x-y [z]", "x-y")).toBe(1);
    expect(find("a/b", "a/b")).toBe(1);
    expect(find("abc", "(", { regex: true })).toBe(0);
    expect(find("abc", "x*", { regex: true })).toBe(0);
  });
  it("replaces one or all, taking $ as a sign unless it is an expression", () => {
    const re = pattern("tk", {})!;
    expect(replaceAll("tk tk", re, "$1")).toBe("$1 $1");
    const d = pattern("(\\d+)-(\\d+)", { regex: true })!;
    expect(replaceAll("12-30 5-6", d, "$2/$1", true)).toBe("30/12 6/5");
    expect(replaceOne("12-30 5-6", d, hits("12-30 5-6", d)[1], "$2/$1", true)).toEqual({ text: "12-30 6/5", end: 9 });
  });
});

describe("tidying", () => {
  it("puts the daari where it belongs and leaves short forms and numbers", () => {
    expect(transform("আমি যাই | তুমি এসো।ভালো থেকো .", "danda")).toBe("আমি যাই। তুমি এসো। ভালো থেকো।");
    expect(transform("ড. মো. করিম, প্রা. লি. ৩.৫ টাকা", "danda")).toBe("ড. মো. করিম, প্রা. লি. ৩.৫ টাকা");
    expect(transform("Hello world.", "danda")).toBe("Hello world.");
  });
  it("quotes, lines and emoji", () => {
    expect(transform(`He said "it's fine".`, "quotes")).toBe("He said “it’s fine”.");
    expect(transform("b\na\nb\n\nc", "dedupe")).toBe("b\na\n\nc");
    expect(transform("a\n\n  \nb\n", "blank")).toBe("a\nb");
    expect(transform("ভালো 😀 আছি ❤️ ২০ © x", "emoji")).toBe("ভালো আছি ২০ © x");
  });
});

describe("difference", () => {
  const rebuilt = (p: ReturnType<typeof diff>, no: string) => p.filter((x) => x.kind !== no).map((x) => x.text).join("").replace(/\s+/g, " ").trim();
  it("shows only the words that changed", () => {
    const p = diff("আমি ভাত খাই।", "আমি রুটি খাই।");
    expect(p).toEqual([{ kind: "same", text: "আমি " }, { kind: "del", text: "ভাত" }, { kind: "add", text: "রুটি" }, { kind: "same", text: " খাই।" }]);
    expect(sumOf(p)).toMatchObject({ added: 1, removed: 1, changes: 1, same: 2, alike: 67 });
  });
  it("case and marks can be left out; the same text has no change", () => {
    expect(sumOf(diff("Hello, World", "hello world", { anyCase: true, noMarks: true })).changes).toBe(0);
    expect(sumOf(diff("Hello, World", "hello world")).changes).toBeGreaterThan(0);
    expect(sumOf(diff("a b", "a  b")).changes).toBe(0);
    expect(sumOf(diff("", "")).alike).toBe(100);
  });
  it("gives both texts back, also for long ones", () => {
    const long = Array.from({ length: 6000 }, (_, i) => `w${(i * 7919) % 3001}x${i % 5}`);
    const other = long.filter((_, i) => i % 97).map((w, i) => (i % 53 ? w : `new${i}`));
    const at = performance.now();
    const p = diff(long.join(" "), other.join(" "));
    expect(performance.now() - at).toBeLessThan(4000);
    expect(rebuilt(p, "add")).toBe(long.join(" "));
    expect(rebuilt(p, "del")).toBe(other.join(" "));
    expect(sumOf(p).alike).toBeGreaterThan(90);
  });
});

describe("the page", () => {
  it("reads light marks and counts without them", () => {
    const b = blocksOf("# শিরোনাম\n- এক **মোটা** কথা\n২. দুই\n5 * 3 * 2\n\nশেষ *বাঁকা*।");
    expect(b.map((x) => x.kind)).toEqual(["h1", "li", "ol", "p", "gap", "p"]);
    expect(b[1].spans[1]).toEqual({ t: "মোটা", b: true });
    expect(b[3].spans).toEqual([{ t: "5 * 3 * 2" }]);
    expect(bare("# ক **খ**")).toBe("ক খ");
    expect(new TextDecoder().decode(paperDocx("**ক** <b>"))).toContain("&lt;b&gt;");
  });
});

describe("references", () => {
  const book = ref({ kind: "book", people: who("Kolk|Bessel A."), title: "The body keeps the score", year: "2014", edition: "2", by: "Viking" });
  const art = ref({ kind: "article", people: who("Watson|James D.", "Crick|F. H. C."), title: "Molecular structure of nucleic acids", within: "Nature", year: "1953", volume: "171", issue: "4356", pages: "737-738", doi: "https://doi.org/10.1038/171737a0" });
  it("APA: book, article, chapter, page, news, thesis, video", () => {
    expect(cite(book, "apa")).toEqual([{ t: "Kolk, B. A. (2014). " }, { t: "The body keeps the score", i: true }, { t: " (2nd ed.). Viking." }]);
    expect(plain(cite(art, "apa"))).toBe("Watson, J. D., & Crick, F. H. C. (1953). Molecular structure of nucleic acids. Nature, 171(4356), 737–738. https://doi.org/10.1038/171737a0");
    expect(cite(art, "apa").filter((r) => r.i).map((r) => r.t)).toEqual(["Nature", "171"]);
    expect(plain(cite(ref({ kind: "chapter", people: who("Rahman|Anis"), title: "Rivers", within: "Land of water", editors: who("Alam|Sara", "Das|Bina"), pages: "10-20", year: "2019", by: "UPL" }), "apa"))).toBe("Rahman, A. (2019). Rivers. In S. Alam & B. Das (Eds.), Land of water (pp. 10–20). UPL.");
    expect(plain(cite(ref({ kind: "web", people: who("World Health Organization"), within: "World Health Organization", title: "Dengue", year: "2024", month: "4", day: "23", url: "https://www.who.int/x" }), "apa"))).toBe("World Health Organization. (2024, April 23). Dengue. https://www.who.int/x");
    expect(plain(cite(ref({ kind: "web", title: "How to vote?", within: "Site", url: "https://a.b/" }), "apa"))).toBe("How to vote? (n.d.). Site. https://a.b/");
    expect(plain(cite(ref({ kind: "news", people: who("Khan|Omar"), title: "Rain again", within: "The Daily Star", year: "2025", month: "7", day: "2", pages: "3" }), "apa"))).toBe("Khan, O. (2025, July 2). Rain again. The Daily Star, 3.");
    expect(plain(cite(ref({ kind: "thesis", people: who("Akter|Rina"), title: "Salt and rice", number: "Master's thesis", by: "University of Dhaka", year: "2021" }), "apa"))).toBe("Akter, R. (2021). Salt and rice [Master's thesis, University of Dhaka].");
    expect(plain(cite(ref({ kind: "video", people: who("Ten Minute|"), title: "Cells", year: "2023", url: "https://y.t/1" }), "apa"))).toBe("Ten Minute. (2023). Cells [Video]. YouTube. https://y.t/1");
  });
  it("MLA: the same sources", () => {
    expect(cite(book, "mla")).toEqual([{ t: "Kolk, Bessel A. " }, { t: "The body keeps the score", i: true }, { t: ". 2nd ed., Viking, 2014." }]);
    expect(plain(cite(art, "mla"))).toBe("Watson, James D., and F. H. C. Crick. “Molecular structure of nucleic acids.” Nature, vol. 171, no. 4356, 1953, pp. 737-738, https://doi.org/10.1038/171737a0.");
    expect(plain(cite(ref({ kind: "web", people: who("Roy|Mita", "B|C", "D|E"), title: "Tea", within: "Banglapedia", year: "2021", month: "9", day: "5", url: "https://en.banglapedia.org/tea/", seen: "2026-12-30" }), "mla"))).toBe("Roy, Mita, et al. “Tea.” Banglapedia, 5 Sept. 2021, en.banglapedia.org/tea. Accessed 30 Dec. 2026.");
    expect(plain(cite(ref({ kind: "report", people: who("BBS"), by: "BBS", title: "Census", year: "2022" }), "mla"))).toBe("Census. BBS, 2022.");
  });
  it("Bangla sources keep Bangla words and digits", () => {
    const b = ref({ kind: "book", people: who("আহমেদ|হুমায়ূন"), title: "জোছনা ও জননীর গল্প", year: "2004", edition: "৩", by: "অন্যপ্রকাশ" });
    expect(plain(cite(b, "apa"))).toBe("আহমেদ, হুমায়ূন. (২০০৪). জোছনা ও জননীর গল্প (৩য় সংস্করণ). অন্যপ্রকাশ.");
    expect(plain(inText(b, "apa", "12"))).toBe("(আহমেদ, ২০০৪, পৃ. ১২)");
  });
  it("in the text", () => {
    expect(plain(inText(art, "apa", "737"))).toBe("(Watson & Crick, 1953, p. 737)");
    expect(plain(inText(art, "mla", "737-738"))).toBe("(Watson and Crick 737-738)");
    expect(plain(inText(ref({ kind: "news", title: "Rain falls again over the hills", within: "X" }), "apa"))).toBe("(“Rain falls again over,” n.d.)");
    expect(plain(inText(ref({ people: who("A|", "B|", "C|"), year: "2020" }), "apa"))).toBe("(A et al., 2020)");
  });
  it("small helpers", () => {
    expect(initials("Jean-Paul marie")).toBe("J.-P. M.");
    expect([editionOf("1", false), editionOf("11", false), editionOf("23rd", false), editionOf("Revised edition", false)]).toEqual(["", "11th ed.", "23rd ed.", "Revised ed."]);
    expect(cleanDoi("doi: 10.1000/abc.12.")).toBe("10.1000/abc.12");
    expect([cleanIsbn("978-0-14-312774-1"), cleanIsbn("0143127748"), cleanIsbn("978-0-14-312774-2")]).toEqual(["9780143127741", "0143127748", ""]);
    expect(splitName("Bessel van der Kolk")).toEqual({ first: "Bessel", last: "van der Kolk" });
    expect(missing(ref({ kind: "article", title: "x" }))).toEqual(["people", "within", "year"]);
    expect(sorted([ref({ title: "The Zoo", year: "1" }), ref({ title: "বই" }), ref({ title: "A cat" })], "apa").map((r) => r.title)).toEqual(["A cat", "The Zoo", "বই"]);
  });
  it("fills itself from Crossref and Open Library", () => {
    const m = { type: "journal-article", title: ["Molecular Structure"], author: [{ given: "J. D.", family: "WATSON" }], "container-title": ["Nature"], volume: "171", issue: "4356", page: "737-738", DOI: "10.1038/171737a0", "published-print": { "date-parts": [[1953, 4, 25]] }, publisher: "Springer" };
    expect(fromCrossref("i", m)).toMatchObject({ kind: "article", within: "Nature", year: "1953", month: "4", by: "", people: [{ first: "J. D.", last: "WATSON" }] });
    expect(fromOpenLibrary("i", { title: "The Body", subtitle: "Brain", authors: [{ name: "Bessel van der Kolk" }], publishers: [{ name: "Penguin" }], publish_date: "Sep 08, 2015" })).toMatchObject({ title: "The Body: Brain", year: "2015", by: "Penguin" });
  });
});

describe("Bijoy", () => {
  it("reads and writes the usual words, conjuncts and signs", () => {
    expect(toUnicode("Avgvi †mvbvi evsjv")).toBe("আমার সোনার বাংলা");
    for (const s of ["শিক্ষা মন্ত্রণালয়ের বিজ্ঞপ্তি", "বিশ্ববিদ্যালয়ে কর্মসংস্থান ও প্রশিক্ষণ", "জ্ঞানই শক্তি; দুঃখ, চাঁদ, ঊর্ধ্ব, ঋণ, ঐক্য, ঔষধ", "ব্রাহ্মণবাড়িয়া জেলার কৃষ্ণচূড়া", "১২৩৪৫৬৭৮৯০ টাকা। স্ট্রিট, র‍্যাব, সৌন্দর্য"]) expect(toUnicode(toBijoy(s)).normalize("NFC")).toBe(s.normalize("NFC"));
  });
});
