/*
 * Compares everything on the site with what Disha knows and puts right what differs (docs/DISHA_DATA.md).
 * Runs after every release: npx tsx --conditions=react-server scripts/content/match.ts [kind]
 */
import { matchAll } from "@/lib/registry";

async function main() {
  const rows = await matchAll(process.argv[2]);
  console.table(rows);
  // A problem is shown on the admin page and tried again; it never stops a release.
  if (rows.some((r) => r.problem)) console.log("::warning::Some content could not be matched with Disha's index");
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
