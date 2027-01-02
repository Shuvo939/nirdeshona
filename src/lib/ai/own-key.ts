import "server-only";

import { env } from "@/lib/env";

/*
 * Keeping a member's key: AES-256-GCM with a new IV each time, bound to the person and the company (AAD),
 * so a row copied to somebody else can't be opened. The secret is AI_KEYS_SECRET, used for nothing else.
 * To change it: add AI_KEYS_SECRET_2 (then _3 …). New writes take the newest; old rows still open and are
 * written again when used.
 */
const NAME = (v: number) => (v === 1 ? "AI_KEYS_SECRET" : `AI_KEYS_SECRET_${v}`);
const secret = (v: number) => {
  const s = env(NAME(v));
  return s && s.length >= 32 ? s : null;
};
export function keyVersion(): number {
  let v = 0;
  while (v < 20 && secret(v + 1)) v++;
  return v;
}
/** Without the secret nothing is kept, and the whole feature is closed. */
export const canKeepKeys = () => keyVersion() > 0;

const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const text = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer)));
const utf = new TextEncoder();

async function aes(v: number): Promise<CryptoKey> {
  const s = secret(v);
  if (!s) throw new Error(`${NAME(v)} is not set`);
  const raw = await crypto.subtle.importKey("raw", utf.encode(s), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(0), info: utf.encode("nirdeshona:own-ai") }, raw, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export type Sealed = { encryptedKey: string; iv: string; keyVersion: number };
export async function seal(plain: string, owner: string, what: string): Promise<Sealed> {
  const v = keyVersion();
  if (!v) throw new Error("AI_KEYS_SECRET is not set");
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const out = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: utf.encode(`${owner}\n${what}`) }, await aes(v), utf.encode(plain));
  return { encryptedKey: text(out), iv: text(iv), keyVersion: v };
}
/** null: not theirs, changed, or the secret is gone. */
export async function unseal(s: Sealed, owner: string, what: string): Promise<string | null> {
  try {
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(s.iv), additionalData: utf.encode(`${owner}\n${what}`) }, await aes(s.keyVersion), bytes(s.encryptedKey)));
  } catch {
    return null;
  }
}
