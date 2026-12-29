/*
 * Has CI's "check" job (type check, lint, unit tests) passed for exactly this code? It leaves an artifact named after the
 * git tree it checked; a merge whose tree is the same needs no second look. Anything else (another merge came in between,
 * a push by hand, an old artifact gone) → not checked, and the deploy checks for itself.
 *
 *   node scripts/ci/checked.mjs mark    in CI: writes the name for upload-artifact to $GITHUB_OUTPUT
 *   node scripts/ci/checked.mjs ask     in the deploy: CODE_CHECKED=1 to $GITHUB_ENV when it has passed
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, writeFileSync } from "node:fs";

const tree = execFileSync("git", ["rev-parse", "HEAD^{tree}"], { encoding: "utf8" }).trim();
const name = `checked-${tree}`;

if (process.argv[2] === "mark") {
  writeFileSync("checked.txt", `${tree}\n`);
  appendFileSync(process.env.GITHUB_OUTPUT, `name=${name}\n`);
} else {
  let ok = false;
  try {
    const res = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/actions/artifacts?name=${name}`, { headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: "application/vnd.github+json" } });
    const { artifacts = [] } = await res.json();
    // Only from a run of this repository itself, never from a fork's.
    ok = artifacts.some((a) => a.name === name && !a.expired && a.workflow_run?.head_repository_id === a.workflow_run?.repository_id);
  } catch (err) {
    console.log(`could not ask: ${err instanceof Error ? err.message : err}`);
  }
  console.log(ok ? `CI has checked this very code (${tree.slice(0, 10)}): no second type check or unit tests` : `not checked by CI as it stands (${tree.slice(0, 10)}): checking here`);
  if (ok) appendFileSync(process.env.GITHUB_ENV, "CODE_CHECKED=1\n");
}
