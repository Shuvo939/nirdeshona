/*
 * A short recording as the plainest sound file there is (WAV: one channel, 16 bits, 16,000 a second), what speech
 * models want. Made in the browser, whatever it records in, so the server can read the length from the file
 * itself and trust it. Pure, so it is unit-tested.
 */
export const RATE = 16_000;
/** The longest recording, in seconds. */
export const MAX_SECONDS = 30;
const HEAD = 44;
/** What the server takes: a little over the longest, for the last moment before it stops. */
export const MAX_BYTES = HEAD + RATE * 2 * (MAX_SECONDS + 1);

export function toWav(sound: Float32Array): ArrayBuffer {
  const out = new ArrayBuffer(HEAD + sound.length * 2);
  const v = new DataView(out);
  const word = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  word(0, "RIFF");
  v.setUint32(4, out.byteLength - 8, true);
  word(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true);
  v.setUint32(28, RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  word(36, "data");
  v.setUint32(40, sound.length * 2, true);
  for (let i = 0; i < sound.length; i++) v.setInt16(HEAD + i * 2, Math.round(Math.max(-1, Math.min(1, sound[i]!)) * 32_767), true);
  return out;
}

/** How long it is, in seconds; null when it isn't exactly such a file, is empty or is too long. */
export function wavSeconds(file: ArrayBuffer): number | null {
  if (file.byteLength <= HEAD || file.byteLength > MAX_BYTES) return null;
  const v = new DataView(file);
  const word = (at: number) => String.fromCharCode(v.getUint8(at), v.getUint8(at + 1), v.getUint8(at + 2), v.getUint8(at + 3));
  const ours = word(0) === "RIFF" && word(8) === "WAVE" && word(12) === "fmt " && v.getUint16(20, true) === 1 && v.getUint16(22, true) === 1 && v.getUint32(24, true) === RATE && v.getUint16(34, true) === 16 && word(36) === "data";
  if (!ours || v.getUint32(40, true) !== file.byteLength - HEAD) return null;
  return (file.byteLength - HEAD) / (RATE * 2);
}

/** Nobody spoke: the loudest tenth of a second is still quiet. A model makes up words out of silence. */
export function isSilent(sound: Float32Array): boolean {
  const step = RATE / 10;
  for (let at = 0; at < sound.length; at += step) {
    let sum = 0;
    const end = Math.min(sound.length, at + step);
    for (let i = at; i < end; i++) sum += sound[i]! * sound[i]!;
    if (Math.sqrt(sum / (end - at)) > 0.01) return false;
  }
  return true;
}
