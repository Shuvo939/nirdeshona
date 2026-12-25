import { ArrowRight } from "@/components/icons";

import Link from "@/components/ui/link";

export function SectionHead({ title, text, action }: { title: string; text?: string; action?: { href: string; label: string } }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-[1.65rem] leading-tight text-brand-deep sm:text-3xl">{title}</h2>
        {text && <p className="mt-1.5 text-muted-foreground">{text}</p>}
      </div>
      {action && (
        <Link href={action.href} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-primary shadow-soft hover:shadow-hover transition">
          {action.label} <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  );
}
