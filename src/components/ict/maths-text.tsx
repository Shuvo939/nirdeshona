import { MathText } from "@/components/content/math";
import { mathMd } from "@/lib/ict/tex";

/**
 * Course text on one line or in a cell: its formulas are typeset (lib/ict/tex.ts) and **key words** are bold.
 * Use it for every plain string of a lesson.
 */
export function M({ children }: { children: string }) {
  const parts = mathMd(children).split(/\*\*(?=\S)(.+?)(?<=\S)\*\*/);
  if (parts.length === 1) return <MathText text={parts[0]} />;
  return (
    <>
      {parts.map((t, i) => (i % 2 ? <strong key={i} className="font-bold"><MathText text={t} /></strong> : t && <MathText key={i} text={t} />))}
    </>
  );
}
