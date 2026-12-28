"use client";

import type { DeskData } from "@/lib/study/desk";

import { PdfTool } from "./pdf-tool";
import { PdfRun } from "./run";

/** The tool with what it starts with: on its own page, and beside Disha (kit/tool-view.tsx). */
export function PdfDesk({ data }: { data: DeskData<"pdf"> }) {
  return data.run ? <PdfRun key={data.run.id} lang={data.props.lang} run={data.run} /> : <PdfTool {...data.props} />;
}
