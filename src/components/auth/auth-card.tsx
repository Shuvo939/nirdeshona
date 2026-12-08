import Link from "@/components/ui/link";
import type { ReactNode } from "react";

import { BrandLogo } from "@/components/layout/brand";
import { Orbits } from "@/components/ui/backdrop";

/** Auth pages (web.nirdeshona.com style): backdrop, centred logo, title, subtitle, then the card. */
export function AuthCard({ title, text, home, children }: { title: string; text?: string; home: string; children: ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden">
      <Orbits />
      <div className="relative mx-auto w-full max-w-[26rem] px-4 py-6 sm:py-12">
        <div className="mb-4 text-center sm:mb-5">
          <Link href={home} className="inline-flex" aria-label="Nirdeshona">
            <BrandLogo className="h-9 w-auto sm:h-10" />
          </Link>
          <h1 className="mt-2 text-[1.45rem] leading-tight sm:text-[1.65rem]">{title}</h1>
          {text && <p className="mx-auto mt-1 max-w-xs text-sm leading-6 text-muted-foreground">{text}</p>}
        </div>
        <div className="rounded-3xl border border-border bg-card/95 p-5 shadow-soft backdrop-blur sm:p-7">{children}</div>
      </div>
    </section>
  );
}
