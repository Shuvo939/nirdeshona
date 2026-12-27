import type { ReactNode } from "react";

import { AdSlot } from "@/components/ads/ad-slot";
import { SideFooter, type SideFooterKind } from "@/components/layout/side-footer";
import type { Locale } from "@/lib/i18n/config";

import { SideColumn, SideRight, SideShell } from "./side-shell";

/**
 * The reading layout outside the community (the member's home, articles): `left` in the full-height
 * sidebar on large screens, the page beside it, `right` on wide screens. Phones see only the page.
 */
export function SideFrame({ locale, left, right, footer, children, className }: { locale: Locale; left?: ReactNode; right?: ReactNode; footer: SideFooterKind; children: ReactNode; className?: string }) {
  const end = (
    <>
      <AdSlot slot="footer" className="mt-6 hidden px-6 lg:block" />
      <SideFooter locale={locale} kind={footer} />
    </>
  );
  const page = <SideColumn className={className}>{children}</SideColumn>;
  return right ? (
    <SideShell sidebar={left}>
      <SideRight right={right} footer={end}>{page}</SideRight>
    </SideShell>
  ) : (
    <SideShell sidebar={left} footer={end}>{page}</SideShell>
  );
}
