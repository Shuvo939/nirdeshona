import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { expect, it } from "vitest";

/** Files that read an attempt's total and don't compare people by it, with the reason. */
const FREE: Record<string, string> = {
  "src/app/[lang]/(admin)/admin/exams/[id]/page.tsx": "one attempt in a list",
  "src/app/[lang]/(dash)/dashboard/page.tsx": "the person's own results, shown to them",
  "src/app/[lang]/(dash)/dashboard/results/page.tsx": "their own results",
  "src/components/pdf/result-pdf.tsx": "their own result",
  "src/components/exam/exam-result.tsx": "their own result; it says so when their AI marked it",
  "src/lib/account/security.ts": "the person's data export",
  "src/lib/admin/users.ts": "one person's page in the admin",
  "src/lib/db/schema/exam.ts": "the columns",
  "src/lib/exam/competition.ts": "live exams only, always marked by us",
  "src/lib/exam/service.ts": "writes the total",
  "src/lib/exam/view.ts": "their own results",
  "src/lib/help/agent.ts": "their own results, told to them",
  "src/lib/help/self.ts": "their own last result, told to them",
  "src/lib/institutions/report.ts": "gets its rows from institutions/index.ts",
  "src/lib/study/hub.ts": "their own last result",
  "src/lib/trash/member.ts": "their own trash",
};

it("marks by a student's own AI stay out of every rank, pass mark and report", () => {
  const files = execSync("git grep -lE \"totalScore|total_score\" -- src", { encoding: "utf8" })
    .split("\n")
    .filter((f) => f && !/\.test\.tsx?$/.test(f));
  expect(files.length).toBeGreaterThan(15);
  const open = files.filter((f) => !FREE[f] && !/own_ai|ownAi|counted/.test(readFileSync(f, "utf8")));
  expect(open).toEqual([]);
  // A file that no longer reads totals doesn't keep its excuse.
  expect(Object.keys(FREE).filter((f) => !files.includes(f))).toEqual([]);
});
