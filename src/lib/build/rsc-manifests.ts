/*
 * The client reference manifests of all pages, with every repeated entry kept once.
 *
 * Next.js writes one page_client-reference-manifest.js per page, and each lists every client component the page may
 * show (id, chunks, server ids): with ~390 pages the same few thousand entries came to 23 MB of the Worker's code.
 * packManifests() keeps each entry once and gives a page only the numbers of its entries; READER is the code that
 * puts one page's manifest together again inside the Worker, when that page is first asked for.
 * Used by scripts/cf/share-manifests.ts, which also proves that every page comes back exactly as it was.
 */
export type Manifest = Record<string, unknown>;
export type Packed = {
  /** By section ("clientModules" …): the entries met anywhere, as [key, value]. */
  entries: Record<string, [string, unknown][]>;
  /** By page: its sections in order. A string is runs of entry numbers ("a.3" = 10, 11, 12); anything else is the value itself. */
  pages: Record<string, [string, unknown][]>;
  /** Lists of file names, each once: { "$": 7 } in an entry stands for lists[7], whose numbers are places in `names`. */
  lists: number[][];
  names: string[];
};

const isMap = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Runs of neighbouring numbers, in base 36: [10,11,12,40] → "a.3,14". */
function runs(ns: number[]): string {
  const out: string[] = [];
  for (let i = 0; i < ns.length; ) {
    let n = 1;
    while (ns[i + n] === ns[i] + n) n++;
    out.push(n > 1 ? `${ns[i].toString(36)}.${n.toString(36)}` : ns[i].toString(36));
    i += n;
  }
  return out.join(",");
}

export function packManifests(manifests: Record<string, Manifest>): Packed {
  const packed: Packed = { entries: {}, pages: {}, lists: [], names: [] };
  const seen = new Map<string, number>();
  const listAt = new Map<string, number>();
  const nameAt = new Map<string, number>();
  const place = <T>(at: Map<string, number>, id: string, list: T[], make: () => T): number => {
    let n = at.get(id);
    if (n === undefined) {
      n = list.push(make()) - 1;
      at.set(id, n);
    }
    return n;
  };
  const shrink = (v: unknown): unknown => {
    if (Array.isArray(v)) {
      if (!v.length || !v.every((x): x is string => typeof x === "string")) return v.map(shrink);
      return { $: place(listAt, JSON.stringify(v), packed.lists, () => v.map((x) => place(nameAt, x, packed.names, () => x))) };
    }
    if (!isMap(v)) return v;
    if ("$" in v) throw new Error('an entry has a key "$"');
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shrink(x)]));
  };
  for (const [page, manifest] of Object.entries(manifests)) {
    packed.pages[page] = Object.entries(manifest).map(([section, value]) => {
      if (!isMap(value)) {
        // A plain string would be read as entry numbers.
        if (typeof value === "string") throw new Error(`${page}: ${section} is text`);
        return [section, value];
      }
      const list = (packed.entries[section] ??= []);
      const ns = Object.entries(value).map(([key, v]) => {
        return place(seen, JSON.stringify([section, key, v]), list, () => [key, shrink(v)]);
      });
      return [section, runs(ns)];
    });
  }
  return packed;
}

/**
 * The code put in front of the Worker's server bundle. The tables are JSON text, read once on the first page an
 * isolate shows. Everything handed out is frozen, as Next.js itself freezes these manifests on Node (load-manifest),
 * so entries shared by many pages cannot be changed by one of them.
 */
export function readerCode(packed: Packed): string {
  return `/* rsc-manifests:start (scripts/cf/share-manifests.ts) */
globalThis.__ndRsc = (() => {
  const text = ${JSON.stringify(JSON.stringify(packed))};
  let data;
  let lists;
  const open = new Map();
  const done = new Map();
  const freeze = (v) => {
    if (typeof v === "object" && v !== null && !Object.isFrozen(v)) {
      Object.freeze(v);
      for (const k of Object.keys(v)) freeze(v[k]);
    }
    return v;
  };
  const grow = (v) => {
    if (typeof v !== "object" || v === null) return v;
    if (Array.isArray(v)) return v.map(grow);
    if ("$" in v) return (lists[v.$] ??= Object.freeze(data.lists[v.$].map((n) => data.names[n])));
    const out = {};
    for (const k of Object.keys(v)) out[k] = grow(v[k]);
    return out;
  };
  const entry = (section, i) => {
    const id = section + i;
    let v = open.get(id);
    if (v === undefined) open.set(id, (v = freeze(grow(data.entries[section][i][1]))));
    return v;
  };
  return (page) => {
    if (done.has(page)) return done.get(page);
    if (!data) { data = JSON.parse(text); lists = new Array(data.lists.length); }
    const parts = Object.hasOwn(data.pages, page) ? data.pages[page] : undefined;
    if (!parts) throw new Error("No client reference manifest for " + page);
    const out = {};
    for (const [section, value] of parts) {
      if (typeof value !== "string") { out[section] = value; continue; }
      const map = {};
      const list = data.entries[section];
      if (value) for (const run of value.split(",")) {
        const [from, n] = run.split(".");
        const a = parseInt(from, 36);
        const b = a + (n ? parseInt(n, 36) : 1);
        for (let i = a; i < b; i++) map[list[i][0]] = entry(section, i);
      }
      out[section] = map;
    }
    freeze(out);
    done.set(page, out);
    return out;
  };
})();
/* rsc-manifests:end */
`;
}

const HEAD = "globalThis.__RSC_MANIFEST = globalThis.__RSC_MANIFEST || {};\nglobalThis.__RSC_MANIFEST[";
/** Page name and manifest of a page_client-reference-manifest.js, or null when it isn't plain data as we know it. */
export function readManifestFile(source: string): { page: string; manifest: Manifest } | null {
  const text = source.replaceAll("\r\n", "\n").trim();
  if (!text.startsWith(HEAD)) return null;
  const at = text.indexOf("] = ", HEAD.length);
  try {
    // The page name may itself contain "] = " in theory: then it does not parse, and the file is left alone.
    const page: unknown = JSON.parse(text.slice(HEAD.length, at));
    const manifest: unknown = JSON.parse(text.slice(at + 4).replace(/;$/, ""));
    return typeof page === "string" && isMap(manifest) ? { page, manifest } : null;
  } catch {
    return null;
  }
}
/** What takes the file's place: OpenNext copies it into the bundle as it stands. */
export const sharedManifestFile = (page: string) => `${HEAD}${JSON.stringify(page)}] = globalThis.__ndRsc(${JSON.stringify(page)});\n`;
