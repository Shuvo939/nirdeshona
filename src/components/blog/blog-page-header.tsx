import { PenLine } from "lucide-react";

import { AppMark } from "@/components/layout/brand";
import { CopyLink } from "@/components/blog/copy-link";
import Link from "@/components/ui/link";
import { VerifiedBadge } from "@/components/ui/verified-badge";

/** The blog's top, like a Facebook page: cover, the Nirdeshona mark, name, numbers, write and share. */
export function BlogPageHeader({ name, lead, stats, writeHref, writeLabel, shareLabel, copiedLabel, url }: { name: string; lead: string; stats: string[]; writeHref: string; writeLabel: string; shareLabel: string; copiedLabel: string; url: string }) {
  return (
    <section className="overflow-hidden bg-card shadow-soft sm:rounded-2xl">
      <div className="hero-pattern relative aspect-[3/1] max-h-56 w-full" aria-hidden />
      <div className="relative z-10 -mt-10 px-4 pb-4 sm:-mt-12 sm:px-5">
        <span className="inline-block rounded-2xl bg-card p-1 shadow-soft">
          <AppMark className="size-20 rounded-xl sm:size-24" alt="" />
        </span>
        <h1 className="mt-2 flex items-center gap-1.5 text-xl font-bold sm:text-2xl">
          {name} <VerifiedBadge label={name} className="size-[0.75em]" />
        </h1>
        <p className="mt-1 text-[15px] leading-relaxed text-foreground/85">{lead}</p>
        <p className="mt-1.5 text-sm text-muted-foreground">{stats.join(" · ")}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link href={writeHref} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:opacity-90">
            <PenLine className="size-4" /> {writeLabel}
          </Link>
          <CopyLink url={url} label={shareLabel} copied={copiedLabel} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-muted text-sm font-semibold hover:bg-foreground/10" />
        </div>
      </div>
    </section>
  );
}
