import { wordsOf, type WriteKind, type WritePaper, type WriteTopic } from "@/lib/course-kit/write";
import type { Chart } from "@/lib/eng1/chart";

/* What every topic of one kind of writing shares (questions 3 and 7 to 11); a topic adds its own question, ideas, words and answers. All ours. */
type Common = Pick<WritePaper, "words" | "minutes" | "plan" | "openers" | "phrases">;
const COMMON: Record<Exclude<WriteKind, "email" | "report" | "composition" | "letter">, Common> = {
  summary: {
    words: [45, 75], minutes: 18,
    plan: [{ part: "দুবার পড়া", say: "প্রথমবার বিষয়, দ্বিতীয়বার প্রতিটি paragraph-এর এক লাইনের কথা" }, { part: "বাছাই", say: "মূল কথা থাকবে; উদাহরণ, নাম, সংখ্যা আর quotation বাদ" }, { part: "নিজের ভাষায় জোড়া", say: "দুটি ছোট কথা and, because, which দিয়ে এক sentence-এ" }, { part: "মিলিয়ে দেখা", say: "এক paragraph, এক-তৃতীয়াংশের মতো, টোকা লাইন নেই" }],
    openers: ["The passage is about ___.", "___ plays an important part in ___.", "Though ___, ___."], phrases: ["as a result", "because of this", "not only … but also", "instead of", "in this way"],
  },
  paragraph: {
    words: [100, 200], minutes: 20,
    plan: [{ part: "Topic sentence", say: "বিষয়টি কী, এক sentence-এ" }, { part: "প্রশ্নের ইঙ্গিত ধরে", say: "প্রতিটি ইঙ্গিতের জন্য দুই-তিন sentence" }, { part: "একটি উদাহরণ", say: "চেনা কোনো ছবি বা ঘটনা" }, { part: "শেষ sentence", say: "কী করা দরকার বা মূল কথাটি আবার, অন্য শব্দে" }],
    openers: ["___ is one of the ___ in our country.", "___ means ___.", "Nothing is more ___ than ___."], phrases: ["First of all", "Besides", "For example", "As a result", "In short"],
  },
  story: {
    words: [110, 220], minutes: 15,
    plan: [{ part: "দেওয়া শুরু", say: "যা আছে তা থেকে কে, কোথায়, কী সমস্যা বুঝে নাও" }, { part: "চেষ্টা", say: "চরিত্র কী করল" }, { part: "মোড়", say: "এমন কিছু যা পাঠক ভাবেনি" }, { part: "ফল ও শেষ", say: "এক ছবি বা এক কথায় শেষ" }],
    openers: ["At first ___, but ___.", "Suddenly ___.", "\"___,\" he said."], phrases: ["After a while", "Just then", "To his surprise", "Without saying a word", "From that day"],
  },
  friend: {
    words: [90, 170], minutes: 10,
    plan: [{ part: "ঠিকানা ও তারিখ", say: "ডান বা বাঁ কোণে" }, { part: "Dear …,", say: "নামের পরে কমা" }, { part: "কুশল ও কারণ", say: "এক-দুই sentence, তারপর কেন লিখছ" }, { part: "মূল কথা", say: "প্রশ্নে যা চাওয়া হয়েছে, এক-দুই paragraph" }, { part: "শেষ ও নাম", say: "Yours ever, তার নিচে নাম" }],
    openers: ["I was so glad to get your letter.", "Sorry for not writing earlier.", "You wanted to know about ___."], phrases: ["By the way", "I am sure", "You will be happy to know that", "Give my love to", "Write to me soon"],
  },
  mail: {
    words: [70, 150], minutes: 10,
    plan: [{ part: "To ও Subject", say: "ঠিকানা আর চার-পাঁচ শব্দে বিষয়" }, { part: "Hi … / Dear …,", say: "নামের পরে কমা" }, { part: "মূল কথা", say: "প্রথম sentence-এই কেন লিখছ" }, { part: "শেষ ও নাম", say: "Best wishes, তার নিচে নাম" }],
    openers: ["Thanks for your mail.", "I am writing to tell you about ___.", "Guess what!"], phrases: ["By the way", "Don't forget to", "I can't wait to", "Let me know", "Take care"],
  },
  graph: {
    words: [100, 180], minutes: 20,
    plan: [{ part: "কী দেখায়", say: "graph-এর বিষয়, সময় ও একক এক sentence-এ" }, { part: "সবচেয়ে বড় ছবি", say: "বাড়ছে না কমছে, কোনটি সবার ওপরে" }, { part: "তুলনা", say: "বেশি ও কম, কত গুণ, কত পার্থক্য" }, { part: "শেষ", say: "পুরো ছবিটি এক sentence-এ, নিজের উপদেশ নয়" }],
    openers: ["The graph shows ___.", "The chart presents ___ in ___.", "It is clear from the chart that ___."], phrases: ["followed by", "on the other hand", "more than twice", "rose from … to …", "To sum up"],
  },
  theme: {
    words: [25, 55], minutes: 12,
    plan: [{ part: "কী ঘটল", say: "শুধু নিজের জন্য, লিখবে না" }, { part: "কী নিয়ে", say: "এক শব্দে: greed, hope, time" }, { part: "কী বলল", say: "The story tells us that … পুরো sentence, কারও নাম ছাড়া" }, { part: "আমাদের জন্য", say: "So we should …" }],
    openers: ["The story tells us that ___.", "The poem shows that ___.", "The poet wants to say that ___."], phrases: ["teaches us that", "in the end", "So we should", "instead of"],
  },
};

type Level = [text: string, ...why: string[]];
export type Topic = {
  title: string;
  kind?: "mail";
  /** The question, where it is not the kind's own. */
  ask?: string;
  sort?: WritePaper["sort"];
  passage?: string[];
  chart?: Chart;
  words?: [number, number];
  /** A question in Bangla | an example. */
  ideas: string[];
  /** word = meaning */
  vocab: string;
  /** What a full answer says: "how it is called|a word it may be told by|another". */
  points: string[];
  pass?: Level;
  good?: Level;
  top: Level;
};
const ASK = { summary: "Write a summary of the following passage in your own words.", theme: "Write down the theme of the following {x} in your own words (not more than 50 words).", graph: "The {x} below shows {y}. Describe it in about 150 words. Highlight the main features and make comparisons where necessary.", story: "The following is the beginning of a story. Complete it in your own words and give it a title." };

/** Topics of one question, numbered on from `from`. */
export const topics = (kind: keyof typeof COMMON, from: number, rows: Topic[]): WriteTopic[] =>
  rows.map((r, i) => {
    const k = r.kind ?? kind;
    const c = COMMON[k];
    const len = wordsOf((r.passage ?? []).join(" ")).length;
    const words: [number, number] = r.words ?? (k === "summary" ? [Math.round((len * 0.2) / 5) * 5, Math.round((len * 0.45) / 5) * 5] : c.words);
    const poem = r.passage?.some((p) => p.includes("\n"));
    const ask = r.ask ?? (k === "theme" ? ASK.theme.replace("{x}", poem ? "poem" : "story") : k === "graph" ? ASK.graph.replace("{x}", r.chart!.kind === "pie" ? "pie chart" : r.chart!.kind === "table" ? "table" : "graph").replace("{y}", r.chart!.title.replace(/\b(?!Bangladesh|English)[A-Z](?=[a-z]|\b)/g, (x) => x.toLowerCase())) : (ASK as Record<string, string>)[k]);
    const level = (x?: Level) => (x ? { text: x[0].trim(), why: x.slice(1) } : undefined);
    return {
      id: String(i + from).padStart(2, "0"),
      title: r.title,
      level: i + from <= 6 ? 1 : i + from <= 14 ? 2 : 3,
      paper: {
        kind: k, ...c, words, ask, ...(r.sort ? { sort: r.sort } : {}), ...(r.passage ? { passage: r.passage } : {}), ...(r.chart ? { chart: r.chart } : {}),
        ideas: r.ideas.map((x) => ({ q: x.split("|")[0], eg: x.split("|")[1] })),
        vocab: r.vocab.split("; ").map((v) => v.split(" = ") as [string, string]),
      },
      models: { ...(r.pass ? { pass: level(r.pass) } : {}), ...(r.good ? { good: level(r.good) } : {}), top: level(r.top) },
      points: r.points.map((p) => ({ say: p.split("|")[0], any: p.split("|").slice(1) })),
    };
  });
