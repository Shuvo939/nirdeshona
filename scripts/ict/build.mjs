/*
 * HSC ICT runtimes, built into public/vendor (git-ignored) before every build:
 *   - vendor/ict/cc-worker.js  cc.wasm   a real C compiler, xcc (scripts/ict/xcc), which runs every C program
 *   - vendor/ict/c-worker.js   JSCPP (patched scanf, scripts/ict/jscpp-scanf.js) + our source transform, for stepping line by line
 *   - vendor/ict/py-worker.js  vendor/pyodide/*   Pyodide served from our own origin
 *   - vendor/ict/sql-worker.js vendor/sqljs/*     SQLite in WebAssembly
 * Student code runs only in these workers, in the student's browser.
 *   - vendor/ocr/*           Tesseract, for text from photos anywhere on the site
 *   - vendor/pdfjs/*         what pdf.js needs to draw scanned pages
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.join(root, "public/vendor");
const ict = path.join(out, "ict");
mkdirSync(ict, { recursive: true });

// 0. C: the compiler as it is, and the worker that holds its headers and libraries.
await build({
  entryPoints: [path.join(root, "scripts/ict/cc-worker.ts")],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "es2020",
  minify: true,
  legalComments: "none",
  loader: { ".c": "text" },
  outfile: path.join(ict, "cc-worker.js"),
});
copyFileSync(path.join(root, "scripts/ict/xcc/cc.wasm"), path.join(ict, "cc.wasm"));
copyFileSync(path.join(root, "scripts/ict/xcc/LICENSE"), path.join(ict, "cc.LICENSE.txt"));
if (process.argv.includes("--cc")) process.exit(0);

// 1. C, step by step: bundle JSCPP for the browser, swapping in a scanf that behaves like C's.
const scanfPatch = readFileSync(path.join(root, "scripts/ict/jscpp-scanf.js"), "utf8");
const arrayInitPatch = readFileSync(path.join(root, "scripts/ict/jscpp-array-init.js"), "utf8");
const stringPatch = readFileSync(path.join(root, "scripts/ict/jscpp-string-extra.js"), "utf8");
/** Loads one library file with every replacement made; a replacement that finds nothing stops the build. */
function patchFile(b, filter, change) {
  b.onLoad({ filter }, (args) => {
    let s = readFileSync(args.path, "utf8").replace(/\r\n/g, "\n");
    if (typeof change === "function") s = change(s);
    else for (const [from, to] of change) {
      if (!s.includes(from)) throw new Error(`JSCPP patch not found in ${path.basename(args.path)}: ${from.slice(0, 60)} — check the JSCPP version`);
      s = s.replaceAll(from, () => to);
    }
    return { contents: s, loader: "js" };
  });
}
await build({
  entryPoints: [path.join(root, "scripts/ict/c-worker.ts")],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "es2020",
  minify: true,
  legalComments: "none",
  outfile: path.join(ict, "c-worker.js"),
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [
    {
      name: "jscpp-scanf",
      setup(b) {
        // printf's %O (util.inspect) and stream output aren't used by C programs.
        b.onResolve({ filter: /^(util|stream)$/ }, (args) => ({ path: args.path, namespace: "stub" }));
        b.onLoad({ filter: /.*/, namespace: "stub" }, (args) => ({ contents: args.path === "util" ? "module.exports={inspect:(x)=>String(x)}" : "module.exports={Stream:function(){}}", loader: "js" }));
        b.onLoad({ filter: /JSCPP[\\/]lib[\\/]includes[\\/]cstdio\.js$/ }, (args) => {
          let s = readFileSync(args.path, "utf8");
          const start = s.indexOf("        const _scanf = function (rt, _this, pchar, ...args) {");
          const end = s.indexOf('rt.regFunc(_scanf, "global", "scanf"');
          if (start < 0 || end < 0) throw new Error("JSCPP scanf not found — check the JSCPP version");
          s = s.slice(0, start) + scanfPatch + "        " + s.slice(end);
          const puts = 'rt.makeCharArrayFromString("%s")';
          if (!s.includes(puts)) throw new Error("JSCPP puts not found — check the JSCPP version");
          s = s.replace(puts, () => 'rt.makeCharArrayFromString("%s\\n")'); // puts ends the line
          return { contents: s, loader: "js" };
        });
        // Whole-number division drops the fraction (-7 / 2 is -3), as in C.
        patchFile(b, /JSCPP[\\/]lib[\\/]defaults\.js$/, [["ret = Math.floor(ret);", "ret = Math.trunc(ret);"]]);
        // main() may end without return (void main() in textbooks); it gives 0.
        patchFile(b, /JSCPP[\\/]lib[\\/]rt\.js$/, [
          ['if (ret instanceof Array && (ret[0] === "return")) {', 'if (name === "main" && !(ret instanceof Array && ret[0] === "return" && ret[1])) {\n                        ret = rt.val(rt.intTypeLiteral, 0);\n                    }\n                    else if (ret instanceof Array && (ret[0] === "return")) {'],
        ]);
        patchFile(b, /JSCPP[\\/]lib[\\/]interpreter\.js$/, (s) => {
          const start = s.indexOf("    *arrayInit(dimensions, init, type, param) {");
          const end = s.indexOf("    arrayType(dimensions, type) {");
          if (start < 0 || end < start) throw new Error("JSCPP arrayInit not found — check the JSCPP version");
          return s.slice(0, start) + arrayInitPatch + s.slice(end);
        });
        // strcmp stops at the end of the text (equal texts give 0), and the textbook string functions exist.
        patchFile(b, /JSCPP[\\/]lib[\\/]includes[\\/]cstring\.js$/, [
          ["(srcarr[i].v === destarr[i].v)", "(srcarr[i].v === destarr[j].v) && (srcarr[i].v !== 0)"],
          ["n--;\n                }\n                return rt.val(rt.intTypeLiteral, destarr[i].v - srcarr[i].v);", "n--;\n                }\n                return rt.val(rt.intTypeLiteral, n === 0 ? 0 : destarr[j].v - srcarr[i].v);"],
          ["destarr[i].v - srcarr[i].v", "destarr[j].v - srcarr[i].v"],
          ["        rt.regFunc(_strcpy,", stringPatch + "        rt.regFunc(_strcpy,"],
        ]);
      },
    },
  ],
  logLevel: "warning",
});

// 2. Python and SQL workers (plain scripts) and their runtimes.
for (const f of ["py-worker.js", "sql-worker.js"]) copyFileSync(path.join(root, "scripts/ict", f), path.join(ict, f));

const pyDir = path.join(root, "node_modules/pyodide");
const py = path.join(out, "pyodide");
mkdirSync(py, { recursive: true });
for (const f of ["pyodide.js", "pyodide.asm.js", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) copy(path.join(pyDir, f), path.join(py, f));

const sqlDir = path.join(root, "node_modules/sql.js/dist");
const sq = path.join(out, "sqljs");
mkdirSync(sq, { recursive: true });
for (const f of ["sql-wasm.js", "sql-wasm.wasm"]) copy(path.join(sqlDir, f), path.join(sq, f));

// 3. Reading print from photos (lib/browser/ocr.ts): Tesseract's worker, its cores and the Bangla and English models.
const ocr = path.join(out, "ocr");
mkdirSync(ocr, { recursive: true });
copy(path.join(root, "node_modules/tesseract.js/dist/worker.min.js"), path.join(ocr, "worker.min.js"));
for (const f of ["tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"]) copy(path.join(root, "node_modules/tesseract.js-core", f), path.join(ocr, f));
for (const l of ["ben", "eng"]) copy(path.join(root, `node_modules/@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`), path.join(ocr, `${l}.traineddata.gz`));

// 4. PDF pages (lib/browser/pdf-text.ts): the picture decoders of scanned books and the standard fonts.
for (const dir of ["wasm", "standard_fonts"]) {
  const from = path.join(root, "node_modules/pdfjs-dist", dir);
  const to = path.join(out, "pdfjs", dir);
  mkdirSync(to, { recursive: true });
  for (const f of readdirSync(from)) if (!f.startsWith("quickjs")) copy(path.join(from, f), path.join(to, f));
}

writeFileSync(path.join(out, "README.txt"), "Generated by scripts/ict/build.mjs — do not edit or commit.\n");
console.log(`ict: workers and runtimes → public/vendor (${Math.round(statSync(path.join(ict, "c-worker.js")).size / 1024)} KB C worker)`);

function copy(from, to) {
  if (existsSync(to) && statSync(to).size === statSync(from).size) return;
  copyFileSync(from, to);
}
