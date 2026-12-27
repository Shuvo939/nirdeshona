import { Coins } from "@/components/icons";
import Link from "@/components/ui/link";
import { markCostOf } from "@/lib/exam/payer";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { creditText } from "@/lib/i18n/credits";
import { cn } from "@/lib/utils";

/** Before a practice exam with written answers starts: the most credits their marking can take. Nothing when we pay. */
export async function MarkCostNote({ examId, userId, locale, className }: { examId: string; userId: string | null; locale: Locale; className?: string }) {
  const c = await markCostOf(examId, userId).catch(() => null);
  if (!c) return null;
  const T = creditText(locale);
  const n = (v: number) => formatNumber(v, locale);
  return (
    <div className={cn("text-sm", className)} data-mark-cost={c.cost}>
      <p className="flex flex-wrap items-center gap-x-1.5 tabular-nums">
        <Coins className="size-4" />
        <span>
          {T.examCost.replace("{n}", n(c.cost))}
          {userId ? "," : ""}
        </span>
        {userId && (
          <Link href={`/${locale}/account?tab=usage`} className="font-semibold underline-offset-2 hover:underline">
            {T.left.replace("{n}", n(c.left))}
          </Link>
        )}
      </p>
      {userId && c.left < c.cost && <p className="mt-1 opacity-75">{T.examShort}</p>}
    </div>
  );
}
