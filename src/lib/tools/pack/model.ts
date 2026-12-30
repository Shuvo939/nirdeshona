/*
 * The application pack (pure): what one application asks for, what is ready, and whether each file fits.
 * The list and the choices stay in this browser; the files are kept by lib/browser/pack-files. Nothing goes to the server.
 */
export type Want = { w?: number; h?: number; minKb?: number; maxKb?: number };
/** What a circular says about its papers (`circulars.papers`). `more`: other files it asks for, by name. */
export type Papers = { photo?: Want; sign?: Want; certs?: Want; more?: string[] };

export const ITEM_KINDS = ["photo", "sign", "cv", "letter", "certs", "other"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];
export type FileInfo = { name: string; type: string; bytes: number; w?: number; h?: number; at: number };
export type Item = { id: string; kind: ItemKind; /** Only for "other". */ name: string; want: Want; /** Where the size is from. */ by: "usual" | "circular" | "own"; file?: FileInfo };
export type PackKind = "job" | "admission";
export type Pack = { id: string; kind: PackKind; name: string; slug: string; until: string; applyUrl: string; items: Item[]; at: number };
/** What a circular's page hands over. */
export type FromCircular = { slug: string; kind: PackKind; name: string; until: string; applyUrl: string; papers: Papers };

export const PACK_KEY = "nd.mine.pack.v1";
export const MAX_PACKS = 8;
/** A circular may still add one past that; more than this is never read. */
const READ_PACKS = 40;
export const MAX_ITEMS = 16;

/** The size most government forms ask for (Teletalk's; lib/tools/photo/presets has the source). */
const USUAL: Partial<Record<ItemKind, Want>> = { photo: { w: 300, h: 300, maxKb: 100 }, sign: { w: 300, h: 80, maxKb: 60 } };
const LIST: Record<PackKind, ItemKind[]> = { job: ["photo", "sign", "cv", "letter", "certs"], admission: ["photo", "sign", "certs"] };

const LIMIT = { side: 6000, kb: 50_000 };
const whole = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) && v >= 1 && v <= max ? Math.round(v) : undefined);
export function cleanWant(v: unknown): Want {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const w = whole(o.w, LIMIT.side);
  const h = whole(o.h, LIMIT.side);
  const maxKb = whole(o.maxKb, LIMIT.kb);
  const minKb = whole(o.minKb, LIMIT.kb);
  return { ...(w && h ? { w, h } : {}), ...(minKb && (!maxKb || minKb < maxKb) ? { minKb } : {}), ...(maxKb ? { maxKb } : {}) };
}
export const isEmptyWant = (w: Want) => !w.w && !w.maxKb && !w.minKb;

const latin = (s: string) => s.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
/** "300x300, 100 KB", "৩০০×৮০ ২০-৬০ কেবি", "2 MB": null when nothing in it is a size. */
export function readWant(text: string): Want | null {
  const s = latin(text).toLowerCase().replace(/(\d),(?=\d{3}\b)/g, "$1");
  const side = /(\d{2,4})\s*(?:px|পিক্সেল)?\s*[x×*✕]\s*(\d{2,4})/.exec(s);
  const rest = side ? s.replace(side[0], " ") : s;
  const kb = /(?:(\d+(?:\.\d+)?)\s*(kb|কেবি|mb|এমবি)?\s*(?:-|–|to|থেকে)\s*)?(\d+(?:\.\d+)?)\s*(kb|কেবি|mb|এমবি)/.exec(rest);
  const size = (n: string | undefined, unit: string | undefined) => (n ? Number(n) * (unit === "mb" || unit === "এমবি" ? 1000 : 1) : undefined);
  const want = cleanWant({ w: side ? Number(side[1]) : undefined, h: side ? Number(side[2]) : undefined, minKb: size(kb?.[1], kb?.[2] ?? kb?.[4]), maxKb: size(kb?.[3], kb?.[4]) });
  return isEmptyWant(want) ? null : want;
}
/** The other way round, for the admin's field and the public page. */
export const wantText = (w: Want | undefined, n: (v: number) => string = String) =>
  !w ? "" : [w.w && w.h ? `${n(w.w)}×${n(w.h)}` : "", w.maxKb ? `${w.minKb ? `${n(w.minKb)}-` : ""}${n(w.maxKb)} KB` : ""].filter(Boolean).join(", ");

let count = 0;
export const newId = () => `${Date.now().toString(36)}${(count++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const item = (kind: ItemKind, papers: Papers, name = ""): Item => {
  const own = kind === "photo" || kind === "sign" || kind === "certs" ? papers[kind] : undefined;
  return { id: newId(), kind, name, want: own && !isEmptyWant(own) ? own : (USUAL[kind] ?? {}), by: own && !isEmptyWant(own) ? "circular" : "usual" };
};

export function newPack(kind: PackKind, name: string, from?: FromCircular): Pack {
  const papers = from?.papers ?? {};
  return {
    id: newId(), kind, name: (from?.name ?? name).slice(0, 200), slug: from?.slug ?? "", until: from?.until ?? "", applyUrl: from?.applyUrl ?? "",
    items: [...LIST[kind].map((k) => item(k, papers)), ...(papers.more ?? []).map((n) => item("other", papers, n))].slice(0, MAX_ITEMS),
    at: Date.now(),
  };
}
/** The circular may have been corrected since: dates and sizes follow it, but for what the person set themself. */
export function refreshPack(p: Pack, from: FromCircular): Pack {
  return {
    ...p, name: from.name.slice(0, 200), until: from.until, applyUrl: from.applyUrl,
    items: p.items.map((i) => {
      const own = i.kind === "photo" || i.kind === "sign" || i.kind === "certs" ? from.papers[i.kind] : undefined;
      return own && i.by !== "own" && !isEmptyWant(own) ? { ...i, want: own, by: "circular" } : i;
    }),
  };
}

export type Problem = "type" | "side" | "big" | "small";
const PICTURE = /^image\/jpe?g$/;
const PAPER = /^(application\/pdf|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document|image\/jpe?g)$/;
/** Is it a file this item can hold at all? Another kind of picture can be put right; a song can't. */
export const canHold = (kind: ItemKind, type: string) => (kind === "photo" || kind === "sign" ? type.startsWith("image/") : PAPER.test(type) || type.startsWith("image/"));
/** What a form would refuse. A KB may be 1000 or 1024 bytes there: the largest is read kindly, the smallest too. */
export function problemsOf(i: Pick<Item, "kind" | "want">, f: FileInfo): Problem[] {
  const out: Problem[] = [];
  const pic = i.kind === "photo" || i.kind === "sign";
  if (!(pic ? PICTURE : PAPER).test(f.type)) out.push("type");
  if (i.want.w && f.w && (f.w !== i.want.w || f.h !== i.want.h)) out.push("side");
  if (i.want.maxKb && f.bytes > i.want.maxKb * 1024) out.push("big");
  if (i.want.minKb && f.bytes < i.want.minKb * 1000) out.push("small");
  return out;
}
export const isReady = (i: Item) => !!i.file && !problemsOf(i, i.file).length;
export const readyCount = (p: Pack) => p.items.filter(isReady).length;

/** Files of earlier packs that fit the new one as they are. A letter is written to one office: never carried over. */
export function carryOver(to: Pack, packs: Pack[]): { item: Item; from: { pack: string; item: string }; file: FileInfo }[] {
  const old = packs.filter((p) => p.id !== to.id).sort((a, b) => b.at - a.at);
  return to.items.flatMap((i) => {
    if (i.file || i.kind === "letter" || i.kind === "other") return [];
    for (const p of old) for (const o of p.items) if (o.kind === i.kind && o.file && !problemsOf(i, o.file).length) return [{ item: i, from: { pack: p.id, item: o.id }, file: o.file }];
    return [];
  });
}

const FILE_NAME: Record<ItemKind, string> = { photo: "photo", sign: "signature", cv: "cv", letter: "application", certs: "certificates", other: "" };
const EXT: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/jpg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic" };
export const safeName = (s: string) => s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().replace(/^\.+|\.+$/g, "").slice(0, 80);
/** Plain names, one of each: what forms and offices take without trouble. */
export function zipNames(items: Item[]): Map<string, string> {
  const used = new Set<string>();
  const out = new Map<string, string>();
  for (const i of items) {
    if (!i.file) continue;
    const ext = EXT[i.file.type] ?? (i.file.type.includes("wordprocessingml") ? "docx" : (/\.(\w{2,5})$/.exec(i.file.name)?.[1] ?? "bin"));
    const base = FILE_NAME[i.kind] || safeName(i.name) || "file";
    let name = `${base}.${ext}`;
    for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base}-${n}.${ext}`;
    used.add(name.toLowerCase());
    out.set(i.id, name);
  }
  return out;
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const web = (v: unknown) => (/^https?:\/\//.test(str(v, 500)) ? str(v, 500) : "");
/** Whatever this browser kept, made safe to use. */
export function parsePacks(raw: unknown): Pack[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, READ_PACKS).flatMap((p): Pack[] => {
    if (!p || typeof p !== "object" || !str(p.id, 40) || !Array.isArray(p.items)) return [];
    const items = (p.items as unknown[]).slice(0, MAX_ITEMS).flatMap((v): Item[] => {
      const i = (v ?? {}) as Record<string, unknown>;
      if (!str(i.id, 40) || !(ITEM_KINDS as readonly unknown[]).includes(i.kind)) return [];
      const f = i.file as FileInfo | undefined;
      const file = f && typeof f.bytes === "number" && typeof f.type === "string" ? { name: str(f.name, 200), type: f.type, bytes: f.bytes, at: Number(f.at) || 0, ...(f.w && f.h ? { w: Number(f.w), h: Number(f.h) } : {}) } : undefined;
      return [{ id: str(i.id, 40), kind: i.kind as ItemKind, name: str(i.name, 80), want: cleanWant(i.want), by: i.by === "circular" || i.by === "own" ? i.by : "usual", ...(file ? { file } : {}) }];
    });
    return [{ id: str(p.id, 40), kind: p.kind === "admission" ? "admission" : "job", name: str(p.name, 200), slug: str(p.slug, 80), until: /^\d{4}-\d\d-\d\d$/.test(p.until) ? p.until : "", applyUrl: web(p.applyUrl), items, at: Number(p.at) || 0 }];
  });
}
