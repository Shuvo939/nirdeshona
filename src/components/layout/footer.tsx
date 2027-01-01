import { ArrowUpRight, Globe2, Mail, MapPin } from "@/components/icons";
import Link from "@/components/ui/link";

import { ThemeMenu } from "@/components/theme/theme";
import { FacebookIcon, GithubIcon } from "@/components/ui/brand-icons";
import { services, site } from "@/config/site";
import { progress } from "@/content/progress";
import { getNavTree } from "@/lib/content/queries";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { BackToTop } from "./back-to-top";
import { BrandLogo } from "./brand";
import { FooterGroup } from "./footer-group";
import { LangSwitch } from "./lang-switch";

/**
 * Site footer (web.nirdeshona.com style): always dark — the `dark` class switches the tokens for
 * this subtree only — with a call-to-action card, brand + contact, four link groups (the header menus
 * plus help; collapsible on phones), the other services and a
 * bottom bar with language, theme and back-to-top.
 */
export async function Footer({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const S = t.shell;
  const bn = locale === "bn";
  const year = new Date().getFullYear();
  const tree = await getNavTree();
  const X = t.navx;
  const N = t.nav;
  // Documents and quotes: links only while their section is on.
  const sectionLink = (slug: string) => tree.filter((s) => s.slug === slug).map((s) => ({ href: `/${slug}`, label: bn ? s.nameBn : s.nameEn }));

  // The same four areas as the header menus.
  const groups = [
    {
      title: X.learn,
      links: [
        { href: "/exams", label: X.allExams },
        { href: "/exams/practice", label: X.practice },
        { href: "/circulars", label: X.circulars },
        { href: "/courses", label: N.courses },
        { href: "/study", label: N.study },
        { href: "/exams/join", label: X.join },
        { href: "/institutions", label: X.institutions },
      ],
    },
    {
      title: X.community,
      links: [
        { href: "/community", label: N.feedHome },
        { href: "/community/groups", label: t.social.groups },
        { href: "/blog", label: t.social.blog },
        { href: "/leaderboard", label: X.leaderboard },
      ],
    },
    {
      title: X.moreGroups.useful,
      links: [
        { href: "/tools", label: X.tools },
        ...sectionLink("documents"),
        ...sectionLink("quotes"),
        { href: "/notices", label: t.notices.title },
        { href: "/surveys", label: t.surveys.title },
        { href: "/pricing", label: t.footer.pricing },
      ],
    },
    {
      title: S.help,
      links: [
        { href: "/help", label: t.help.title },
        { href: "/docs", label: t.docs.title },
        { href: "/faq", label: t.footer.faq },
        { href: "/about", label: t.footer.about },
        { href: "/progress", label: progress[locale].link },
        { href: "/work-with-us", label: t.work.title },
        { href: "/contact", label: t.footer.contact },
        { href: "/contact?topic=report", label: t.footer.report },
      ],
    },
  ].map((g) => ({ ...g, links: g.links.map((l) => ({ ...l, href: href(locale, l.href) })) }));

  const iconBtn = "grid size-12 place-items-center rounded-2xl border border-border bg-card text-foreground/85 transition hover:bg-muted hover:text-foreground";

  return (
    <footer className="dark mt-8 bg-background text-foreground sm:mt-12 print:hidden">
      {/* The sign-up card is for guests; members get a quieter footer. */}
      <div className="guest-only mx-auto max-w-7xl px-4 pt-12 sm:pt-16">
        <div className="relative overflow-hidden rounded-[1.4rem] border border-border bg-gradient-to-br from-card to-background p-7 sm:p-10">
          <div aria-hidden className="grid-fade opacity-60" />
          <div aria-hidden className="orbit -right-24 -top-24 size-72" />
          <div
            aria-hidden
            className="orbit orbit--dashed -right-10 -top-10 size-44"
          />
          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3.5 py-1.5 text-sm text-foreground/80">
              <span className="size-2 rounded-full bg-success" /> {S.footerPill}
            </span>
            <h2 className="mt-5 text-3xl leading-tight sm:text-4xl">
              {S.footerTitle}
            </h2>
            <p className="mt-3 text-[1.02rem] leading-relaxed text-muted-foreground">
              {S.footerText}
            </p>
            <Link
              href={href(locale, "/signup")}
              className="acct-out mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3.5 font-semibold text-primary-foreground transition hover:opacity-90 sm:w-auto"
            >
              {S.footerCta} <ArrowUpRight className="size-4" />
            </Link>
            <Link
              href={href(locale, "/dashboard")}
              className="acct-in mt-7 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3.5 font-semibold text-primary-foreground transition hover:opacity-90 sm:w-auto"
            >
              {S.footerCtaIn} <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-x-8 gap-y-8 px-4 py-12 sm:py-14 lg:grid-cols-[1.3fr_repeat(4,1fr)]">
        <div>
          <Link
            href={href(locale, "/")}
            className="inline-flex"
            aria-label={t.brand}
          >
            <BrandLogo className="h-10" alt={t.brand} />
          </Link>
          <p className="mt-5 max-w-sm text-[0.95rem] leading-relaxed text-muted-foreground">
            {t.ui.footerAbout}
          </p>
          <ul className="mt-6 flex flex-col gap-3 text-[0.95rem] text-foreground/70">
            <li>
              <a
                href={`mailto:${site.email}`}
                className="inline-flex items-center gap-3 hover:text-foreground"
              >
                <Mail className="size-4 text-muted-foreground" /> {site.email}
              </a>
            </li>
            <li className="inline-flex items-center gap-3">
              <MapPin className="size-4 text-muted-foreground" /> {S.country}
            </li>
            <li>
              <a
                href={site.url}
                className="inline-flex items-center gap-3 hover:text-foreground"
              >
                <Globe2 className="size-4 text-muted-foreground" />{" "}
                {site.url.replace(/^https?:\/\//, "")}
              </a>
            </li>
          </ul>
          <div className="mt-6 flex items-center gap-2">
            {[
              {
                href: site.social.facebook,
                label: "Facebook",
                icon: <FacebookIcon className="size-4" />,
              },
              {
                href: site.social.github,
                label: "GitHub",
                icon: <GithubIcon className="size-4" />,
              },
            ]
              .filter((s) => s.href)
              .map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  aria-label={s.label}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="grid size-10 place-items-center rounded-xl border border-border text-foreground/70 transition hover:text-foreground"
                >
                  {s.icon}
                </a>
              ))}
          </div>
        </div>

        <div className="lg:contents">
          {groups.map((g) => (
            <FooterGroup key={g.title} title={g.title} links={g.links} />
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-8">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="mr-1 text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">{t.footer.services}</span>
          {services.map((s) => (
            <Link
              key={s.key}
              href={s.href.startsWith("/") ? href(locale, s.href) : s.href}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-foreground/75 transition hover:bg-muted hover:text-foreground"
            >
              {bn ? s.titleBn : s.titleEn}
              {s.href.startsWith("/") ? null : s.live ? <ArrowUpRight className="size-3.5" /> : <span className="text-[11px] text-muted-foreground">· {t.home.soon}</span>}
            </Link>
          ))}
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="text-sm">
            <p className="text-foreground/75">
              © {formatNumber(year, locale)} {t.brand}. {t.footer.rights}
            </p>
            <p className="mt-1 text-muted-foreground">
              {t.ui.developedBy}{" "}
              <a
                href="https://web.nirdeshona.com"
                className="font-semibold text-foreground/80 hover:text-foreground"
              >
                Nirdeshona Web Development
              </a>
            </p>
          </div>
          <div className="flex items-center gap-2 lg:min-w-[28rem]">
            <LangSwitch locale={locale} label={t.ui.language} up buttonClassName={iconBtn} />
            <ThemeMenu labels={{ theme: t.ui.theme, light: t.ui.light, dark: t.ui.dark, system: t.ui.system }} up buttonClassName={iconBtn} />
            <Link href={href(locale, "/privacy")} className="px-2.5 py-2 text-[0.95rem] text-muted-foreground transition hover:text-foreground">
              {t.footer.privacyShort}
            </Link>
            <Link href={href(locale, "/terms")} className="px-2.5 py-2 text-[0.95rem] text-muted-foreground transition hover:text-foreground">
              {t.footer.termsShort}
            </Link>
            <BackToTop label={S.backToTop} className="ml-auto grid h-11 w-12 shrink-0 place-items-center rounded-xl border border-border text-foreground/70 transition hover:bg-muted hover:text-foreground" />
          </div>
        </div>
      </div>
    </footer>
  );
}
