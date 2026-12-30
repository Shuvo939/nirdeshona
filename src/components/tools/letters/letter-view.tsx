import { ArrowLeft, ArrowRight, ShieldCheck } from "@/components/icons";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { cvText } from "@/lib/i18n/cv-studio";
import { getDict } from "@/lib/i18n/dict";
import { letterText } from "@/lib/i18n/letter-studio";
import { studioText } from "@/lib/i18n/studios";
import { letterPath, LETTERS, type LetterInfo } from "@/lib/tools/letters";
import type { Ready } from "@/lib/tools/letters/build";
import { taskPath } from "@/lib/tools/studios";
import { href } from "@/lib/utils";

import { STUDIO_LOOK } from "../studio-look";
import { ToolActions } from "../tool-actions";
import { LetterStudio } from "./letter-studio";

/** The page of one ready letter. */
export function LetterView({ letter, ready, locale }: { letter: LetterInfo; ready: Ready; locale: Locale }) {
  const T = letterText(locale);
  const S = studioText(locale);
  const own = LETTERS.filter((l) => l.group === letter.group && l.key !== letter.key && l.key !== "blank");
  // The ones after it in the list, round to the start: every letter is linked from others.
  const at = LETTERS.filter((l) => l.group === letter.group && l.key !== "blank").findIndex((l) => l.key === letter.key);
  const more = [...own.slice(Math.max(0, at)), ...own.slice(0, Math.max(0, at))].slice(0, 6);
  return (
    <>
      <header className="mb-3 flex items-center gap-2 sm:mb-4 sm:gap-3">
        <Link href={href(locale, taskPath("letters/write"))} aria-label={T.back} title={T.back} className={`${STUDIO_LOOK.letters.tint} grid size-11 shrink-0 place-items-center rounded-2xl`}>
          <ArrowLeft className="size-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold leading-snug sm:text-xl">{letter[locale]}</h1>
          <p className="text-sm text-muted-foreground max-sm:hidden">{T.groups[letter.group]}</p>
        </div>
        <ToolActions id="letters/write" title={letter[locale]} labels={S.ui} offline={getDict(locale).ui.offline} locale={locale} />
      </header>
      <LetterStudio key={letter.key} id={letter.key} name={letter[locale]} ready={ready} frame={letter.frame} locale={locale} T={T} C={cvText(locale)} />
      <p className="mt-6 flex items-start gap-2 text-sm text-muted-foreground lg:hidden">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> {S.ui.privacy}
      </p>
      {more.length > 0 && (
        <section aria-label={T.more} className="mt-6 lg:mt-8">
          <h2 className="mb-2.5 text-lg font-bold">{T.more}</h2>
          <ul className="grid gap-2 sm:grid-cols-2 sm:gap-3 xl:grid-cols-3">
            {more.map((l) => (
              <li key={l.key}>
                <Link href={href(locale, letterPath(l.key))} className="flex h-full min-h-14 items-center gap-3 rounded-2xl border border-border bg-card p-3 text-sm font-semibold leading-snug shadow-soft transition hover:shadow-hover">
                  <span className="min-w-0 flex-1">{l[locale]}</span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
