import { UserRoundPen } from "@/components/icons";
import Link from "@/components/ui/link";
import { getDict } from "@/lib/i18n/dict";
import { pick, type Locale } from "@/lib/i18n/config";
import { cn, href } from "@/lib/utils";

type Mine = { group: string | null; nameBn: string; nameEn: string };

/** "For you" and whose class it is, with a way to change it. Every page that sorts by the member's class uses this head. */
export function ForYouHead({ locale, mine, back, title, className }: { locale: Locale; mine: Mine; /** The page to come back to. */ back: string; title?: string; className?: string }) {
  const t = getDict(locale);
  const groups = t.onboarding.groups as Record<string, string>;
  const cls = [pick(mine, "name", locale), mine.group ? groups[mine.group] : null].filter(Boolean).join(" · ");
  return (
    <div className={cn("flex items-end justify-between gap-3", className)}>
      <div className="min-w-0">
        <h2 className="text-lg font-bold sm:text-xl">{title ?? t.forYou.title}</h2>
        <p className="truncate text-sm text-muted-foreground">{cls}</p>
      </div>
      <Link href={editClass(locale, back)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-muted px-3.5 text-sm font-semibold transition hover:bg-foreground/10">
        <UserRoundPen className="size-4" /> {t.forYou.change}
      </Link>
    </div>
  );
}

/** Members who never said their class (or which subjects they take): one line that asks. */
export function AskClass({ locale, back, subjects, className }: { locale: Locale; back: string; /** The class is known; only the subjects are missing. */ subjects?: boolean; className?: string }) {
  const t = getDict(locale).forYou;
  return (
    <Link href={editClass(locale, back, subjects)} className={cn("flex items-center gap-3.5 rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover sm:p-5", className)}>
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-muted">
        <UserRoundPen className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{subjects ? t.askSubjects : t.ask}</span>
        <span className="block text-sm leading-snug text-muted-foreground">{subjects ? t.askSubjectsText : t.askText}</span>
      </span>
    </Link>
  );
}

/** The setup opened on just the class, group and subjects. */
const editClass = (locale: Locale, back: string, subjects?: boolean) => `/${locale}/welcome?edit&only=${subjects ? "subjects" : "class"}&next=${encodeURIComponent(href(locale, back))}`;
