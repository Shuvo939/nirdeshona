import type { ReactNode } from "react";

import { AppMark } from "@/components/layout/brand";
import { LangSwitch } from "@/components/layout/lang-switch";
import { SathiLink } from "@/components/dashboard/sathi-link";
import { ThemeMenu } from "@/components/theme/theme";
import { BookOpenText, ClipboardCheck, GraduationCap, MessageCircle, MessageCircleQuestion, PenLine, RefreshCw } from "@/components/icons";
import Link from "@/components/ui/link";
import { progress } from "@/content/progress";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { sideFooterText } from "@/lib/i18n/side-footer";
import { cn, href } from "@/lib/utils";

/**
 * Footers for pages with a sidebar, computers only: they sit under the content column, never under the
 * sidebar (ui/side-shell.tsx). Each area gets the one that helps there; the small print is the same.
 *   home       four next steps         community  a call to help others
 *   article    three link columns      help       "didn't find it?" with Disha and contact
 *   docs       one quiet row           studio     four things to make
 *   settings   what we keep            plain      small print only
 */
export type SideFooterKind = "home" | "community" | "article" | "help" | "docs" | "studio" | "settings" | "plain";

const solid = "inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition hover:opacity-90";
const soft = "inline-flex h-10 items-center gap-2 rounded-full bg-muted px-5 text-sm font-semibold transition hover:bg-foreground/10";
const text = "text-muted-foreground transition hover:text-foreground hover:underline";

export function SideFooter({ locale, kind, className }: { locale: Locale; kind: SideFooterKind; className?: string }) {
  const t = getDict(locale);
  const F = sideFooterText(locale);
  const to = (p: string) => href(locale, p);

  let top: ReactNode = null;
  if (kind === "home")
    top = (
      <Tiles title={F.home.title}>
        <Tile href={to("/exams/practice")} icon={<ClipboardCheck className="size-[18px]" />} label={F.home.practice} sub={F.home.practiceText} />
        <Tile href={to("/study")} icon={<RefreshCw className="size-[18px]" />} label={F.home.study} sub={F.home.studyText} />
        <Tile href={to("/courses")} icon={<GraduationCap className="size-[18px]" />} label={F.home.courses} sub={F.home.coursesText} />
        <SathiLink className={cn(tile, "text-left")} >
          <TileIcon><MessageCircle className="size-[18px]" /></TileIcon>
          <TileText label={F.home.disha} sub={F.home.dishaText} />
        </SathiLink>
      </Tiles>
    );
  else if (kind === "studio")
    top = (
      <Tiles title={F.studio.title}>
        <Tile href={to("/dashboard/studio/exams/new")} icon={<ClipboardCheck className="size-[18px]" />} label={F.studio.exam} sub={F.studio.examText} />
        <Tile href={to("/dashboard/studio/questions/new")} icon={<MessageCircleQuestion className="size-[18px]" />} label={F.studio.question} sub={F.studio.questionText} />
        <Tile href={to("/dashboard/studio/courses/new")} icon={<GraduationCap className="size-[18px]" />} label={F.studio.course} sub={F.studio.courseText} />
        <Tile href={to("/docs")} icon={<BookOpenText className="size-[18px]" />} label={F.studio.guide} sub={F.studio.guideText} />
      </Tiles>
    );
  else if (kind === "community")
    top = (
      <div className="flex items-center justify-between gap-8 rounded-3xl bg-foreground px-7 py-6 text-background">
        <div className="min-w-0 max-w-lg">
          <p className="text-lg font-bold leading-snug">{F.community.title}</p>
          <p className="mt-1 text-sm leading-relaxed text-background/70">{F.community.text}</p>
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-2 text-center text-sm font-semibold">
          <Link href={to("/community/groups")} className="rounded-full bg-background px-5 py-2.5 text-foreground transition hover:opacity-90">{F.community.groups}</Link>
          <Link href={to("/leaderboard")} className="rounded-full bg-background/15 px-5 py-2.5 transition hover:bg-background/25">{F.community.board}</Link>
        </div>
      </div>
    );
  else if (kind === "article") {
    const A = F.article;
    const cols: [string, [string, string][]][] = [
      [A.read, [["/blog", A.blog], ["/quotes", A.quotes], ["/documents", A.documents]]],
      [A.act, [["/exams", A.exams], ["/courses", A.courses], ["/community/groups", A.groups]]],
      [A.fix, [["/contact?topic=report", A.report], ["/work-with-us", A.write], ["/about", A.about]]],
    ];
    top = (
      <div className="grid grid-cols-3 gap-8">
        {cols.map(([title, links]) => (
          <nav key={title} aria-label={title} className="flex flex-col gap-2 text-sm">
            <p className="font-semibold">{title}</p>
            {links.map(([p, label]) => (
              <Link key={p} href={to(p)} className={cn(text, "w-fit")}>{label}</Link>
            ))}
          </nav>
        ))}
      </div>
    );
  } else if (kind === "help")
    top = (
      <div className="flex flex-col items-center gap-4 text-center">
        <div>
          <p className="text-xl font-bold">{F.help.title}</p>
          <p className="mt-1 text-sm text-muted-foreground">{F.help.text}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <SathiLink className={solid} icon={<MessageCircle className="size-4" />} label={F.help.disha} />
          <Link href={to("/contact")} className={soft}><PenLine className="size-4" /> {F.help.contact}</Link>
          <Link href={to("/faq")} className={soft}>{F.help.faq}</Link>
          <Link href={to("/docs")} className={soft}>{F.help.docs}</Link>
        </div>
      </div>
    );
  else if (kind === "docs")
    top = (
      <div className="flex items-center justify-between gap-8 text-sm">
        <div className="min-w-0 max-w-sm">
          <p className="font-semibold">{F.docs.title}</p>
          <p className="mt-0.5 text-muted-foreground">{F.docs.text}</p>
        </div>
        <nav aria-label={F.docs.title} className="flex shrink-0 flex-wrap justify-end gap-x-5 gap-y-1.5 font-medium">
          <Link href={to("/contact?topic=report")} className={text}>{F.docs.report}</Link>
          <Link href={to("/docs/updates/changelog")} className={text}>{F.docs.news}</Link>
          <Link href={to("/help")} className={text}>{F.docs.help}</Link>
          <Link href={to("/")} className={text}>{F.docs.back}</Link>
        </nav>
      </div>
    );
  else if (kind === "settings")
    top = (
      <div className="flex items-center justify-between gap-8">
        <div className="min-w-0 max-w-md">
          <p className="font-semibold">{F.settings.title}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{F.settings.text}</p>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          <Link href={to("/privacy")} className={soft}>{F.settings.privacy}</Link>
          <Link href={to("/help")} className={soft}>{F.settings.help}</Link>
        </div>
      </div>
    );

  return (
    <SideFooterShell locale={locale} className={className} t={t}>
      {top}
    </SideFooterShell>
  );
}

/** The frame every footer shares: what helps here on top, then the small print. */
export function SideFooterShell({ locale, t, children, className }: { locale: Locale; t: ReturnType<typeof getDict>; children?: ReactNode; className?: string }) {
  const S = t.dshell;
  return (
    <footer data-side-footer className={cn("mt-auto hidden pt-10 lg:block print:hidden", className)}>
      <div className="border-t border-border px-6 pb-6 pt-7">
        <div className="@container mx-auto max-w-5xl">
          {children}
          <div className={cn("flex items-center justify-between gap-4 text-xs text-muted-foreground", children && "mt-7")}>
            <p className="flex items-center gap-2">
              <AppMark className="size-5" alt="" /> <span className="font-semibold text-foreground/80">{t.brand}</span> © {formatNumber(new Date().getFullYear(), locale)}
            </p>
            <p className="flex flex-wrap justify-center gap-x-4 gap-y-1">
              <Link href={href(locale, "/about")} className={text}>{t.footer.about}</Link>
              <Link href={href(locale, "/progress")} className={text}>{progress[locale].link}</Link>
              <Link href={href(locale, "/privacy")} className={text}>{S.privacy}</Link>
              <Link href={href(locale, "/terms")} className={text}>{S.terms}</Link>
              <Link href={href(locale, "/contact")} className={text}>{t.footer.contact}</Link>
              <Link href={href(locale, "/pricing")} className={text}>{t.footer.pricing}</Link>
            </p>
            <div className="flex items-center gap-1">
              <ThemeMenu up end labels={{ theme: t.ui.theme, light: t.ui.light, dark: t.ui.dark, system: t.ui.system }} />
              <LangSwitch up end locale={locale} label={t.ui.language} />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

const tile = "flex items-center gap-3 rounded-2xl bg-card p-3.5 shadow-soft transition hover:shadow-hover";
function Tiles({ title, children }: { title: string; children: ReactNode }) {
  return (
    <nav aria-label={title}>
      <p className="mb-3 font-semibold">{title}</p>
      <div className="grid grid-cols-2 gap-3 @4xl:grid-cols-4">{children}</div>
    </nav>
  );
}
function TileIcon({ children }: { children: ReactNode }) {
  return <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">{children}</span>;
}
function TileText({ label, sub }: { label: string; sub: string }) {
  return (
    <span className="min-w-0">
      <span className="block text-sm font-semibold leading-snug">{label}</span>
      <span className="block text-xs text-muted-foreground">{sub}</span>
    </span>
  );
}
function Tile({ href: to, icon, label, sub }: { href: string; icon: ReactNode; label: string; sub: string }) {
  return (
    <Link href={to} className={tile}>
      <TileIcon>{icon}</TileIcon>
      <TileText label={label} sub={sub} />
    </Link>
  );
}
