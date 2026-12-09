import { ALLOW, OWN_HOSTS, SHORTENERS, TERMS, type Category, type Term } from "./lexicon";

/*
 * Rule-based text analysis: no network, no AI, runs the same in the browser (live hints while
 * typing) and on the server (the decision). It sees through the usual tricks: stretched letters
 * ("fuuuck"), masks ("f*ck", "চু*দ"), leetspeak ("fvck", "sh1t"), spaced letters ("f u c k",
 * "চু দ"), look-alike Cyrillic letters and zero-width characters.
 */

export type Hit = { term: string; category: Category; severity: 1 | 2 | 3; text: string };
export type Analysis = {
  /** Highest severity found (0 = clean). */
  severity: 0 | 1 | 2 | 3;
  categories: Category[];
  hits: Hit[];
  /** The text tried to hide a word (masks, spacing, look-alike letters). */
  obfuscated: boolean;
  links: number;
};

const ZERO_WIDTH = /[​-‏⁠﻿­]/g;
const BANGLA = /[ঀ-৿]/;
const LATIN = /[a-z]/;
const MASK = /[*#]/;
// Look-alike letters people use to dodge filters.
const HOMOGLYPH: Record<string, string> = { а: "a", е: "e", о: "o", р: "p", с: "c", у: "y", х: "x", і: "i", к: "k", м: "m", т: "t", в: "b", н: "h", ѕ: "s", ӏ: "l", "©": "c", "®": "r" };
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i", "|": "l" };

const squeeze3 = (s: string) => s.replace(/(\p{L})\1{2,}/gu, "$1");
const collapse = (s: string) => s.replace(/(\p{L})\1+/gu, "$1");

/** Lower-case, NFC, no zero-width characters, look-alikes mapped, letters repeated 3+ times squeezed. */
export function normalize(text: string): string {
  let s = text.normalize("NFC").toLowerCase().replace(ZERO_WIDTH, "");
  s = s.replace(/[а-яёіѕӏ©®]/g, (c) => HOMOGLYPH[c] ?? c);
  return squeeze3(s);
}

type Token = { raw: string; norm: string; masked: boolean; joined?: boolean };

function normToken(raw: string): { norm: string; masked: boolean; changed: boolean } {
  let t = normalize(raw).replace(/^[!@$*#|.]+|[!@$*#|.]+$/g, "");
  const before = t;
  if (LATIN.test(t) && !BANGLA.test(t)) {
    // Leetspeak inside Latin words only (so numbers in Bangla text stay numbers).
    if (/[a-z]/.test(t) && /[0-9@$!|]/.test(t)) t = t.replace(/[013457@$!|]/g, (c) => LEET[c] ?? c);
    // Accents: "fück" → "fuck"; "fvck" → "fuck".
    t = t.normalize("NFD").replace(/\p{M}/gu, "").replace(/(?<=f)v(?=ck)/, "u");
  }
  return { norm: t, masked: MASK.test(t), changed: t !== before };
}

/** Does a word with masks ("f*ck") fit `term` at its start? Needs at least two real letters. */
function maskFits(token: string, term: string, whole: boolean): boolean {
  if (whole ? token.length !== term.length : token.length < term.length) return false;
  let real = 0;
  for (let i = 0; i < term.length; i++) {
    const c = token[i];
    if (c === "*" || c === "#") continue;
    if (c !== term[i]) return false;
    real++;
  }
  return real >= 2;
}

function tokenize(text: string): Token[] {
  const raws = text.replace(ZERO_WIDTH, "").match(/[\p{L}\p{M}\p{N}*#@$!|]+/gu) ?? [];
  const out: Token[] = [];
  for (const raw of raws) {
    const { norm, masked } = normToken(raw);
    if (norm) out.push({ raw, norm, masked });
  }
  // Spaced-out letters: "f u c k", "f.u.c.k", "চু দ" → one extra joined token.
  const extra: Token[] = [];
  let run: Token[] = [];
  const flush = () => {
    const latin = run.every((t) => LATIN.test(t.norm));
    if (run.length >= (latin ? 3 : 2)) extra.push({ raw: run.map((t) => t.raw).join(" "), norm: run.map((t) => t.norm).join(""), masked: false, joined: true });
    run = [];
  };
  for (const t of out) {
    const short = BANGLA.test(t.norm) ? [...t.norm].length <= 2 : t.norm.length === 1;
    if (short) run.push(t);
    else flush();
  }
  flush();
  return [...out, ...extra];
}

const URL_RE = /\bhttps?:\/\/[^\s]+|\bwww\.[^\s]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|xyz|info|top|io|me|ly|link|site|online|shop|club|bd|in)\b[^\s]*/gi;
const PHONE_RE = /(?:\+?(?:88|৮৮)[\s-]?)?(?:0|০)(?:1|১)[3-9৩-৯](?:[\s-]?[0-9০-৯]){8}(?![0-9০-৯])/;
const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/;

/** Find every list hit and pattern in `text`. `extra` are admin-added terms, `allow` admin-added safe words. */
export function analyze(text: string, extra: Term[] = [], allow: Iterable<string> = []): Analysis {
  const terms = extra.length ? [...TERMS, ...extra] : TERMS;
  const allowed = new Set([...ALLOW, ...allow]);
  const tokens = tokenize(text);
  const hits: Hit[] = [];
  let obfuscated = false;
  const add = (term: Term, raw: string, hidden: boolean) => {
    if (hidden) obfuscated = true;
    if (!hits.some((h) => h.term === term.t)) hits.push({ term: term.t, category: term.c, severity: term.s, text: raw });
  };

  const words = terms.filter((t) => t.k === "word");
  const stems = terms.filter((t) => t.k === "stem");
  for (const tok of tokens) {
    const n = tok.norm;
    if (allowed.has(n)) continue;
    const c = collapse(n);
    const hidden = tok.masked || !!tok.joined || n !== normalize(tok.raw);
    for (const w of words) {
      if (n === w.t || (tok.masked && maskFits(n, w.t, true))) add(w, tok.raw, hidden);
    }
    for (const s of stems) {
      // "fuuck" → "fuck", but only for stems without double letters of their own ("boob" must not catch "bob").
      const loose = collapse(s.t) === s.t && c.startsWith(s.t);
      if (n.startsWith(s.t) || loose || (tok.masked && maskFits(n, s.t, false))) add(s, tok.raw, hidden);
    }
  }

  // Phrases: over the normalized words, also with stretched letters collapsed.
  const plain = tokens.filter((t) => !t.joined);
  const spaced = ` ${plain.map((t) => t.norm).join(" ")} `;
  for (const p of terms) {
    if (p.k !== "phrase") continue;
    const phrase = normalize(p.t);
    if (spaced.includes(` ${phrase}`)) add(p, p.t, false);
  }

  // Links: shorteners, or more than two links to other sites.
  const links = (text.match(URL_RE) ?? []).filter((u) => !OWN_HOSTS.some((h) => u.toLowerCase().includes(h)));
  if (links.some((u) => SHORTENERS.some((h) => u.toLowerCase().includes(h)))) add({ t: "link-shortener", c: "spam", s: 2, k: "word" }, links[0], false);
  else if (links.length > 2) add({ t: "many-links", c: "spam", s: 2, k: "word" }, links.slice(0, 3).join(" "), false);

  // Phone numbers and e-mail addresses.
  const phone = text.match(PHONE_RE);
  if (phone) add({ t: "phone", c: "personal", s: 2, k: "word" }, phone[0], false);
  const email = text.match(EMAIL_RE);
  if (email) add({ t: "email", c: "personal", s: 2, k: "word" }, email[0], false);

  // Shouting and flooding.
  const latin = text.replace(/[^A-Za-z]/g, "");
  if (latin.length >= 20 && latin.replace(/[^A-Z]/g, "").length / latin.length > 0.8) add({ t: "shouting", c: "mild", s: 1, k: "word" }, text.slice(0, 30), false);
  const counts = new Map<string, number>();
  for (const t of plain) counts.set(t.norm, (counts.get(t.norm) ?? 0) + 1);
  if ([...counts.values()].some((n) => n >= 8) || /(.)\1{14,}/u.test(text)) add({ t: "flood", c: "spam", s: 1, k: "word" }, text.slice(0, 30), false);

  const severity = hits.reduce<number>((m, h) => Math.max(m, h.severity), 0) as Analysis["severity"];
  const categories = [...new Set(hits.sort((a, b) => b.severity - a.severity).map((h) => h.category))];
  return { severity, categories, hits, obfuscated, links: links.length };
}

/** True when the text holds anything extreme (severity 3): the backstop in the data layer. */
export function isExtreme(text: string): boolean {
  return analyze(text).severity === 3;
}

/** Replace phone numbers and e-mail addresses so personal data never leaves for an AI provider. */
export function redactPersonal(text: string): string {
  return text.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]").replace(/\+?[0-9০-৯](?:[\s-]?[0-9০-৯]){7,}/g, "[phone]");
}
