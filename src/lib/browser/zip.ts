/*
 * A small ZIP writer: files are stored, not squeezed (photos and PDFs do not get smaller anyway).
 * Enough for Word files and for handing over several files at once. No library needed.
 */
export type ZipEntry = { name: string; data: Uint8Array | string };

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of data) c = TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function zip(entries: ZipEntry[]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder();
  const files = entries.map((e) => {
    const data = typeof e.data === "string" ? enc.encode(e.data) : e.data;
    return { name: enc.encode(e.name), data, crc: crc32(data) };
  });
  const size = files.reduce((n, f) => n + 76 + 2 * f.name.length + f.data.length, 22);
  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  let at = 0;
  const u16 = (v: number) => {
    view.setUint16(at, v, true);
    at += 2;
  };
  const u32 = (v: number) => {
    view.setUint32(at, v, true);
    at += 4;
  };
  const bytes = (b: Uint8Array) => {
    out.set(b, at);
    at += b.length;
  };
  // Version 2.0, UTF-8 names, stored, 1 January 1980.
  const common = (f: (typeof files)[number]) => {
    u16(20); u16(0x0800); u16(0); u16(0); u16(0x21); u32(f.crc); u32(f.data.length); u32(f.data.length); u16(f.name.length); u16(0);
  };
  const starts = files.map((f) => {
    const start = at;
    u32(0x04034b50); common(f); bytes(f.name); bytes(f.data);
    return start;
  });
  const dir = at;
  files.forEach((f, i) => {
    u32(0x02014b50); u16(20); common(f); u16(0); u16(0); u16(0); u32(0); u32(starts[i]); bytes(f.name);
  });
  const dirSize = at - dir;
  u32(0x06054b50); u16(0); u16(0); u16(files.length); u16(files.length); u32(dirSize); u32(dir); u16(0);
  return out;
}

/** Told of every file a studio hands over: the application pack keeps it (components/tools/pack/pack-bar). */
export const SAVED_EVENT = "nd:saved";

/** Hands a made file to the person. */
export function saveFile(data: BlobPart, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  window.dispatchEvent(new CustomEvent(SAVED_EVENT, { detail: new File([data], name, { type }) }));
}
