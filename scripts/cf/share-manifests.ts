/*
 * Keeps every entry of the pages' client reference manifests once in the Worker (why and how: src/lib/build/rsc-manifests.ts).
 *
 *   share-manifests.ts pack     after `next build` (open-next.config.ts → buildCommand): packs the manifests, proves that
 *                               every page comes back exactly as it was, and only then lets OpenNext bundle short files.
 *                               Any doubt: a warning, and the build goes on with Next.js's own files.
 *   share-manifests.ts attach   after the OpenNext build: puts the table and its reader into the server bundle and checks
 *                               the bundle's own text against the original files once more. A mismatch here stops the build.
 *
 * Only the copies in .next/standalone (what OpenNext reads) change; .next/server keeps the originals, so `next start` is as before.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import vm from "node:vm";

import { packManifests, readerCode, readManifestFile, sharedManifestFile, type Manifest } from "../../src/lib/build/rsc-manifests";

const SERVER = ".next/server/app";
const COPY = ".next/standalone/.next/server/app";
const CODE = ".next/cf/rsc-manifests.js";
const HANDLER = ".open-next/server-functions/default/handler.mjs";
const NAME = "page_client-reference-manifest.js";
const mb = (n: number) => (n / 1e6).toFixed(2);

const files = (dir: string): string[] => readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((f) => f.replaceAll("\\", "/").split("/").pop() === NAME);

/** Every page's manifest as Next.js wrote it. Throws when one isn't in the shape we know. */
function originals(): { manifests: Record<string, Manifest>; bytes: number } {
  const manifests: Record<string, Manifest> = {};
  let bytes = 0;
  for (const f of files(SERVER)) {
    const source = readFileSync(join(SERVER, f), "utf8");
    const got = readManifestFile(source);
    if (!got) throw new Error(`unknown shape: ${f}`);
    if (got.page in manifests) throw new Error(`two manifests for ${got.page}`);
    manifests[got.page] = got.manifest;
    bytes += Buffer.byteLength(source);
  }
  return { manifests, bytes };
}

/** Runs the reader's text by itself and compares every page with its original. */
function prove(code: string, manifests: Record<string, Manifest>): void {
  const context: { __ndRsc?: (page: string) => Manifest } = {};
  vm.runInNewContext(code, context);
  for (const [page, manifest] of Object.entries(manifests))
    if (JSON.stringify(context.__ndRsc!(page)) !== JSON.stringify(manifest)) throw new Error(`${page} does not come back the same`);
}

function pack(): void {
  rmSync(CODE, { force: true });
  const { manifests, bytes } = originals();
  const pages = Object.keys(manifests);
  if (!pages.length) throw new Error("no manifests found");
  const code = readerCode(packManifests(manifests));
  prove(code, manifests);
  // The files OpenNext will read must be the very ones proved.
  const copies = files(COPY).map((f) => {
    const source = readFileSync(join(COPY, f), "utf8");
    const got = readManifestFile(source);
    if (!got || JSON.stringify(got.manifest) !== JSON.stringify(manifests[got.page])) throw new Error(`the standalone copy differs: ${f}`);
    return { file: join(COPY, f), page: got.page };
  });
  mkdirSync(dirname(CODE), { recursive: true });
  writeFileSync(CODE, code);
  for (const c of copies) writeFileSync(c.file, sharedManifestFile(c.page));
  console.log(`[share-manifests] ${pages.length} pages, ${mb(bytes)} MB → ${mb(Buffer.byteLength(code))} MB, all the same as the originals`);
}

function attach(): void {
  const src = readFileSync(HANDLER, "utf8");
  const asked = [...src.matchAll(/\b__ndRsc\(("(?:[^"\\]|\\.)*")\)/g)].map((m) => JSON.parse(m[1]) as string);
  if (!existsSync(CODE)) {
    if (asked.length) throw new Error("[share-manifests] the bundle asks for shared manifests, but there are none");
    console.log("::warning::[share-manifests] not used in this build: the Worker carries Next.js's own manifests");
    return;
  }
  if (src.includes("/* rsc-manifests:start")) return console.log("[share-manifests] already attached");
  const { manifests } = originals();
  const pages = new Set(Object.keys(manifests));
  const missing = asked.filter((p) => !pages.has(p));
  if (missing.length || !asked.length) throw new Error(`[share-manifests] ${asked.length} pages ask, unknown: ${missing.join(", ")}`);
  const out = readFileSync(CODE, "utf8") + src;
  writeFileSync(HANDLER, out);
  const now = readFileSync(HANDLER, "utf8");
  prove(now.slice(0, now.indexOf("/* rsc-manifests:end */")), manifests);
  console.log(`[share-manifests] ${new Set(asked).size} pages read the shared table; ${pages.size} checked in the finished bundle`);
}

if (process.argv[2] === "attach") attach();
else {
  try {
    pack();
  } catch (err) {
    // pack() writes nothing until everything is proved.
    console.log(`::warning::[share-manifests] left alone, the Worker will be bigger: ${err instanceof Error ? err.message : err}`);
  }
}
