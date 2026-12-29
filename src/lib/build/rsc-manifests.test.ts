import { describe, expect, it } from "vitest";

import { packManifests, readerCode, readManifestFile, sharedManifestFile, type Manifest } from "./rsc-manifests";

const client = (id: number, ...chunks: string[]) => ({ id, name: "*", chunks, async: false });
const manifest = (extra: Manifest = {}): Manifest => ({
  moduleLoading: { prefix: "" },
  clientModules: { "[project]/a.js": client(1, "/x.js", "/y.js"), "[project]/b.js <x>": client(2), ...extra },
  ssrModuleMapping: { "9": { "*": client(3, "server/x.js") }, "10": { "*": client(4) } },
  edgeSSRModuleMapping: {},
  entryCSSFiles: { "[project]/p": [{ path: "a.css", inlined: false }] },
  entryJSFiles: { "[project]/p": ["/x.js"], "[project]/q": [] },
});
const read = (code: string): ((page: string) => Manifest) => {
  new Function("globalThis", code)(globalThis);
  return (globalThis as unknown as { __ndRsc: (page: string) => Manifest }).__ndRsc;
};

describe("shared client reference manifests", () => {
  const pages = { "/[lang]/a/page": manifest(), "/[lang]/b/page": manifest({ "[project]/c.js": client(7, "/x.js", "/y.js") }), "/[lang]/c/page": manifest({ "[project]/a.js": client(1, "/other.js") }) };
  it("every page comes back exactly, in the same order, though most entries are kept once", () => {
    const packed = packManifests(pages);
    expect(packed.entries.clientModules).toHaveLength(4);
    const get = read(readerCode(packed));
    for (const [page, m] of Object.entries(pages)) expect(JSON.stringify(get(page))).toBe(JSON.stringify(m));
    expect(() => get("/nowhere/page")).toThrow("No client reference manifest");
    expect(() => get("constructor")).toThrow("No client reference manifest");
  });
  it("what one page gets cannot be changed under another", () => {
    const get = read(readerCode(packManifests(pages)));
    const a = get("/[lang]/a/page") as { clientModules: Record<string, { id: number; chunks: string[] }> };
    expect(() => {
      "use strict";
      a.clientModules["[project]/a.js"].chunks.push("/bad.js");
    }).toThrow();
    expect(() => Object.assign(a.clientModules, { z: 1 })).toThrow();
    expect(JSON.stringify(get("/[lang]/b/page"))).toBe(JSON.stringify(pages["/[lang]/b/page"]));
  });
  it("reads only files in the shape it knows", () => {
    const file = `globalThis.__RSC_MANIFEST = globalThis.__RSC_MANIFEST || {};\nglobalThis.__RSC_MANIFEST["/a/page"] = ${JSON.stringify(manifest())};`;
    expect(readManifestFile(file)).toEqual({ page: "/a/page", manifest: manifest() });
    expect(readManifestFile(file.replace('"/x.js"', '"/x.js" + process.env.NEXT_DEPLOYMENT_ID'))).toBeNull();
    expect(readManifestFile(sharedManifestFile("/a/page"))).toBeNull();
    expect(() => packManifests({ "/a/page": { x: "text" } })).toThrow();
    expect(() => packManifests({ "/a/page": { x: { k: { $: 1 } } } })).toThrow();
  });
});
