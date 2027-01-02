import { detectLang, localiseLinks, meaningfulTerms, type Lang } from "./agent-core";
import { followUps, freshOnly } from "./ask";
import { fromBanglish } from "./banglish";
import { closedFor, greetingFor, noticeFor, ruleFor, withOwn } from "./behaviour-apply";
import { chatIntent, chatReply } from "./chat";
import { chatSubject } from "./chat-subject";
import { aboutHere, leansOn, pointsHere } from "./disha-rules";
import { frontReply, kbDocs, KIND_WORDS, L, liveText, topicWords, type AgentCard, type AgentReply, type Doc } from "./front";
import { asksWhole, jobOf, modeOf, understand, type Job } from "./intent";
import { styleSaid } from "./style";
import { byKeywords, hitOf, lookFor, ranked, type Found, type Kept, type LearnedHit } from "./kept-match";
import { clean } from "./talk";
import { formOnly, normOf, sameQuestion } from "./same";
import type { Manifest, Shard, ShardAnswer, ShardCard } from "./shard-rules";
import { kitOfPath } from "./marks";
import { fromBank } from "./quiz-topic";
import { pageKind, starters } from "./starters";
import type { TutorMode } from "@/lib/ict/tutor-rules";
import { insideKit, KIT_LIST } from "@/lib/course-kit/kit";
import { foldWord, oneSlip } from "@/lib/tools/find";
import { keepsMode } from "@/lib/tutor/keep";

/*
 * Disha in the reader's own browser (pure; run in a Web Worker, disha-worker.ts): step 1 of the ladder. The same
 * rules as on the server (front.ts, kept-match.ts), over the public files that were loaded. It answers only what
 * the server would answer the same way without AI; anything else gives null, and the question goes to the server.
 */

type Row = Kept & { a: ShardAnswer; /** Of which subject and chapter. */ g: string };
/** What was loaded, ready to look things up in. */
export class LocalStore {
  private files = new Map<string, Shard>();
  private rows: Row[] = [];
  private byKey = new Map<string, Row[]>();
  private byNorm = new Map<string, Row>();
  private byId = new Map<string, Row>();
  cards: ShardCard[] = [];
  docs: Doc[];
  constructor(readonly lang: Lang) {
    this.docs = kbDocs(lang);
  }
  get size() {
    return this.rows.length;
  }
  has(hash: string) {
    return this.files.has(hash);
  }
  /** Exactly these files from now on: new ones are read, the others forgotten. */
  keepOnly(hashes: string[]) {
    let gone = false;
    for (const h of this.files.keys()) if (!hashes.includes(h)) gone = this.files.delete(h) || gone;
    if (gone) this.build();
  }
  add(hash: string, shard: Shard) {
    if (this.files.has(hash)) return;
    this.files.set(hash, shard);
    this.read(shard);
  }
  private build() {
    this.rows = [];
    this.byKey.clear();
    this.byNorm.clear();
    this.byId.clear();
    this.cards = [];
    this.docs = kbDocs(this.lang);
    for (const s of this.files.values()) this.read(s);
  }
  private read(s: Shard) {
    for (const a of s.a ?? []) {
      const row: Row = { a, g: s.g, id: a.i, question: a.q, norm: normOf(a.q, this.lang), keys: a.k, answers: a.v, checked: a.c ?? 0, first: !!a.w, human: !!a.h, uses: 0, rule: a.r ?? null, sources: a.s ?? [] };
      this.rows.push(row);
      this.byNorm.set(row.norm, row);
      this.byId.set(row.id, row);
      for (const k of a.k) (this.byKey.get(k) ?? this.byKey.set(k, []).get(k)!).push(row);
    }
    this.cards.push(...(s.c ?? []));
    this.docs.push(...(s.d ?? []).map((d): Doc => ({ id: d.id, kind: "help", title: d.title, summary: d.summary, body: d.body, keywords: d.keywords, href: `/${this.lang}/help/${d.slug}` })));
  }

  private open = (r: Row, now: number) => !r.a.x || r.a.x > now;
  get(id: string, now = Date.now()): Row | null {
    const r = this.byId.get(id);
    return r && this.open(r, now) ? r : null;
  }
  /** The same as keptFor on the server (learned.ts). */
  kept(message: string, before: string | undefined, now: number, way: (r: Row) => string | null): { fixed: LearnedHit | null; hit: LearnedHit | null } {
    const a = { message, lang: this.lang, before };
    const look = lookFor(a);
    if (!look.keys.length) return { fixed: null, hit: null };
    const own = this.byNorm.get(look.norm);
    const near = new Set([...look.keys.flatMap((k) => this.byKey.get(k) ?? []), ...(own && !before ? [own] : [])]);
    let found: Found<Row>[] = ranked([...near].filter((r) => this.open(r, now)), a, look);
    if (!found.length && !before) {
      const w = byKeywords(message, this.rows.filter((r) => r.a.y && this.open(r, now)).map((r) => ({ id: r.id, question: r.question, answers: r.answers, aliases: r.a.a ?? [], keywords: r.a.y! })));
      if (w) found = [{ row: this.byId.get(w.id)!, how: "close" }];
    }
    const hit = (f: Found<Row> | undefined): LearnedHit | null => {
      const h = f && hitOf(f, a, look.sum?.numbers);
      const told = h && !h.worked && !h.human && way(f.row);
      return told ? { ...h, text: told } : (h ?? null);
    };
    return { fixed: hit(found.find((f) => f.row.first)), hit: hit(found[0]) };
  }
  /** A slip of the pen, against the checked answers whose words look alike (nearlyKept on the server). */
  nearly(message: string, now: number, way: (r: Row) => string | null): LearnedHit | null {
    const norm = normOf(message, this.lang);
    if (norm.length < 8 || norm.length > 200) return null;
    const mine = grams(norm);
    const best = this.rows
      .filter((r) => r.checked && Math.abs(r.norm.length - norm.length) <= 12 && this.open(r, now))
      .map((row) => ({ row, s: alike(mine, grams(row.norm)) }))
      .filter((x) => x.s > 0.45)
      .sort((x, y) => y.s - x.s)
      .slice(0, 5);
    const row = best.find(({ row: r }) => [r.question, ...(r.a.a ?? [])].some((q) => sameQuestion(q, message, this.lang)))?.row;
    if (!row) return null;
    const h = hitOf({ row, how: "close" }, { message, lang: this.lang });
    const told = h && !h.human && way(row);
    return told ? { ...h, text: told } : h;
  }
  /** Questions near this one that have an answer here already: suggested, they cost nobody anything. */
  related(id: string, order: string[], now: number): string[] {
    const at = this.byId.get(id);
    if (!at) return [];
    const words = new Set(meaningfulTerms(at.question));
    const rank = (r: Row) => {
      const i = order.findIndex((g) => r.g.endsWith(g) || r.a.p === g);
      return i < 0 ? order.length : i;
    };
    return this.rows
      .filter((r) => r !== at && r.checked && !r.human && r.g === at.g && r.question.length <= 90 && this.open(r, now))
      .map((r) => ({ r, n: meaningfulTerms(r.question).filter((w) => words.has(w)).length + (r.a.p && r.a.p === at.a.p ? 0.5 : 0) }))
      .filter((x) => x.n > 0)
      .sort((x, y) => y.n - x.n || rank(x.r) - rank(y.r))
      .slice(0, 2)
      .map((x) => x.r.question);
  }
  /** Things to open whose name has every word asked for, one slip of the pen allowed. */
  find(words: string[], kinds: string[] | null, now: number): AgentCard[] {
    const wants = words.map((w) => foldWord(w.normalize("NFC"))).filter((w) => w.length > 1);
    if (!wants.length) return [];
    const fits = (c: ShardCard) => {
      const name = foldWord(`${c.t} ${c.s ?? ""}`.normalize("NFC"));
      const parts = name.split(/[^\p{L}\p{M}\p{N}]+/u);
      return wants.every((w) => name.includes(w) || (w.length >= 5 && parts.some((p) => p.length >= 4 && oneSlip(p, w))));
    };
    return this.cards
      .filter((c) => (!kinds || kinds.includes(c.k)) && (!c.x || c.x > now) && fits(c))
      .sort((a, b) => a.t.length - b.t.length)
      .slice(0, 5)
      .map((c) => ({ title: c.t, href: `/${this.lang}${c.p === "/" ? "" : c.p}`, sub: c.s?.slice(0, 90) ?? null }));
  }
}

const grams = (s: string) => {
  const out = new Set<string>();
  for (const w of s.split(" ")) for (let i = -2, p = `  ${w} `; i < w.length; i++) out.add(p.slice(i + 2, i + 5));
  return out;
};
const alike = (a: Set<string>, b: Set<string>) => {
  let n = 0;
  for (const g of a) if (b.has(g)) n++;
  return n / (a.size + b.size - n || 1);
};

export type LocalAsk = {
  message: string;
  locale: Lang;
  history: { role: "user" | "agent"; text: string }[];
  path: string;
  member: boolean;
  /** The way of helping they chose themselves; otherwise it is understood here (intent.ts). */
  mode?: TutorMode;
  hinting?: boolean;
  /** The kept answer the last reply was. */
  of?: string;
  /** Their own exam runs until then (ms); undefined: not known. */
  examUntil?: number | null;
  /** Their class, for how a thing is told and what is suggested first. */
  level?: string | null;
  /** They like a hint before the solution of a sum. */
  hintFirst?: boolean;
  /** Groups and chapters to suggest from first, weakest first. */
  order?: string[];
};
export type LocalReply = Omit<AgentReply, "source"> & { job?: Job; source: AgentReply["source"]; error?: "exam"; closed?: boolean; /** How many results, for the list of what people look for. */ results?: number };

const soon = (say: Manifest["say"], now: number) => say.live.some((e) => !!e.at && e.end > now && e.at < now + 7 * 86_400_000);

const ASK_SERVER = new Error("server");

/** Somebody in danger or very low is answered at once, whatever else is closed or not loaded yet. */
export function careReply(message: string, lang: Lang): LocalReply | null {
  return chatIntent(message) === "care" ? { lang, ...chatReply("care", message, lang), source: "chat" } : null;
}

const YOUNG = /^(class-\d$|class-10$|ssc|jsc|psc)/;

/** The answer, when it can be given here just as the server would give it; else null. */
export async function localReply(ask: LocalAsk, store: LocalStore | null, list: Pick<Manifest, "rules" | "say"> | null, now = Date.now()): Promise<LocalReply | null> {
  const lastUser = [...ask.history].reverse().find((h) => h.role === "user")?.text ?? "";
  const lang = detectLang(ask.message, lastUser ? detectLang(lastUser, ask.locale) : ask.locale);
  const care = careReply(ask.message, lang);
  if (care) return care;
  const rules = list?.rules;
  // Without the owner's rules, or in the other language, this isn't ours to say.
  if (!rules || !store || store.lang !== lang) return null;
  const page = pageKind(ask.path);
  if (closedFor(rules, page, ask.member, lang)) return null;
  const rule = ruleFor(ask.message, rules, lang);
  const mood = chatIntent(ask.message);
  if (rule && mood !== "sad" && mood !== "stress") return rule.kind === "banned" ? { lang, text: rule.text, suggestions: [], source: "chat" } : null;
  // A hint, a new test, their own code or writing: the teacher's work, never an answer kept here.
  const { job } = ask.mode ? { job: jobOf(ask.mode) } : understand({ message: ask.message, hinting: ask.hinting, history: ask.history, lang });
  const mode = modeOf(job);
  if (!keepsMode(mode)) return null;
  // How they want the answers from now on is for the account to keep; a hint first is the teacher's.
  if (!ask.mode && (styleSaid(ask.message) || (ask.hintFirst && job === "solve" && !ask.hinting && !asksWhole(ask.message)))) return null;
  // Asked from our question bank: the server knows what is in it.
  if (job === "make_quiz" && fromBank(ask.message)) return null;
  // A member whose exams we don't know yet: the server knows.
  if (ask.member && ask.examUntil === undefined) return null;
  const inExam = !!ask.examUntil && ask.examUntil > now;
  const inCourse = KIT_LIST.some((k) => insideKit(k, ask.path) !== null);
  if ((page === "lesson" || page === "read") && (aboutHere(ask.message) || (!lastUser && pointsHere(ask.message, lang)))) return null;

  /** Younger readers get the simple telling first, when there is one. */
  const way = (r: { a: ShardAnswer }) => (YOUNG.test(ask.level ?? "") ? (r.a.f?.simple ?? null) : null);

  const form = formOnly(ask.message, lang);
  if (form) {
    const row = !inExam && ask.of ? store.get(ask.of, now) : null;
    const said = [...ask.history].reverse().find((h) => h.role === "agent")?.text;
    const told = row?.a.f?.[form.key] ?? (form.form === "detail" && row && way(row) ? row.answers[0] : undefined);
    if (!row || !told || localiseLinks(told, lang) === said) return null;
    return { lang, job, text: localiseLinks(told, lang), sources: row.sources.length ? row.sources : undefined, suggestions: followUps(row.question, told, lang), source: "learned", sourceId: `learned:${row.id}`, of: row.id };
  }
  const before = lastUser && leansOn(ask.message, lang) ? lastUser : undefined;
  if (mode !== "explain") {
    // A sum, steps, an example: only an answer kept to this very question (disha.ts asks the same way).
    if (inExam) return { lang, text: "", suggestions: [], source: "ai", error: "exam" };
    const hit = store.kept(ask.message, before, now, () => null).hit ?? (before ? null : store.nearly(ask.message, now, () => null));
    if (!hit || hit.human) return null;
    return { lang, job, text: localiseLinks(hit.text, lang), sources: hit.sources.length ? hit.sources : undefined, suggestions: freshOnly(followUps(ask.message, hit.text, lang, mode), [ask.message]), source: "learned", sourceId: `learned:${hit.id}`, of: hit.worked ? undefined : hit.id };
  }
  const message = fromBanglish(ask.message, lang);
  // The same again after its rule was told: for the server, which can go further.
  const again = ask.history.some((h) => h.role === "user" && h.text.trim() === ask.message.trim());
  let results: number | undefined;
  let r: LocalReply | null = null;
  try {
    const front = await frontReply(
      { message, lang, history: ask.history, member: ask.member, inCourse, before, rules: again ? undefined : chatSubject([], ask.path) === "english" ? "english" : true, kit: kitOfPath(ask.path) },
      {
        kept: async () => store.kept(ask.message, before, now, way),
        first: async () => withOwn(rules, page, lang, starters({ signedIn: ask.member, level: ask.level, live: soon(list.say, now) }, ask.path, lang, now)),
        docs: async () => store.docs,
        live: async (what) => {
          const bn = lang === "bn";
          if (what.kind === "prices") return { lang, text: list.say.prices, suggestions: bn ? ["ফ্রি আর প্রোর পার্থক্য কী?", "ফ্রি ট্রায়াল কীভাবে কাজ করে?"] : ["What's the difference between Free and Pro?", "How does the free trial work?"], source: "data" };
          if (what.kind === "compare") return { lang, text: list.say.compare, suggestions: bn ? ["প্রো প্ল্যানের দাম কত?", "ফ্রি ট্রায়াল কীভাবে কাজ করে?", "প্রো কিনব কীভাবে?"] : ["How much is Pro?", "How does the free trial work?", "How do I buy Pro?"], source: "data" };
          if (what.kind === "exams") return liveText(lang, list.say.live.filter((e) => e.end > now).map((e) => ({ ...e, startsAt: e.at === null ? null : new Date(e.at) })));
          throw ASK_SERVER;
        },
        thing: async (kind) => {
          const at = `/${lang}/${kind}s`;
          const words = topicWords(message).split(" ").filter((w) => w.length > 1 && !/^(পরীক্ষা|মডেল|টেস্ট|কোর্স|exams?|tests?|model|courses?|any|there|where|find|show|looking)/.test(w));
          const cards = store.find(words, [kind], now);
          if (!cards.length) throw ASK_SERVER;
          results = cards.length;
          const bn = lang === "bn";
          return { lang, text: bn ? `আছে! এগুলো দেখুন; সব ${kind === "exam" ? "পরীক্ষা" : "কোর্স"} [এখানে](${at})।` : `Yes, have a look at these; all ${kind}s are [here](${at}).`, cards, suggestions: [], source: "site" };
        },
        locked: async () => (inExam ? ({ lang, text: "", suggestions: [], source: "ai", error: "exam" } as AgentReply) : null),
        used: () => {},
        note: async (n) => void (results = n),
      },
    );
    if ("source" in front) r = front;
    else if (!front.remark && !front.writing && !inExam) {
      const { aboutSite, problem } = front;
      if (!aboutSite && !before) {
        const close = store.nearly(ask.message, now, way);
        if (close) r = { lang, text: localiseLinks(close.text, lang), sources: close.sources.length ? close.sources : undefined, suggestions: followUps(ask.message, close.text, lang), source: "learned", sourceId: `learned:${close.id}`, of: close.id };
      } else if (aboutSite && !problem && !inCourse) {
        const kind = KIND_WORDS.find(([, re]) => re.test(clean(message)));
        const words = topicWords(message).split(" ").filter((w) => w.length > 2 && !kind?.[1].test(w));
        const cards = store.find(words, kind ? [...kind[0]] : null, now);
        if (cards.length) {
          results = cards.length;
          r = { lang, text: L[lang].site, cards, suggestions: front.hits.slice(0, 2).map((h) => h.doc.title), source: "site" };
        }
      }
    }
  } catch (e) {
    if (e !== ASK_SERVER) throw e;
    return null;
  }
  if (!r) return null;
  const near = r.of && (!r.suggestions.length || ask.member) ? store.related(r.of, ask.order ?? [], now) : [];
  const asked = [ask.message, ...ask.history.filter((h) => h.role === "user").map((h) => h.text)];
  return { ...r, job, why: undefined, results, suggestions: freshOnly([...near, ...r.suggestions], asked).slice(0, 4) };
}

/** How an empty chat begins for a guest: what /api/help/starters says, without asking it. */
export function localStart({ rules, say }: Pick<Manifest, "rules" | "say">, path: string, lang: Lang, now = Date.now()) {
  const page = pageKind(path);
  const closed = closedFor(rules, page, false, lang);
  if (closed) return { starters: [], closed };
  return {
    starters: withOwn(rules, page, lang, starters({ signedIn: false, live: soon(say, now) }, path, lang, now)),
    weak: [],
    hello: page === "lesson" || page === "course" ? null : greetingFor(rules, lang, null),
    notice: noticeFor(rules, lang, now),
  };
}

