import { Markdown } from "@/components/content/markdown";
import { mathMd } from "@/lib/ict/tex";

export { M } from "./maths-text";

/** Course Markdown with its formulas typeset. */
export function IctMarkdown({ children, className }: { children: string; className?: string }) {
  return (
    <Markdown math className={className}>
      {mathMd(children)}
    </Markdown>
  );
}
