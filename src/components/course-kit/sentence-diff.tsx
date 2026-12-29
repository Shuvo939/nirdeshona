import { nearest, wordDiff } from "@/lib/course-kit/sentence";
import { cn } from "@/lib/utils";

/** What the learner wrote against the nearest right sentence: the words that differ stand out in both. */
export function SentenceDiff({ given, answers, yours, right }: { given: string; answers: string[]; yours: string; right: string }) {
  const d = wordDiff(given, nearest(given, answers));
  const line = (words: { w: string; ok: boolean }[], off: string) => words.map((x, i) => <span key={i}>{i > 0 && " "}<span className={cn(!x.ok && off)}>{x.w}</span></span>);
  return (
    <>
      {given.trim() && <p className="mt-1"><b>{yours}:</b> <span lang="en">{line(d.given, "rounded bg-danger-soft px-0.5 font-semibold text-danger line-through")}</span></p>}
      <p className="mt-1"><b>{right}:</b> <span lang="en">{line(d.right, given.trim() ? "rounded bg-success-soft px-0.5 font-semibold text-success" : "")}</span></p>
    </>
  );
}
