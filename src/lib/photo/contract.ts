import { list, shape, STRING, textProblems, type Contract } from "@/lib/ai/contract";

import type { Page } from "./rules";

export const SCAN_CONTRACT: Contract<Page, null> = {
  id: "scan.v1",
  budget: "scan",
  temperature: 0,
  maxOutputTokens: () => 4000,
  schema: shape({ text: STRING, unclear: list(STRING) }),
  // Any language may be on the page; only a garbled or looping copy is wrong.
  check: (value) => (value ? textProblems(value.text, []) : []),
};
