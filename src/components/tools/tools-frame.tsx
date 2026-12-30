import type { ReactNode } from "react";

import { ShieldCheck } from "@/components/icons";
import { SideFooter } from "@/components/layout/side-footer";
import { SideShell } from "@/components/ui/side-shell";
import type { Locale } from "@/lib/i18n/config";
import { packText } from "@/lib/i18n/pack";
import { studioText } from "@/lib/i18n/studios";
import { STUDIO_SLUGS, studioHref, taskPath, tasksOf } from "@/lib/tools/studios";
import { href } from "@/lib/utils";

import { PackBar } from "./pack/pack-bar";
import { ToolsMenu } from "./tools-menu";

/** Every page of the tools: the studios at the left on computers, the work beside them, only the small print under it. */
export function ToolsFrame({ locale, children }: { locale: Locale; children: ReactNode }) {
  const T = studioText(locale);
  const studios = STUDIO_SLUGS.map((slug) => ({
    slug,
    name: T.studios[slug].name,
    href: studioHref(locale, slug),
    tasks: tasksOf(slug).map((t) => ({ id: t.id, name: T.tasks[t.id].name, href: href(locale, taskPath(t.id)) })),
  }));
  const menu = (
    <>
      <ToolsMenu home={T.home} homeHref={href(locale, "/tools")} label={T.ui.menu} studios={studios} />
      <p className="mt-auto flex items-start gap-2 rounded-xl bg-foreground/[0.04] p-3 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> {T.ui.privacy}
      </p>
    </>
  );
  return (
    <SideShell sidebar={menu} label={T.ui.menu} footer={<SideFooter locale={locale} kind="plain" />}>
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 pb-6 pt-2 sm:pt-5 lg:px-6">
        <PackBar locale={locale} L={packText(locale)} />
        {children}
      </div>
    </SideShell>
  );
}
