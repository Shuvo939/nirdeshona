/* Is the draft of a post a question? Then others may have asked it before (components/feed/asked-before.tsx). */

const ASKS = /[?？]|(^|\s)(কি|কী|কীভাবে|কিভাবে|কেন|কোথায়|কখন|কত|কোন|কোনটা|কোনটি|কেমন|কার|কারা|কাকে|how|what|why|where|when|which|who|can i|should i)(?=\s|$|[,।!])/iu;

/** The part worth looking up, or null while it isn't a question yet. */
export function questionIn(text: string): string | null {
  // No links, pictures or quoted lines: only what the writer says.
  const own = text
    .normalize("NFC")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^>.*$/gm, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return own.length >= 15 && own.split(" ").length >= 3 && ASKS.test(own) ? own.slice(0, 200) : null;
}

/** Changed enough since the last look to be worth another one. */
export const grewEnough = (was: string | null, now: string) => !was || Math.abs(now.length - was.length) >= 20 || !now.startsWith(was.slice(0, Math.min(was.length, 30)));
