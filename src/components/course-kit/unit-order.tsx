"use client";

import { AppList, AppRow, GroupTitle } from "@/components/course-kit/app-list";
import { ChapterCount, ChapterRing } from "@/components/course-kit/home-client";
import { inOrder, partOfUnit, unitNo } from "@/lib/course-kit/numbers";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { useKit } from "./kit-context";
import { useCoursePrefs } from "./prefs";

/*
 * Units in the learner's order. A course may have parts ("the book", "the exam's questions"), each counting its units from 1, and a
 * book whose order differs by exam year (Kit.parts, Kit.batches). Pages are the same for everyone, so this is decided in the browser.
 */
export function useUnits() {
  const kit = useKit();
  const { settings } = useCoursePrefs();
  const batch = settings.batch;
  return {
    kit,
    no: (n: number) => unitNo(kit, n, batch),
    /** "ইউনিট ৩"; null in a course without parts, which has its own word for it. */
    name: (n: number, locale: Locale) => {
      const p = partOfUnit(kit, n);
      return p ? `${p[locale].unit} ${formatNumber(unitNo(kit, n, batch), locale)}` : null;
    },
    groups: <T extends { n: number }>(units: readonly T[]) => inOrder(kit, units, batch),
  };
}

/** What a unit is called with its number, "ইউনিট ৩" or "অধ্যায় ৩". */
export function UnitName({ n, word, locale }: { n: number; word: string; locale: Locale }) {
  const u = useUnits();
  return <>{u.name(n, locale) ?? `${word} ${formatNumber(u.no(n), locale)}`}</>;
}

const PICK = { bn: { ask: "তোমার পরীক্ষা কোন সালে?", why: "বইয়ের ইউনিটের ক্রম সেই সালের বইয়ের মতো দেখাবে।", hsc: "HSC" }, en: { ask: "Which year is your exam?", why: "The units then follow that year's book.", hsc: "HSC" } };
/** The exam year, when the book's order depends on it. */
export function BatchPick({ locale, bare }: { locale: Locale; /** The buttons alone. */ bare?: boolean }) {
  const kit = useKit();
  const { settings, set } = useCoursePrefs();
  if (!kit.batches) return null;
  const now = settings.batch ?? kit.batches[0].id;
  const T = PICK[locale];
  const buttons = (
    <div role="radiogroup" aria-label={T.ask} className="flex shrink-0 gap-1 rounded-xl bg-muted p-1">
      {kit.batches.map((b) => (
        <button key={b.id} type="button" role="radio" aria-checked={now === b.id} onClick={() => set({ batch: b.id })} className={cn("h-9 rounded-lg px-3.5 text-sm font-semibold transition", now === b.id ? "bg-card shadow-soft dark:bg-white/15" : "text-muted-foreground")}>
          {T.hsc} {formatNumber(Number(b.id), locale)}
        </button>
      ))}
    </div>
  );
  if (bare) return buttons;
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border px-4 py-3">
      <p className="min-w-0 text-sm"><b className="block text-[15px]">{T.ask}</b> <span className="text-muted-foreground">{T.why}</span></p>
      {buttons}
    </div>
  );
}

export type UnitRow = { n: number; title: string; href: string | null; keys: string[]; /** "৫টি পাঠ, ৬০ মিনিট", or that it is still to come. */ sub: string };

/** The units of the course home and of a part's page. */
export function UnitList({ rows, part, title, note, done, locale }: { rows: UnitRow[]; /** Only this part. */ part?: string; title: string; note?: string; done: string; locale: Locale }) {
  const u = useUnits();
  return (
    <>
      {u.groups(rows)
        .filter((g) => !part || g.part?.id === part)
        .map((g) => (
          <section key={g.part?.id ?? "all"}>
            {!part && <GroupTitle note={g.part ? undefined : note}>{g.part ? g.part[locale].title : title}</GroupTitle>}
            {!part && g.part && <p className="-mt-1 mb-3 text-sm text-muted-foreground">{g.part[locale].text}</p>}
            {g.part?.page && <BatchPick locale={locale} />}
            <AppList cols>
              {g.units.map((c) => (
                <AppRow
                  key={c.n}
                  href={c.href ?? undefined}
                  lead={<ChapterRing n={u.no(c.n)} keys={c.keys} locale={locale} />}
                  title={c.title}
                  sub={c.href ? <ChapterCount keys={c.keys} locale={locale} plain={c.sub} label={done} /> : c.sub}
                />
              ))}
            </AppList>
          </section>
        ))}
    </>
  );
}
