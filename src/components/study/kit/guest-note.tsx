import { LogIn } from "@/components/icons";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

/** Above a tool's sample for guests: what they'd have, and the way to log in. */
export function GuestNote({ lang, title, text, login, next }: { lang: Locale; title: string; text: string; login: string; next: string }) {
  return (
    <section className="mb-4 flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-6" data-guest-note>
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{text}</p>
      </div>
      <Link href={`${href(lang, "/login")}?next=${encodeURIComponent(href(lang, next))}`} className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background">
        <LogIn className="size-4" /> {login}
      </Link>
    </section>
  );
}
