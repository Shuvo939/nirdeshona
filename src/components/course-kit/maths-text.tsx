import { MathText } from "@/components/content/math";
import { mathMd } from "@/lib/ict/tex";

/** One star on each side, letters inside, no letter or star touching it from outside. */
const SLANT = /(?<![\p{L}\p{M}\p{N}*_)\]])\*(?=[\p{L}\p{N}'"…])([^*\n]*[^*\s])\*(?![\p{L}\p{N}*_])/u;

/**
 * Course text on one line or in a cell: its formulas are typeset (lib/ict/tex.ts) **key words** are bold, *examples* are in italics and `code` is set as code.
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
  if (parts.length === 1) return <Slanted>{parts[0]}</Slanted>;
  return (
    <>
      {parts.map((t, i) => (i % 2 ? <strong key={i} className="font-bold"><Slanted>{t}</Slanted></strong> : t && <Slanted key={i}>{t}</Slanted>))}
    </>
  );
}
/** A star opens only before a letter and after a space or a mark, so "2 * 3", "int *p" and "SELECT *" stay as they are. */
function Slanted({ children }: { children: string }) {
  const parts = children.split(SLANT);
  if (parts.length === 1) return <MathText text={children} />;
  return <>{parts.map((t, i) => (i % 2 ? <em key={i}><MathText text={t} /></em> : t && <MathText key={i} text={t} />))}</>;
}
