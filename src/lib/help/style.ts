import type { Lang } from "./agent-core";

/*
 * How somebody likes Disha's answers (pure): short or detailed, "তুমি" or "আপনি", a hint first or the solution. Chosen in her
 * settings, or said to her in words. A member's is in their preferences (profiles.prefs), a guest's in their browser. It shapes
 * what AI writes for them; an answer kept for everybody stays as it is.
 */

export const LENGTHS = ["auto", "short", "long"] as const;
export const ADDRESSES = ["auto", "tumi", "apni"] as const;
export const FIRSTS = ["direct", "hint"] as const;
export type ChatStyle = { length: (typeof LENGTHS)[number]; address: (typeof ADDRESSES)[number]; first: (typeof FIRSTS)[number] };
export const PLAIN_STYLE: ChatStyle = { length: "auto", address: "auto", first: "direct" };

const one = <T extends string>(v: unknown, of: readonly T[]): T => (of as readonly unknown[]).includes(v) ? (v as T) : of[0]!;
/** Anything stored or sent → a whole style. */
export function readStyle(v: unknown): ChatStyle {
  const r = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { length: one(r.length, LENGTHS), address: one(r.address, ADDRESSES), first: one(r.first, FIRSTS) };
}

/** For the AI teacher; empty when they left everything to her. */
export function styleNote(s: ChatStyle): string {
  const lines = [
    s.length === "short" ? "Keep it short: the answer first, then only what is needed." : s.length === "long" ? "Explain in detail, with one more example." : "",
    s.address === "tumi" ? 'In Bangla address them as "তুমি", whatever is said above.' : s.address === "apni" ? 'In Bangla address them as "আপনি", whatever is said above.' : "",
  ].filter(Boolean);
  return lines.length ? `THIS READER ASKED FOR (manner only; accuracy and the reply format stay):\n${lines.map((l) => `- ${l}`).join("\n")}` : "";
}

const re = (s: string) => new RegExp(s.normalize("NFC"), "iu");
const LASTS = re("এখন থেকে|এখন হতে|সব ?সময়|সর্বদা|e?khon theke|akhon theke|sob ?somoy|from now on|\\balways\\b|(?:দিও|দিয়ো|দিবা|দিবে|দেবে|দেবেন|দিবেন|দিয়েন|বলবা|বলবে|বলবেন|বলিও|বইলো|লিখবা|লিখবে|লিখবেন)(?:\\s|[।!.,]|$)");
const TELLS = re("উত্তর|বল|লিখ|বোঝা|বুঝা|দি[ওবয়]|দেবে|answer|repl|explain|uttor|bol");
const SHORT = re("ছোট|সংক্ষেপে|সংক্ষিপ্ত|অল্প কথায়|\\bshort|\\bbrief|choto|chhoto|songkhep");
const LONG = re("বিস্তারিত|বড় করে|লম্বা|\\bdetail|\\blong(?:er)?\\b|bistarito");
const HINT = re("(?:আগে|প্রথমে|শুধু|first|only|age).{0,20}(?:ইঙ্গিত|হিন্ট|hint)|(?:ইঙ্গিত|হিন্ট|hints?).{0,12}(?:আগে|প্রথমে|first)");
const DIRECT = re("(?:সরাসরি|সোজাসুজি|direct(?:ly)?|straight).{0,20}(?:উত্তর|সমাধান|answer|solution|বল|দি|দে)|(?:ইঙ্গিত|হিন্ট|hints?) (?:লাগবে না|দিও না|দেবেন না|ছাড়া)");
const RESET = re("(?:আগের মতো|স্বাভাবিকভাবে|normally|as before).{0,16}(?:উত্তর|বল|answer|repl)");
const TUMI = re("তুমি করে|(?:আমাকে|আমারে) ['\"“‘]?তুমি['\"”’]? (?:বল|ডাক)|tumi kore|amake tumi bol|(?:call|address) me (?:as )?tumi");
const APNI = re("আপনি করে|(?:আমাকে|আমারে) ['\"“‘]?আপনি['\"”’]? (?:বল|ডাক)|apni kore|amake apni bol|(?:call|address) me (?:as )?apni");

/** "এখন থেকে ছোট করে উত্তর দিও", "আমাকে তুমি করে বলো": how they want her from now on; null when it is anything else. */
export function styleSaid(message: string): Partial<ChatStyle> | null {
  const m = message.normalize("NFC").trim();
  // With a question in it, the question comes first; the wish is for that answer alone.
  if (m.length > 120 || m.split(/\s+/).length > 14 || /[?:=]|\d/.test(m)) return null;
  const not = /(?:না|don'?t|never)(?:\s|[।!.,]|$)/iu.test(m);
  const out: Partial<ChatStyle> = {};
  const [tumi, apni] = [TUMI.test(m), APNI.test(m)];
  if (tumi !== apni) out.address = tumi === not ? "apni" : "tumi";
  // "আপনি করে না, তুমি করে বলো"
  else if (tumi) out.address = m.search(TUMI) > m.search(APNI) ? "tumi" : "apni";
  if (LASTS.test(m) && TELLS.test(m)) {
    if (RESET.test(m)) return { ...PLAIN_STYLE };
    if (DIRECT.test(m)) out.first = "direct";
    else if (HINT.test(m)) out.first = "hint";
    if (!not && SHORT.test(m) !== LONG.test(m)) out.length = SHORT.test(m) ? "short" : "long";
  }
  return Object.keys(out).length ? out : null;
}

const SAID = {
  bn: { short: "ছোট করে উত্তর দেব", long: "বিস্তারিত বুঝিয়ে বলব", tumi: "“তুমি” করে বলব", apni: "“আপনি” করে বলব", hint: "অঙ্কে আগে ইঙ্গিত দেব, পুরো সমাধান চাইলে তারপর", direct: "অঙ্কে সরাসরি পুরো সমাধান দেব", auto: "আগের মতোই উত্তর দেব" },
  en: { short: "keep my answers short", long: "explain in detail", tumi: "call you “তুমি” in Bangla", apni: "call you “আপনি” in Bangla", hint: "give a hint first in sums, and the whole solution when you ask", direct: "give the whole solution of sums at once", auto: "answer as before" },
};
/** What she says to it. `kept`: false in a temporary chat, where nothing is kept. */
export function styleReply(said: Partial<ChatStyle>, style: ChatStyle, lang: Lang, kept: boolean): string {
  const parts = said.length === "auto" ? [SAID[lang].auto] : Object.values(said).map((v) => SAID[lang][v]);
  if (lang === "en") return kept ? `All right. From now on I'll ${parts.join(", and ")}. To change it, just tell me, or open the menu above, then Settings.` : `All right, but this is a temporary chat and nothing is kept from it. Tell me in an ordinary chat, or choose it in the menu under Settings.`;
  const you = style.address === "tumi" ? "চাইলে আমাকে বলো, বা ওপরের মেনু থেকে সেটিংসে বদলে নাও" : "চাইলে আমাকে বলুন, বা ওপরের মেনু থেকে সেটিংসে বদলে নিন";
  return kept ? `ঠিক আছে, এখন থেকে ${parts.join(", আর ")}। বদলাতে ${you}।` : "ঠিক আছে, তবে এটা অস্থায়ী চ্যাট, এখান থেকে কিছু মনে রাখা হয় না। সাধারণ চ্যাটে বলুন, বা মেনুর সেটিংসে বেছে নিন।";
}
