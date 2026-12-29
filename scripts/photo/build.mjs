/* The Photo Studio's worker, its two models and the HEIC decoder → public/vendor/photo (git-ignored), before every build. */
import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const out = path.join(root, "public/vendor/photo");
// For a checkout whose packages lie elsewhere.
const mods = process.env.PHOTO_MODULES ?? path.join(root, "node_modules");
mkdirSync(out, { recursive: true });

const ort = path.join(mods, "onnxruntime-web/dist");
const heif = path.join(mods, "libheif-js");
await build({
  entryPoints: [path.join(here, "worker.ts")],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2020",
  minify: true,
  legalComments: "none",
  outfile: path.join(out, "worker.js"),
  alias: { "onnxruntime-web/wasm": path.join(ort, "ort.wasm.bundle.min.mjs") },
  logLevel: "warning",
});
copy(path.join(ort, "ort-wasm-simd-threaded.wasm"), "ort.wasm");
for (const f of ["modnet.onnx", "face.onnx"]) copy(path.join(here, "models", f), f);
copy(path.join(heif, "libheif-wasm/libheif-bundle.mjs"), "libheif.mjs");
copy(path.join(heif, "libheif-wasm/LICENSE"), "libheif-LICENSE.txt");
console.log(`photo: worker and models → public/vendor/photo (${Math.round(statSync(path.join(out, "worker.js")).size / 1024)} KB worker)`);

function copy(from, name) {
  const to = path.join(out, name);
  if (existsSync(to) && statSync(to).size === statSync(from).size) return;
  copyFileSync(from, to);
}
