import { ArrowLeft } from "@/components/icons";

import Link from "@/components/ui/link";

/** The top of a single post (like Facebook's "<name>'s post"): back, whose post, and where it lives. */
export function PostPageBar({ back, backLabel, title, sub }: { back: string; backLabel: string; title: string; sub?: string }) {
  return (
    <div className="mb-2 flex items-center gap-2 bg-card px-2 py-2 shadow-soft sm:mb-3 sm:rounded-2xl">
      <Link href={back} aria-label={backLabel} className="grid size-10 shrink-0 place-items-center rounded-full text-foreground hover:bg-muted">
        <ArrowLeft className="size-5" />
      </Link>
      <div className="min-w-0">
        <h1 className="truncate text-[15px] font-bold leading-tight">{title}</h1>
        {sub && <p className="truncate text-xs text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
}
