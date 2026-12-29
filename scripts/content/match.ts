/*
 * After every release: brings Disha's index in step with what the release changed (docs/DISHA_DATA.md).
 *   npx tsx --conditions=react-server scripts/content/match.ts          what changed: rows the content seed wrote (the database noted them), and
 *                                                                       content that lives in the code, when its files changed (./ledger.ts)
 *   npx tsx --conditions=react-server scripts/content/match.ts all|<kind>   everything, or one kind, compared with its source
 * The nightly run compares everything anyway.
 */
import { db } from "@/lib/db";
import { matchAll, syncChanges } from "@/lib/registry";
import { CODE_CONNECTORS } from "@/lib/registry/code";

import { filesOf, runParts } from "./ledger";

type Rows = Awaited<ReturnType<typeof matchAll>>;

async function show(rows: Rows): Promise<boolean> {
  console.table(rows);
  // A problem is shown on the admin page and tried again; it never stops a release.
  const problem = rows.some((r) => r.problem);
  if (problem) console.log("::warning::Some content could not be matched with Disha's index");
  return !problem;
}

async function main() {
  const want = process.argv[2];
  if (want) return void (await show(await matchAll(want === "all" ? undefined : want)));
  console.log(`✓ changes the database noted: ${await syncChanges()} rows brought in step`);
  const code = "src/lib/registry/code.ts";
  // How things are read and marked (every kind), without the content in the code itself, which has its own part.
  const own = new Set(filesOf([code]));
  const rules = filesOf(["src/lib/registry/index.ts"]).filter((f) => !own.has(f));
  await runParts(db, [
    { name: "disha: rules", from: [], alone: rules, run: async () => show(await matchAll()) },
    {
      name: "disha: code",
      from: [code, "public/_docs"],
      run: async () => {
        const rows: Rows = [];
        for (const c of CODE_CONNECTORS) rows.push(...(await matchAll(c.kind)));
        return show(rows);
      },
    },
  ]);
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
