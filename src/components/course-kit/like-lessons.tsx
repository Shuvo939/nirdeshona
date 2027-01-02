import { BookOpen, ChevronRight } from "@/components/icons";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { likeThis } from "@/lib/meaning";
import { href } from "@/lib/utils";

/** Lessons about the same, from any course (lib/meaning); nothing when there are none. `not`: what the page links to already. */
export async function LikeLessons({ id, lang, not }: { id: string; lang: Locale; not: string[] }) {
  const near = (await likeThis({ kind: "lesson", ref: id, locale: "bn" }, { lang, kinds: ["lesson"], limit: 6 })).filter((n) => !not.includes(href(lang, n.path))).slice(0, 3);
  if (!near.length) return null;
  return (
    <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5 print:hidden" data-like-lessons>
      <h2 className="text-sm font-bold">{getDict(lang).ui.moreLessons}</h2>
      <ul className="mt-2 flex flex-col">
        {near.map((n) => (
          <li key={n.ref}>
            <Link href={href(lang, n.path)} className="flex min-h-11 items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-muted">
              <BookOpen className="size-5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug">{n.title}</span>
                {n.sub && <span className="block truncate text-sm text-muted-foreground">{n.sub}</span>}
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
