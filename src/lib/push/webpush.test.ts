import { describe, expect, it } from "vitest";

import { b64url, encryptPayload, fromB64url, generateVapidKeys, pushRequest, vapidAuthorization } from "./webpush";

const enc = new TextEncoder();
async function hkdf(salt: Uint8Array<ArrayBuffer>, ikm: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, n: number) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, n * 8));
}

/** What the browser does (RFC 8291), to prove our encryption round-trips. */
async function decrypt(body: Uint8Array, ua: CryptoKeyPair, uaPublic: Uint8Array<ArrayBuffer>, auth: Uint8Array<ArrayBuffer>) {
  const salt = body.slice(0, 16);
  const rs = new DataView(body.buffer, body.byteOffset).getUint32(16);
  const idlen = body[20];
  const asPublic = body.slice(21, 21 + idlen);
  const cipher = body.slice(21 + idlen);
  const asKey = await crypto.subtle.importKey("raw", asPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: asKey }, ua.privateKey, 256));
  const info = new Uint8Array([...enc.encode("WebPush: info\0"), ...uaPublic, ...asPublic]);
  const ikm = await hkdf(auth, shared, info, 32);
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"]);
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, key, cipher));
  return { rs, idlen, text: new TextDecoder().decode(plain.slice(0, -1)), last: plain.at(-1) };
}

describe("web push", () => {
  it("base64url round-trips", () => {
    const b = crypto.getRandomValues(new Uint8Array(65));
    expect(fromB64url(b64url(b))).toEqual(b);
  });

  it("encrypts a payload the browser can decrypt", async () => {
    const ua = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
    const uaPublic = new Uint8Array(await crypto.subtle.exportKey("raw", ua.publicKey));
    const auth = crypto.getRandomValues(new Uint8Array(16));
    const payload = JSON.stringify({ title: "রহিম উদ্দিন", body: "আসসালামু আলাইকুম", url: "/bn/messages/x" });
    const body = await encryptPayload(payload, { p256dh: b64url(uaPublic), auth: b64url(auth) });
    const out = await decrypt(body, ua, uaPublic, auth);
    expect(out).toEqual({ rs: 4096, idlen: 65, text: payload, last: 2 });
  });

  it("signs a VAPID token the public key verifies", async () => {
    const keys = await generateVapidKeys();
    const h = await vapidAuthorization("https://fcm.googleapis.com/fcm/send/abc", keys, "mailto:x@example.com", Date.UTC(2026, 11, 10));
    const m = h.match(/^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/)!;
    expect(m[4]).toBe(keys.publicKey);
    const claims = JSON.parse(new TextDecoder().decode(fromB64url(m[2])));
    expect(claims.aud).toBe("https://fcm.googleapis.com");
    expect(claims.sub).toBe("mailto:x@example.com");
    const pub = await crypto.subtle.importKey("raw", fromB64url(keys.publicKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pub, fromB64url(m[3]), enc.encode(`${m[1]}.${m[2]}`));
    expect(ok).toBe(true);
  });

  it("builds the request with the right headers", async () => {
    const keys = await generateVapidKeys();
    const ua = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
    const sub = { endpoint: "https://push.example/abc", p256dh: b64url(await crypto.subtle.exportKey("raw", ua.publicKey)), auth: b64url(crypto.getRandomValues(new Uint8Array(16))) };
    const r = await pushRequest(sub, "{}", keys, "mailto:x@example.com", { urgency: "high", topic: "dm:1234-abcd" });
    const h = r.init.headers as Record<string, string>;
    expect(r.url).toBe(sub.endpoint);
    expect(h["content-encoding"]).toBe("aes128gcm");
    expect(h.urgency).toBe("high");
    expect(h.topic).toBe("dm1234-abcd");
  });
});
