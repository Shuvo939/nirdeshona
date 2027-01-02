/* A conversation with Disha as it is sent to the account, and as a text file (pure; browser and server). */

/** Messages kept of one conversation. */
export const CHAT_TURNS = 200;
/** Of these the newest can still be followed up. */
const LIVE = 10;
/** Below CHAT_BYTES of the server (lib/help/chats.ts), with room for the title and the rest. */
const ROOM = 280_000;

type Turn = { from: "user" | "agent"; text: string };

/** What goes to the account: older answers without what only the newest ones need, and the oldest left out when there is no more room. */
export function lean<T extends Turn>(msgs: T[]): T[] {
  const kept = msgs.slice(-CHAT_TURNS);
  const out = kept.map((m, i): T => (m.from === "agent" && i < kept.length - LIVE ? { ...m, sig: undefined, suggestions: undefined, of: undefined } : m));
  let size = out.reduce((n, m) => n + JSON.stringify(m).length + 1, 0);
  while (size > ROOM && out.length > 2) size -= JSON.stringify(out.shift()).length + 1;
  return out;
}

const bn = { me: "আমি", her: "দিশা", photo: "[ছবি]" };
const en = { me: "Me", her: "Disha", photo: "[photo]" };
/** One conversation to read anywhere. */
export function chatText(c: { title: string; when: string; msgs: (Turn & { photo?: boolean })[] }, lang: "bn" | "en"): string {
  const T = lang === "bn" ? bn : en;
  const lines = c.msgs.filter((m) => m.text.trim() || m.photo).map((m) => `${m.from === "user" ? T.me : T.her}:\n${[m.photo ? T.photo : "", m.text.trim()].filter(Boolean).join(" ")}`);
  return [`${c.title}\n${c.when}`, ...lines].join("\n\n");
}
export const manyTexts = (list: string[]) => list.join(`\n\n${"=".repeat(40)}\n\n`);
