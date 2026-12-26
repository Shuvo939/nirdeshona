import { MathText } from "@/components/content/math";
import { mathMd } from "@/lib/ict/tex";

/**
 * Course text on one line or in a cell: its formulas are typeset (lib/ict/tex.ts) **key words** are bold and `code` is set as code.
 * Use it for every plain string of a lesson.
 */
export function M({ children }: { children: string }) {
  const code = children.split(/`([^`]+)`/);
  if (code.length > 1)
    return (
      <>
        {code.map((t, i) => (i % 2 ? <code key={i} className="rounded-md bg-current/10 px-1.5 py-0.5 font-mono text-[0.88em] font-semibold [box-decoration-break:clone]">{t}</code> : t && <Words key={i}>{t}</Words>))}
      </>
    );
  return <Words>{children}</Words>;
}
function Words({ children }: { children: string }) {
  const parts = mathMd(children).split(/\*\*(?=\S)(.+?)(?<=\S)\*\*/);
  if (parts.length === 1) return <MathText text={parts[0]} />;
  return (
    <>
      {parts.map((t, i) => (i % 2 ? <strong key={i} className="font-bold"><MathText text={t} /></strong> : t && <MathText key={i} text={t} />))}
    </>
  );
}
