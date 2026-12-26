/*
 * What each row of a lesson's table means, in plain words: the line under a row, so a learner needs no one to explain
 * the table. Written in content/ict/plain/ch<N>.txt, turned into src/lib/ict/content/plain/ch<N>.ts.
 * Run after editing the text: node scripts/ict/plain.mjs   (plain.test.ts fails when they differ or a count is wrong)
 *
 *   @lesson-slug
 *   !2          the lesson's 2nd table or cards block (both are counted, from the top of the finished lesson)
 *   =2          its 2nd compare block: two lines, one under each side
 *   >1          its 1st flow block: one line for each step
 *   - text      one line for each row (or card), in order; "-" alone leaves that row as it is
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

export function parse(text, name) {
  const out = {};
  let lesson;
  let list;
  text.split(/\r?\n/).forEach((l, i) => {
    if (l.startsWith("@")) (lesson = out[l.slice(1).trim()] ??= {}), (list = undefined);
    else if (/^!\d+$/.test(l) && lesson) list = lesson[l.slice(1)] = [];
    else if (/^[=>]\d+$/.test(l) && lesson) list = lesson[l] = [];
    else if (/^-( |$)/.test(l) && list) list.push(l.slice(2).trim());
    else if (l.trim()) throw new Error(`${name}:${i + 1}: ${l}`);
  });
  return out;
}

export const render = (n, data) => `/* Made by scripts/ict/plain.mjs from content/ict/plain/ch${n}.txt: edit the text, not this file. */\nimport type { Plain } from "./types";\n\nexport const plain${n}: Plain = ${JSON.stringify(data, null, 1)};\n`;

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/ict/plain.mjs"))
  for (const f of readdirSync("content/ict/plain").filter((x) => /^ch\d\.txt$/.test(x))) {
    const n = f[2];
    writeFileSync(`src/lib/ict/content/plain/ch${n}.ts`, render(n, parse(readFileSync(`content/ict/plain/${f}`, "utf8"), f)));
  }
