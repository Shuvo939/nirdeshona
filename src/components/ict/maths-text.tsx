import { MathText } from "@/components/content/math";
import { mathMd } from "@/lib/ict/tex";

/** Course text on one line or in a cell: its formulas are typeset (lib/ict/tex.ts). Use it for every plain string of a lesson. */
export function M({ children }: { children: string }) {
  return <MathText text={mathMd(children)} />;
}
