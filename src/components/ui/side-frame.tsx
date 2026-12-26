import type { ReactNode } from "react";

import { AdSlot } from "@/components/ads/ad-slot";
import { SideFooter, type SideFooterKind } from "@/components/layout/side-footer";
import type { Locale } from "@/lib/i18n/config";

import { SideColumns, SideShell } from "./side-shell";

/**
 * The reading layout outside the community (the member's home, articles): `left` in the full-height
 * sidebar on large screens, the page beside it, `right` on wide screens. Phones see only the page.
 */
export function SideFrame({ locale, left, right, footer, children, className }: { locale: Locale; left?: ReactNode; right?: ReactNode; footer: SideFooterKind; children: ReactNode; className?: string }) {
  return (
    <SideShell
      sidebar={left}
      footer={
        <>
          <AdSlot slot="footer" className="mt-6 hidden px-6 lg:block" />
          <SideFooter locale={locale} kind={footer} />
        </>
      }
    >
      <SideColumns right={right} className={className}>{children}</SideColumns>
    </SideShell>
  );
}
