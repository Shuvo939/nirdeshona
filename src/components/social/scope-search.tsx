import { Search } from "@/components/icons";
import type { Locale } from "@/lib/i18n/config";
import type { SearchScope } from "@/lib/search/scope";
import { href } from "@/lib/utils";

/** The search box beside "For you" on computers: the site's own search, kept to this page's content. Phones use the header's. */
export function ScopeSearch({ locale, scope, label }: { locale: Locale; scope: SearchScope; label: string }) {
  return (
    <form action={href(locale, "/search")} method="get" role="search" data-scope-search className="hidden h-10 w-full items-center gap-2 rounded-full bg-card pl-4 pr-1.5 shadow-soft focus-within:ring-2 focus-within:ring-foreground/15 md:flex">
      <input type="hidden" name="in" value={scope} />
      <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <input name="q" required minLength={2} placeholder={label} aria-label={label} enterKeyHint="search" className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none" />
    </form>
  );
}
