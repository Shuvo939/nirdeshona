import { CalendarHeart } from "@/components/icons";

import { formatDate, type Locale } from "@/lib/i18n/config";

/** The end of a member's timeline, like Facebook's "Joined": when they joined Nirdeshona. */
export function JoinedCard({ date, locale, title, line }: { date: Date | string; locale: Locale; title: string; line: string }) {
  return (
    <div className="flex flex-col items-center gap-2 bg-card px-6 py-8 text-center shadow-soft sm:rounded-2xl">
      <span className="grid size-14 place-items-center rounded-full bg-muted">
        <CalendarHeart className="size-7" aria-hidden />
      </span>
      <p className="text-[17px] font-bold">{title}</p>
      <p className="text-sm text-muted-foreground">{line.replace("{date}", formatDate(date, locale))}</p>
    </div>
  );
}
