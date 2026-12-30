/*
 * What does this deploy have to do? (docs/SCALE_BUILD.md, PR 7)
 *
 *   npx tsx scripts/courses/what.ts        MODE=texts to $GITHUB_ENV when everything that changed since the code that is live is lesson
 *                                          text: then no build is made and the Worker isn't touched. MODE=code in every other case,
 *                                          so a new kind of block or a new lab always goes live with its code first.
 *   npx tsx scripts/courses/what.ts done   after the Worker went up: remembers which commit's code is live
 *
 * It compares with the code that is live, not with the last commit: when a code deploy failed, the next text change brings the code along.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";

import { get, noBucket, put } from "./bucket";
import { onlyTexts } from "./texts-only";

const git = (...a: string[]) => execFileSync("git", a, { encoding: "utf8" }).trim();
const NAME = "deployed.json";

async function main() {
    const head = git("rev-parse", "HEAD");
  if (process.argv[2] === "done") {
    await put(NAME, JSON.stringify({ code: head, at: new Date().toISOString() }));
    return console.log(`✓ the code that is live: ${head.slice(0, 10)}`);
  }
  let mode = "code";
  let why = "started by hand";
  if (process.env.GITHUB_EVENT_NAME === "push") {
    try {
      const closed = noBucket();
      if (closed) throw new Error(closed);
      const live = (JSON.parse((await get(NAME)) ?? "null") as { code?: string } | null)?.code;
      if (!live) throw new Error("not known which code is live");
      const files = git("diff", "--name-only", "--no-renames", live, head).split("\n").filter(Boolean);
      const code = files.filter((f) => !onlyTexts(f));
      if (files.length && !code.length) mode = "texts";
      why = code.length ? `${code.length} files of code changed since ${live.slice(0, 10)} (${code[0]})` : `${files.length} files of text since ${live.slice(0, 10)}`;
    } catch (e) {
      why = (e as Error).message.split("\n")[0];
    }
  }
  console.log(mode === "texts" ? `Lesson texts only, no build: ${why}` : `The whole site: ${why}`);
  if (process.env.GITHUB_ENV) appendFileSync(process.env.GITHUB_ENV, `MODE=${mode}\n`);
}
main().then(
  () => process.exit(0),
  (e: Error) => {
    console.log(`::error::${e.message}`);
    process.exit(1);
  },
);
