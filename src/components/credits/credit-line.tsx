import { Coins } from "@/components/icons";
import Link from "@/components/ui/link";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { creditText } from "@/lib/i18n/credits";
import { cn } from "@/lib/utils";

import type { OwnTool } from "@/lib/ai/own-rules";

import { GetCredits } from "./get-credits";
import { OwnLine } from "./own-line";

/** What a tool page needs to know: what is left, when more come, and the price of its job. */
export type ToolCredits = { left: number; renewsAt: string | null; cost: number };

/**
 * Beside every AI button: what it costs and what is left. When there is too little it says so,
 * when new credits come, and where to get more. `left` is the live figure from the last answer.
 */
export function CreditLine({ cost, left, renewsAt, lang, className, tool }: { cost: number; left: number; renewsAt: string | null; lang: Locale; className?: string; /** With it: their own AI account may answer instead (lib/ai/own). */ tool?: OwnTool }) {
  const T = creditText(lang);
  const n = (v: number) => formatNumber(v, lang);
  if (left < cost)
    return (
      <div className={cn("rounded-2xl bg-muted px-4 py-3 text-sm", className)} data-credits="short">
        <p className="font-semibold">{T.short.replace("{n}", n(cost)).replace("{left}", n(left))}</p>
        {renewsAt && <p className="mt-0.5 text-muted-foreground">{T.renews.replace("{d}", formatDate(renewsAt, lang))}</p>}
        <p className="mt-2.5 flex flex-wrap gap-2">
          <GetCredits lang={lang} className="inline-flex h-9 items-center rounded-full bg-foreground px-4 text-sm font-semibold text-background">
            {T.get}
          </GetCredits>
          <GetCredits lang={lang} to="plans" className="inline-flex h-9 items-center rounded-full bg-background px-4 text-sm font-semibold">
            {T.seePro}
          </GetCredits>
        </p>
        {tool && (
          <div className="mt-2.5 empty:hidden">
            <OwnLine tool={tool} short lang={lang} />
          </div>
        )}
      </div>
    );
  const line = (
    <p className={cn("flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground tabular-nums", className)} data-credits="ok">
      <Coins className="size-3.5" />
      <span>{T.cost.replace("{n}", n(cost))},</span>
      <Link href={`/${lang}/account?tab=usage`} className="font-semibold text-foreground underline-offset-2 hover:underline">
        {T.left.replace("{n}", n(left))}
      </Link>
    </p>
  );
  if (!tool) return line;
  return (
    <div className="flex flex-col gap-1">
      {line}
      <OwnLine tool={tool} short={false} lang={lang} />
    </div>
  );
}
