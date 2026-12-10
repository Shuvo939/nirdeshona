import {
  SET_CHILD_KINDS,
  type AnyData,
  type BlanksData,
  type ChildData,
  type ChildKind,
  type ChoiceData,
  type DataOf,
  type DragWordsData,
  type Kind,
  type Segment,
} from "./model";

/*
 * Authors write each exercise as short plain text (H5P-like), parsed here into data.
 * The same parser runs in the admin preview and on save, so what you see is what is stored.
 * See SYNTAX for the formats (shown in the editor).
 */

export type Parsed<K extends Kind = Kind> = { ok: true; data: DataOf[K] } | { ok: false; error: string };

const MAX = { lines: 200, text: 20_000 };

const lines = (src: string) =>
  src
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.trimEnd());
const nonEmpty = (src: string) => lines(src).map((l) => l.trim()).filter(Boolean);
const fail = (error: string) => ({ ok: false as const, error });

/** Lines before the first marker line are the question/prompt. */
function split(src: string, isMarker: (l: string) => boolean) {
  const all = nonEmpty(src);
  const at = all.findIndex(isMarker);
  const head = (at < 0 ? all : all.slice(0, at)).join("\n");
  const rest = at < 0 ? [] : all.slice(at);
  return { head, rest };
}

const TRUE = new Set(["true", "সত্য", "ঠিক", "সঠিক", "yes", "হ্যাঁ", "t"]);
const FALSE = new Set(["false", "মিথ্যা", "ভুল", "no", "না", "f"]);

/* Blanks: *answer/alternative|distractor|distractor*  (H5P style) */
const BLANK = /\*([^*\n]+)\*/g;

function blankText(src: string): { segments: Segment[]; raw: string[] } {
  const text = lines(src).join("\n").trim();
  const segments: Segment[] = [];
  const raw: string[] = [];
  let last = 0;
  for (const m of text.matchAll(BLANK)) {
    if (m.index! > last) segments.push(text.slice(last, m.index));
    const id = `b${raw.length + 1}`;
    segments.push({ blank: id });
    raw.push(m[1].trim());
    last = m.index! + m[0].length;
  }
  if (last < text.length) segments.push(text.slice(last));
  return { segments, raw };
}

function parseChoice(src: string): Parsed<"choice"> {
  const { head, rest } = split(src, (l) => /^[*\-+]\s/.test(l));
  if (!head) return fail("Write the question on the first line.");
  const options: ChoiceData["options"] = rest
    .filter((l) => /^[*\-+]\s/.test(l))
    .map((l, i) => {
      const correct = l.startsWith("*") || l.startsWith("+");
      const [text, tip] = l.slice(2).split("::").map((s) => s.trim());
      return { id: `o${i + 1}`, text, correct, ...(tip ? { tip } : {}) };
    });
  if (options.length < 2) return fail("Add at least two options: `* right` and `- wrong`, one per line.");
  const right = options.filter((o) => o.correct).length;
  if (right === 0) return fail("Mark at least one option as right with `*`.");
  return { ok: true, data: { question: head, options, multiple: right > 1 } };
}

function parseTrueFalse(src: string): Parsed<"true_false"> {
  const all = nonEmpty(src);
  const last = all.at(-1) ?? "";
  const m = last.match(/^=\s*(.+)$/);
  if (!m) return fail("End with a line `= true` or `= false` (সত্য / মিথ্যা).");
  const v = m[1].trim().toLowerCase();
  if (!TRUE.has(v) && !FALSE.has(v)) return fail("The last line must be `= true` or `= false`.");
  const statement = all.slice(0, -1).join("\n");
  if (!statement) return fail("Write the statement first.");
  return { ok: true, data: { statement, answer: TRUE.has(v) } };
}

function parseBlanks(src: string): Parsed<"blanks"> {
  const { segments, raw } = blankText(src);
  if (raw.length === 0) return fail("Put each answer between asterisks: `The capital is *Dhaka*.`");
  const blanks: BlanksData["blanks"] = raw.map((r, i) => {
    const [answers, ...distractors] = r.split("|").map((s) => s.trim());
    return { id: `b${i + 1}`, accepted: answers.split("/").map((s) => s.trim()).filter(Boolean), distractors: distractors.filter(Boolean) };
  });
  if (blanks.some((b) => b.accepted.length === 0)) return fail("A blank is empty.");
  return { ok: true, data: { segments, blanks } };
}

function parseDragWords(src: string): Parsed<"drag_words"> {
  const all = lines(src);
  const extraLine = all.findIndex((l) => /^\+\s/.test(l.trim()));
  const extras = extraLine >= 0 ? all[extraLine].trim().slice(2).split(",").map((s) => s.trim()).filter(Boolean) : [];
  const body = all.filter((_, i) => i !== extraLine).join("\n");
  const { segments, raw } = blankText(body);
  if (raw.length === 0) return fail("Put each draggable word between asterisks: `Water boils at *100* °C.`");
  const blanks: DragWordsData["blanks"] = raw.map((r, i) => ({ id: `b${i + 1}`, answer: r.split("/")[0].trim() }));
  return { ok: true, data: { segments, blanks, extras } };
}

function parseMarkWords(src: string): Parsed<"mark_words"> {
  const all = lines(src);
  const sep = all.findIndex((l) => l.trim() === "---");
  const prompt = sep >= 0 ? all.slice(0, sep).join("\n").trim() : "";
  const text = (sep >= 0 ? all.slice(sep + 1) : all).join("\n").trim();
  const tokens: DataOf["mark_words"]["tokens"] = [];
  let n = 0;
  const push = (t: string, correct: boolean) => tokens.push({ id: `w${++n}`, text: t, correct });
  let last = 0;
  const plain = (s: string) => s.split(/(\s+)/).forEach((p) => p && push(p, false));
  for (const m of text.matchAll(BLANK)) {
    plain(text.slice(last, m.index));
    push(m[1].trim(), true);
    last = m.index! + m[0].length;
  }
  plain(text.slice(last));
  if (!tokens.some((t) => t.correct)) return fail("Mark the right words with asterisks: `*noun*`.");
  return { ok: true, data: { prompt, tokens } };
}

function parseMatching(src: string): Parsed<"matching"> {
  const { head, rest } = split(src, (l) => l.includes(" = ") || l.startsWith("= "));
  const pairs: DataOf["matching"]["pairs"] = [];
  const extras: string[] = [];
  for (const l of rest) {
    if (l.startsWith("= ")) extras.push(l.slice(2).trim());
    else {
      const [left, right] = l.split(" = ").map((s) => s.trim());
      if (left && right) pairs.push({ id: `p${pairs.length + 1}`, left, right });
    }
  }
  if (pairs.length < 2) return fail("Write at least two pairs, one per line: `Dhaka = Bangladesh`.");
  return { ok: true, data: { prompt: head, pairs, extras } };
}

function parseOrdering(src: string): Parsed<"ordering"> {
  const { head, rest } = split(src, (l) => /^\d+[.)]\s/.test(l));
  const items = rest.map((l) => l.replace(/^\d+[.)]\s+/, "").trim()).filter(Boolean);
  if (items.length < 3) return fail("List at least three items in the right order: `1. first`, `2. second` …");
  if (new Set(items).size !== items.length) return fail("Items must be different from each other.");
  return { ok: true, data: { prompt: head, items } };
}

function parseGrouping(src: string): Parsed<"grouping"> {
  const { head, rest } = split(src, (l) => l.startsWith("# "));
  const groups: DataOf["grouping"]["groups"] = [];
  for (const l of rest) {
    if (l.startsWith("# ")) groups.push({ name: l.slice(2).trim(), items: [] });
    else groups.at(-1)?.items.push(l.replace(/^[-*]\s+/, "").trim());
  }
  if (groups.length < 2) return fail("Add at least two groups: a `# Group name` line followed by its items.");
  if (groups.some((g) => g.items.length === 0)) return fail("Every group needs at least one item.");
  const all = groups.flatMap((g) => g.items);
  if (new Set(all).size !== all.length) return fail("An item appears twice.");
  return { ok: true, data: { prompt: head, groups } };
}

function parseShort(src: string): Parsed<"short_answer"> {
  const { head, rest } = split(src, (l) => l.startsWith("= "));
  const accepted = rest.filter((l) => l.startsWith("= ")).map((l) => l.slice(2).trim()).filter(Boolean);
  if (!head) return fail("Write the question first.");
  if (accepted.length === 0) return fail("Add accepted answers, one per line: `= Dhaka`.");
  return { ok: true, data: { question: head, accepted } };
}

function parseNumeric(src: string): Parsed<"numeric"> {
  const { head, rest } = split(src, (l) => /^(=|~|unit:|একক:)/i.test(l));
  let value: number | null = null;
  let tolerance = 0;
  let units: string[] = [];
  for (const l of rest) {
    if (l.startsWith("=")) value = Number(toAscii(l.slice(1).trim()));
    else if (l.startsWith("~")) tolerance = Math.abs(Number(toAscii(l.slice(1).trim())) || 0);
    else units = l.replace(/^(unit:|একক:)/i, "").split(",").map((s) => s.trim()).filter(Boolean);
  }
  if (!head) return fail("Write the question first.");
  if (value === null || !Number.isFinite(value)) return fail("Add the answer: `= 9.8` (optional `~ 0.1` tolerance, `unit: m/s²`).");
  return { ok: true, data: { question: head, value, tolerance, units } };
}

function parseSummary(src: string): Parsed<"summary"> {
  const blocks = lines(src).join("\n").split(/\n\s*\n/).map((b) => nonEmpty(b));
  const first = blocks[0] ?? [];
  const prompt = first.length === 1 && !first[0].startsWith("*") ? (blocks.shift()?.[0] ?? "") : "";
  const steps = blocks
    .filter((b) => b.length)
    .map((b) => {
      const right = b.find((l) => l.startsWith("* ")) ?? b[0];
      return { correct: right.replace(/^\*\s+/, ""), wrong: b.filter((l) => l !== right).map((l) => l.replace(/^-\s+/, "")) };
    });
  if (steps.length === 0) return fail("Write groups of statements separated by an empty line; mark the true one with `* `.");
  if (steps.some((s) => s.wrong.length === 0)) return fail("Every group needs at least one false statement.");
  return { ok: true, data: { prompt, steps } };
}

function parsePairs(src: string): { a: string; b: string }[] {
  return nonEmpty(src)
    .map((l) => l.split("|").map((s) => s.trim()))
    .filter((p) => p.length >= 2 && p[0] && p[1])
    .map(([a, b]) => ({ a, b }));
}

function parseFlashcards(src: string): Parsed<"flashcards"> {
  const cards = parsePairs(src).map(({ a, b }) => ({ front: a, back: b }));
  if (cards.length === 0) return fail("One card per line: `front | back`.");
  return { ok: true, data: { cards } };
}

function parseMemory(src: string): Parsed<"memory"> {
  const pairs = parsePairs(src);
  if (pairs.length < 2) return fail("At least two pairs, one per line: `H₂O | water`.");
  if (pairs.length > 12) return fail("At most 12 pairs.");
  return { ok: true, data: { pairs } };
}

function parseWriteCompare(src: string): Parsed<"write_compare"> {
  const all = lines(src);
  const sep = all.findIndex((l) => l.trim() === "---");
  if (sep < 0) return fail("Write the task, then a line `---`, then the model answer.");
  const prompt = all.slice(0, sep).join("\n").trim();
  const after = all.slice(sep + 1);
  const kw = after.findIndex((l) => /^(keywords|মূল শব্দ)\s*:/i.test(l.trim()));
  const model = (kw >= 0 ? after.slice(0, kw) : after).join("\n").trim();
  const keywords = kw >= 0 ? after[kw].replace(/^[^:]*:/, "").split(",").map((s) => s.trim()).filter(Boolean) : [];
  if (!prompt || !model) return fail("Both the task and the model answer are needed.");
  return { ok: true, data: { prompt, model, keywords } };
}

function parseSet(src: string): Parsed<"set"> {
  const parts = lines(src).join("\n").split(/^===\s*/m).slice(1);
  if (parts.length === 0) return fail("Start each question with a line `=== choice` (or true_false, blanks, short_answer, numeric …).");
  const items: ChildData[] = [];
  for (const [i, part] of parts.entries()) {
    const nl = part.indexOf("\n");
    const kind = (nl < 0 ? part : part.slice(0, nl)).trim() as ChildKind;
    if (!(SET_CHILD_KINDS as readonly string[]).includes(kind)) return fail(`Question ${i + 1}: unknown type "${kind}".`);
    const r = parseExercise(kind, nl < 0 ? "" : part.slice(nl + 1));
    if (!r.ok) return fail(`Question ${i + 1}: ${r.error}`);
    items.push({ kind, data: r.data } as ChildData);
  }
  if (items.length > 50) return fail("At most 50 questions in a set.");
  return { ok: true, data: { items } };
}

/** "1:05", "01:02:03", "৯০" → seconds; null when it is not a time. */
export function parseTime(s: string): number | null {
  const t = toAscii(s.trim());
  if (!/^\d+(:\d{1,2}){0,2}$/.test(t)) return null;
  const parts = t.split(":").map(Number);
  if (parts.slice(1).some((x) => x > 59)) return null;
  return parts.reduce((a, x) => a * 60 + x, 0);
}

const YT = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;

function parseVideo(src: string): Parsed<"video"> {
  const all = lines(src).join("\n");
  const head = all.match(/^\s*video:\s*(\S+)/i);
  const id = head ? (head[1].match(YT)?.[1] ?? (/^[A-Za-z0-9_-]{11}$/.test(head[1]) ? head[1] : null)) : null;
  if (!id) return fail("Start with the YouTube link: `video: https://youtu.be/…`.");
  const parts = all.split(/^===\s*/m).slice(1);
  if (parts.length === 0) return fail("Add questions: `=== 0:45 choice`, then that question's text.");
  const rows: { at: number; item: ChildData }[] = [];
  for (const [i, part] of parts.entries()) {
    const nl = part.indexOf("\n");
    const [time = "", kind = ""] = (nl < 0 ? part : part.slice(0, nl)).trim().split(/\s+/);
    const at = parseTime(time);
    if (at === null) return fail(`Question ${i + 1}: start the line with a time, e.g. \`=== 1:30 choice\`.`);
    if (!(SET_CHILD_KINDS as readonly string[]).includes(kind)) return fail(`Question ${i + 1}: unknown type "${kind}".`);
    const r = parseExercise(kind as ChildKind, nl < 0 ? "" : part.slice(nl + 1));
    if (!r.ok) return fail(`Question ${i + 1}: ${r.error}`);
    rows.push({ at, item: { kind, data: r.data } as ChildData });
  }
  if (rows.length > 30) return fail("At most 30 questions in a video.");
  rows.sort((a, b) => a.at - b.at);
  return { ok: true, data: { youtube: id, at: rows.map((r) => r.at), items: rows.map((r) => r.item) } };
}

function parseTimeline(src: string): Parsed<"timeline"> {
  const { head, rest } = split(src, (l) => l.includes("|"));
  const events = rest
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((p) => p.length >= 2 && p[0] && p[1])
    .map(([date, title, ...more]) => ({ date, title, text: more.join(" | ") }));
  if (events.length < 2) return fail("At least two events, one per line: `1952 | Language Movement | optional details`.");
  if (events.length > 60) return fail("At most 60 events.");
  return { ok: true, data: { prompt: head, events } };
}

/** `image: <uploaded file or https link>` — the first line of image exercises. */
function imageLine(all: string[]): { image: string; rest: string[] } | null {
  const at = all.findIndex((l) => /^(image|ছবি)\s*:/i.test(l));
  if (at < 0) return null;
  const image = all[at].replace(/^[^:]*:/, "").trim();
  if (!image || /^(javascript|data):/i.test(image)) return null;
  return { image, rest: all.filter((_, i) => i !== at) };
}

const pct = (v: string) => {
  const n = Number(toAscii(v.trim()));
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
};

function parseHotspot(src: string): Parsed<"hotspot"> {
  const img = imageLine(nonEmpty(src));
  if (!img) return fail("Start with the picture: `image: <uploaded file or link>`.");
  const isSpot = (l: string) => /^[*-]\s+[\d০-৯.]+\s*,/.test(l);
  const question = img.rest.filter((l) => !isSpot(l)).join("\n");
  const spots: DataOf["hotspot"]["spots"] = [];
  for (const l of img.rest.filter(isSpot)) {
    const [main, tip] = l.slice(2).split("::").map((x) => x.trim());
    const m = main.match(/^([^,]+),([^,]+),([^,]+),\s*([^,\s]+)\s*(.*)$/);
    const nums = m ? [m[1], m[2], m[3], m[4]].map(pct) : [];
    if (!m || nums.some((n) => n === null)) return fail(`Area "${l}" should be \`* x, y, width, height label\` in percent (0–100).`);
    const [x, y, w, h] = nums as number[];
    if (w <= 0 || h <= 0 || x + w > 100.001 || y + h > 100.001) return fail(`Area "${l}" goes outside the picture.`);
    spots.push({ id: `s${spots.length + 1}`, x, y, w, h, label: m[5].trim(), correct: l.startsWith("*"), ...(tip ? { tip } : {}) });
  }
  if (!question) return fail("Write the question, e.g. `Where is the heart?`.");
  if (!spots.some((s) => s.correct)) return fail("Add at least one right area: `* 40, 30, 15, 15 heart`.");
  return { ok: true, data: { image: img.image, question, spots } };
}

function parseLabelling(src: string): Parsed<"labelling"> {
  const img = imageLine(nonEmpty(src));
  if (!img) return fail("Start with the picture: `image: <uploaded file or link>`.");
  const points: DataOf["labelling"]["points"] = [];
  const extras: string[] = [];
  const prompt: string[] = [];
  for (const l of img.rest) {
    if (l.startsWith("@")) {
      const m = l.slice(1).match(/^\s*([^,]+),([^=]+)=\s*(.+)$/);
      const x = m ? pct(m[1]) : null;
      const y = m ? pct(m[2]) : null;
      if (!m || x === null || y === null) return fail(`Point "${l}" should be \`@ x, y = label\` in percent (0–100).`);
      points.push({ id: `p${points.length + 1}`, x, y, label: m[3].trim() });
    } else if (/^\+\s/.test(l)) extras.push(...l.slice(2).split(",").map((x) => x.trim()).filter(Boolean));
    else prompt.push(l);
  }
  if (points.length < 2) return fail("Add at least two points: `@ 30, 40 = heart`.");
  if (points.length > 20) return fail("At most 20 points.");
  if (new Set(points.map((p) => p.label)).size !== points.length) return fail("Each point needs its own label.");
  return { ok: true, data: { image: img.image, prompt: prompt.join("\n"), points, extras } };
}

function toAscii(s: string) {
  return s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/,/g, "");
}

export function parseExercise<K extends Kind>(kind: K, source: string): Parsed<K> {
  if (source.length > MAX.text || lines(source).length > MAX.lines * 3) return fail("Too long.") as Parsed<K>;
  const p: Record<Kind, () => Parsed> = {
    choice: () => parseChoice(source),
    true_false: () => parseTrueFalse(source),
    blanks: () => parseBlanks(source),
    drag_words: () => parseDragWords(source),
    mark_words: () => parseMarkWords(source),
    matching: () => parseMatching(source),
    ordering: () => parseOrdering(source),
    grouping: () => parseGrouping(source),
    short_answer: () => parseShort(source),
    numeric: () => parseNumeric(source),
    summary: () => parseSummary(source),
    flashcards: () => parseFlashcards(source),
    memory: () => parseMemory(source),
    write_compare: () => parseWriteCompare(source),
    set: () => parseSet(source),
    timeline: () => parseTimeline(source),
    hotspot: () => parseHotspot(source),
    labelling: () => parseLabelling(source),
    video: () => parseVideo(source),
  };
  return p[kind]() as Parsed<K>;
}

export type { AnyData };
