/*
 * Resend webhooks are signed with Svix: HMAC-SHA256 over "<id>.<timestamp>.<body>" with the
 * base64 key after "whsec_"; the header holds one or more "v1,<base64 signature>".
 */

const enc = new TextEncoder();

function fromB64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const toB64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf)));

function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function svixSign(secret: string, id: string, timestamp: string, body: string): Promise<string> {
  const raw = fromB64(secret.replace(/^whsec_/, ""));
  const key = await crypto.subtle.importKey("raw", raw.buffer as ArrayBuffer, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toB64(await crypto.subtle.sign("HMAC", key, enc.encode(`${id}.${timestamp}.${body}`)));
}

/** True when one of the signatures matches and the timestamp is within 5 minutes. */
export async function verifySvix(
  secret: string,
  h: { id: string | null; timestamp: string | null; signature: string | null },
  body: string,
  now = Date.now(),
): Promise<boolean> {
  if (!h.id || !h.timestamp || !h.signature) return false;
  const ts = Number(h.timestamp);
  if (!Number.isFinite(ts) || Math.abs(now / 1000 - ts) > 300) return false;
  const want = await svixSign(secret, h.id, h.timestamp, body);
  return h.signature.split(" ").some((part) => {
    const [v, sig] = part.split(",");
    return v === "v1" && !!sig && same(sig, want);
  });
}

export type ResendEvent = {
  type: string; // email.sent | email.delivered | email.bounced | email.complained | email.delivery_delayed ...
  data?: { email_id?: string; to?: string[]; bounce?: { type?: string; subType?: string; message?: string } };
};

/** What the event means for us. Transient bounces (full inbox, greylisting) don't suppress. */
export function classify(ev: ResendEvent): { status: "delivered" | "bounced" | "complained" | null; suppress: boolean } {
  if (ev.type === "email.delivered") return { status: "delivered", suppress: false };
  if (ev.type === "email.complained") return { status: "complained", suppress: true };
  if (ev.type === "email.bounced") {
    const transient = (ev.data?.bounce?.type ?? "").toLowerCase() === "transient";
    return { status: "bounced", suppress: !transient };
  }
  return { status: null, suppress: false };
}
