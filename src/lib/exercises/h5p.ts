import { SET_CHILD_KINDS, type ChildKind, type Kind } from "./model";

/*
 * H5P import (Step 13): an .h5p package (a zip with h5p.json and content/content.json) becomes our
 * exercise *source text*, which fills the editor; the author checks the preview and saves as usual.
 * Pure and browser-safe: the zip is read with the built-in DecompressionStream, nothing reaches the
 * server until the author saves. Media files inside the package (images, audio, video) are not
 * imported; image-based types (memory game, image hotspots) are not supported.
 */

export type H5PImport = { title: string; kind: Kind; source: string; notes: string[]; locale: "bn" | "en" | null };

export class H5PError extends Error {}

/* ------------------------------------------------------------------ text helpers */

const ENTITIES: Record<string, string> = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };

/** H5P fields are HTML: keep line breaks between blocks, drop tags, decode entities. */
export function htmlText(html: unknown): string {
  if (typeof html !== "string") return "";
  return html
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/\s*(p|div|li|h[1-6]|tr|blockquote)\s*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === "#") {
        const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(n) ? String.fromCodePoint(n) : m;
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/[ \t\u00a0]+/g, " ")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n");
}

/** One line, safe inside our line-based syntax. */
const line = (html: unknown) => htmlText(html).replace(/\n+/g, " ").trim();
/** One line that must not start like a marker (`* `, `- `, `+ `, `= `, `=== `, `1. `, `# `). */
const safe = (s: string) => (/^([*\-+=#]|\d+\.)\s/.test(s) || s.startsWith("===") ? `\u200b${s}` : s);

/** H5P marks answers with *…*; drop tips written as *answer:tip*. */
const stripTips = (text: string) => text.replace(/\*([^*\n]+)\*/g, (_, inner: string) => `*${inner.split(/(?<!\\):/)[0].replace(/\\:/g, ":").trim()}*`);

/* ------------------------------------------------------------------ content types */

type Params = Record<string, unknown>;
type Out = { kind: Kind; source: string };
const arr = (v: unknown): Params[] => (Array.isArray(v) ? (v.filter((x) => x && typeof x === "object") as Params[]) : []);
const obj = (v: unknown): Params => (v && typeof v === "object" ? (v as Params) : {});
const libName = (lib: unknown) => (typeof lib === "string" ? lib.split(" ")[0] : "");

function multiChoice(p: Params): Out | null {
  const answers = arr(p.answers)
    .map((a) => {
      const text = line(a.text);
      const tip = line(obj(a.tipsAndFeedback).chosenFeedback) || line(obj(a.tipsAndFeedback).tip);
      return text ? `${a.correct ? "*" : "-"} ${text.replace(/::/g, ":")}${tip ? ` :: ${tip}` : ""}` : "";
    })
    .filter(Boolean);
  const q = line(p.question);
  if (!q || answers.length < 2 || !answers.some((a) => a.startsWith("*"))) return null;
  return { kind: "choice", source: [safe(q), ...answers].join("\n") };
}

function trueFalse(p: Params): Out | null {
  const q = htmlText(p.question);
  if (!q) return null;
  return { kind: "true_false", source: `${q.split("\n").map(safe).join("\n")}\n= ${String(p.correct) === "true" ? "true" : "false"}` };
}

function blanks(p: Params): Out | null {
  const qs = (Array.isArray(p.questions) ? p.questions : []).map((q) => stripTips(htmlText(q))).filter(Boolean);
  const intro = line(p.text);
  const body = qs.join("\n");
  if (!/\*[^*\n]+\*/.test(body)) return null;
  return { kind: "blanks", source: intro ? `${intro.replace(/\*/g, "")}\n${body}` : body };
}

function dragText(p: Params): Out | null {
  const text = stripTips(htmlText(p.textField));
  if (!/\*[^*\n]+\*/.test(text)) return null;
  const task = line(p.taskDescription).replace(/\*/g, "");
  const extras = [...String(p.distractors ?? "").matchAll(/\*([^*\n]+)\*/g)].map((m) => line(m[1]).replace(/,/g, " ")).filter(Boolean);
  return { kind: "drag_words", source: [task, text, extras.length ? `+ ${extras.join(", ")}` : ""].filter(Boolean).join("\n") };
}

function markWords(p: Params): Out | null {
  const text = htmlText(p.textField);
  if (!/\*[^*\n]+\*/.test(text)) return null;
  const task = line(p.taskDescription);
  return { kind: "mark_words", source: `${task}\n---\n${text}` };
}

function singleChoiceSet(p: Params): Out | null {
  const items = arr(p.choices)
    .map((c) => {
      const answers = (Array.isArray(c.answers) ? c.answers : []).map(line).filter(Boolean);
      const q = line(c.question);
      return q && answers.length >= 2 ? `=== choice\n${safe(q)}\n${answers.map((a, i) => `${i === 0 ? "*" : "-"} ${a}`).join("\n")}` : "";
    })
    .filter(Boolean);
  return items.length ? { kind: "set", source: items.join("\n") } : null;
}

function summary(p: Params): Out | null {
  const groups = arr(p.summaries)
    .map((s) => (Array.isArray(s.summary) ? s.summary.map(line).filter(Boolean) : []))
    .filter((g) => g.length >= 2)
    .map((g) => g.map((t, i) => (i === 0 ? `* ${t}` : safe(t))).join("\n"));
  if (!groups.length) return null;
  return { kind: "summary", source: [line(p.intro), ...groups].join("\n\n") };
}

function cards(list: Params[], front: string, back: string): Out | null {
  const out = list
    .map((c) => [line(c[front]), line(c[back])].map((s) => s.replace(/\|/g, "/")))
    .filter(([f, b]) => f && b)
    .map(([f, b]) => `${f} | ${b}`);
  return out.length ? { kind: "flashcards", source: out.join("\n") } : null;
}

function essay(p: Params): Out | null {
  const task = htmlText(p.taskDescription);
  if (!task) return null;
  const model = htmlText(obj(p.solution).sample) || "—";
  const keywords = arr(p.keywords).map((k) => line(k.keyword).replace(/^\*|\*$/g, "").replace(/,/g, " ")).filter(Boolean);
  return { kind: "write_compare", source: `${task}\n---\n${model}${keywords.length ? `\nkeywords: ${keywords.join(", ")}` : ""}` };
}

function sortParagraphs(p: Params): Out | null {
  const items = (Array.isArray(p.paragraphs) ? p.paragraphs : []).map(line).filter(Boolean);
  if (items.length < 3) return null;
  return { kind: "ordering", source: [line(p.taskDescription), ...items.map((t, i) => `${i + 1}. ${t}`)].filter(Boolean).join("\n") };
}

function timeline(p: Params): Out | null {
  const t = obj(p.timeline);
  const events = arr(t.date)
    .map((d) => {
      const date = String(d.startDate ?? "").split(",").filter(Boolean).join("-");
      const title = line(d.headline).replace(/\|/g, "/");
      const text = line(d.text).replace(/\|/g, "/");
      return date && title ? [date, title, text].filter(Boolean).join(" | ") : "";
    })
    .filter(Boolean);
  if (events.length < 2) return null;
  return { kind: "timeline", source: [line(t.headline), ...events].filter(Boolean).join("\n") };
}

/** Question types allowed as set / video children. */
const CHILD: Record<string, (p: Params) => Out | null> = {
  "H5P.MultiChoice": multiChoice,
  "H5P.TrueFalse": trueFalse,
  "H5P.Blanks": blanks,
  "H5P.DragText": dragText,
  "H5P.MarkTheWords": markWords,
};

function children(list: { library: unknown; params: unknown }[], notes: string[]): Out[] {
  const out: Out[] = [];
  const skipped: Record<string, number> = {};
  for (const c of list) {
    const name = libName(c.library);
    const conv = CHILD[name]?.(obj(c.params));
    if (conv && (SET_CHILD_KINDS as readonly string[]).includes(conv.kind)) out.push(conv);
    else if (name && name !== "H5P.AdvancedText" && name !== "H5P.Text") skipped[name] = (skipped[name] ?? 0) + 1;
  }
  for (const [name, n] of Object.entries(skipped)) notes.push(`Skipped ${n} × ${name} (not supported).`);
  return out;
}

const setOf = (items: Out[]): Out | null => (items.length ? { kind: "set", source: items.map((i) => `=== ${i.kind as ChildKind}\n${i.source}`).join("\n") } : null);

function questionSet(p: Params, notes: string[]): Out | null {
  return setOf(children(arr(p.questions).map((q) => ({ library: q.library, params: q.params })), notes));
}

function column(p: Params, notes: string[]): Out | null {
  return setOf(children(arr(p.content).map((c) => ({ library: obj(c.content).library, params: obj(c.content).params })), notes));
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function interactiveVideo(p: Params, notes: string[]): Out | null {
  const iv = obj(p.interactiveVideo);
  const file = arr(obj(iv.video).files)[0];
  const url = String(file?.path ?? "");
  if (!/youtu\.?be/.test(url)) throw new H5PError("Only interactive videos that play from YouTube can be imported.");
  const list = arr(obj(iv.assets).interactions)
    .map((i) => ({ at: Number(obj(i.duration).from ?? 0), library: obj(i.action).library, params: obj(i.action).params }))
    .sort((a, b) => a.at - b.at);
  const items: string[] = [];
  const skipped: Record<string, number> = {};
  for (const i of list) {
    const name = libName(i.library);
    const conv = CHILD[name]?.(obj(i.params));
    if (conv) items.push(`=== ${mmss(i.at)} ${conv.kind}\n${conv.source}`);
    else if (name) skipped[name] = (skipped[name] ?? 0) + 1;
  }
  for (const [name, n] of Object.entries(skipped)) notes.push(`Skipped ${n} × ${name} in the video (not supported).`);
  if (!items.length) throw new H5PError("This video has no questions we can import.");
  return { kind: "video", source: `video: ${url}\n${items.join("\n")}` };
}

/** Supported main libraries (H5P machine names). */
export const H5P_SUPPORTED = [
  "H5P.MultiChoice",
  "H5P.SingleChoiceSet",
  "H5P.TrueFalse",
  "H5P.Blanks",
  "H5P.DragText",
  "H5P.MarkTheWords",
  "H5P.QuestionSet",
  "H5P.Column",
  "H5P.Summary",
  "H5P.Flashcards",
  "H5P.Dialogcards",
  "H5P.Essay",
  "H5P.SortParagraphs",
  "H5P.Timeline",
  "H5P.InteractiveVideo",
] as const;

/** h5p.json + content.json → exercise source. Throws H5PError with a message for the author. */
export function fromH5P(meta: unknown, content: unknown): H5PImport {
  const m = obj(meta);
  const p = obj(content);
  const main = String(m.mainLibrary ?? "");
  const notes: string[] = [];
  let out: Out | null;
  switch (main) {
    case "H5P.MultiChoice": out = multiChoice(p); break;
    case "H5P.SingleChoiceSet": out = singleChoiceSet(p); break;
    case "H5P.TrueFalse": out = trueFalse(p); break;
    case "H5P.Blanks": out = blanks(p); break;
    case "H5P.DragText": out = dragText(p); break;
    case "H5P.MarkTheWords": out = markWords(p); break;
    case "H5P.QuestionSet": out = questionSet(p, notes); break;
    case "H5P.Column": out = column(p, notes); break;
    case "H5P.Summary": out = summary(p); break;
    case "H5P.Flashcards": out = cards(arr(p.cards), "text", "answer"); break;
    case "H5P.Dialogcards": out = cards(arr(p.dialogs), "text", "answer"); break;
    case "H5P.Essay": out = essay(p); break;
    case "H5P.SortParagraphs": out = sortParagraphs(p); break;
    case "H5P.Timeline": out = timeline(p); break;
    case "H5P.InteractiveVideo": out = interactiveVideo(p, notes); break;
    default:
      throw new H5PError(`${main || "This content type"} can't be imported yet. Supported: ${H5P_SUPPORTED.map((s) => s.slice(4)).join(", ")}.`);
  }
  if (!out) throw new H5PError(`Nothing usable was found in this ${main.slice(4)} (empty, or answers missing).`);
  if (/<img|"path"/.test(JSON.stringify(content)) && main !== "H5P.InteractiveVideo") notes.push("Images and other media in the package were not imported.");
  const lang = String(m.language ?? "").toLowerCase();
  return { title: line(m.title) || main.slice(4), kind: out.kind, source: out.source, notes, locale: lang === "bn" || lang === "en" ? lang : null };
}

/* ------------------------------------------------------------------ the .h5p (zip) file */

const MAX_PACKAGE = 50 * 1024 * 1024;
const MAX_JSON = 5 * 1024 * 1024;

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  const reader = stream.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_JSON) throw new H5PError("The package's content file is too large.");
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** Read h5p.json and content/content.json from an .h5p file (a zip). */
export async function readH5P(file: ArrayBuffer): Promise<{ meta: unknown; content: unknown }> {
  if (file.byteLength > MAX_PACKAGE) throw new H5PError("The file is larger than 50 MB.");
  const bytes = new Uint8Array(file);
  const view = new DataView(file);
  // End of central directory: last 22 bytes + up to 64 KB comment.
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65_535); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new H5PError("This isn't an .h5p file (not a zip).");
  const count = view.getUint16(eocd + 10, true);
  let at = view.getUint32(eocd + 16, true);
  const wanted: Record<string, Uint8Array | null> = { "h5p.json": null, "content/content.json": null };
  const dec = new TextDecoder();
  for (let n = 0; n < count && at + 46 <= bytes.length; n++) {
    if (view.getUint32(at, true) !== 0x02014b50) break;
    const method = view.getUint16(at + 10, true);
    const csize = view.getUint32(at + 20, true);
    const usize = view.getUint32(at + 24, true);
    const nameLen = view.getUint16(at + 28, true);
    const extraLen = view.getUint16(at + 30, true);
    const commentLen = view.getUint16(at + 32, true);
    const local = view.getUint32(at + 42, true);
    const name = dec.decode(bytes.subarray(at + 46, at + 46 + nameLen));
    at += 46 + nameLen + extraLen + commentLen;
    if (!(name in wanted)) continue;
    if (usize > MAX_JSON) throw new H5PError("The package's content file is too large.");
    if (view.getUint32(local, true) !== 0x04034b50) throw new H5PError("The .h5p file is damaged.");
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const raw = bytes.subarray(start, start + csize);
    if (method === 0) wanted[name] = raw;
    else if (method === 8) wanted[name] = await inflate(raw);
    else throw new H5PError("The .h5p file uses a compression we can't read.");
  }
  if (!wanted["h5p.json"] || !wanted["content/content.json"]) throw new H5PError("This zip has no h5p.json / content/content.json — is it an H5P package?");
  try {
    return { meta: JSON.parse(dec.decode(wanted["h5p.json"])), content: JSON.parse(dec.decode(wanted["content/content.json"])) };
  } catch {
    throw new H5PError("The package's JSON couldn't be read.");
  }
}
