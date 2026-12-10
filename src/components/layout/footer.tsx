import { ArrowUpRight, Globe2, Mail, MapPin } from "lucide-react";
import Link from "@/components/ui/link";

import { ThemeMenu } from "@/components/theme/theme";
import { FacebookIcon, GithubIcon } from "@/components/ui/brand-icons";
import { mainNav, services, site } from "@/config/site";
import { getNavTree } from "@/lib/content/queries";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { BackToTop } from "./back-to-top";
import { BrandLogo } from "./brand";
import { LangSwitch } from "./lang-switch";

/**
 * Site footer (web.nirdeshona.com style): always dark — the `dark` class switches the tokens for
 * this subtree only — with a call-to-action card, brand + contact, three link columns and a
 * bottom bar with language, theme and back-to-top.
 */
export async function Footer({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const S = t.shell;
  const bn = locale === "bn";
  const year = new Date().getFullYear();
  const tree = await getNavTree();
  const explore = tree.length
    ? tree.map((s) => ({ href: `/${s.slug}`, label: bn ? s.nameBn : s.nameEn }))
    : mainNav
        .filter((n) => n.href !== "/exams")
        .map((n) => ({ href: n.href, label: bn ? n.bn : n.en }));
  explore.push(
    { href: "/exams", label: t.nav.exams },
    { href: "/courses", label: t.nav.courses },
    { href: "/study", label: t.study.title },
    { href: "/tools", label: t.tools.title },
  );

  const help = [
    { href: "/about", label: t.footer.about },
    { href: "/contact", label: t.footer.contact },
    { href: "/pricing", label: t.footer.pricing },
    { href: "/help", label: t.help.title },
    { href: "/docs", label: t.docs.title },
    { href: "/faq", label: t.footer.faq },
    { href: "/contact?topic=report", label: t.footer.report },
    { href: "/privacy", label: t.footer.privacy },
    { href: "/terms", label: t.footer.terms },
  ];

  const heading =
    "mb-4 text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground";
  const iconBtn = "grid size-12 place-items-center rounded-2xl border border-border bg-card text-foreground/85 transition hover:bg-muted hover:text-foreground";
  const link =
    "inline-flex min-h-9 items-center text-[0.95rem] text-foreground/70 transition hover:text-foreground";

  return (
    <footer className="dark mt-10 bg-background text-foreground sm:mt-12 print:hidden">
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

      <div className="mx-auto grid max-w-7xl gap-x-6 gap-y-10 px-4 py-12 sm:py-14 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:gap-10">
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

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:contents">
          <nav aria-label={S.explore}>
            <p className={heading}>{S.explore}</p>
            <ul className="flex flex-col">
              {explore.map((n) => (
                <li key={n.href}>
                  <Link href={href(locale, n.href)} className={link}>
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={S.help}>
            <p className={heading}>{S.help}</p>
            <ul className="flex flex-col">
              {help.map((n) => (
                <li key={n.href}>
                  <Link href={href(locale, n.href)} className={link}>
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="col-span-2 lg:col-span-1">
            <p className={heading}>{t.footer.services}</p>
            <ul className="flex flex-col">
              {services.map((s) => (
                <li key={s.key}>
                  <a href={s.href.startsWith("/") ? href(locale, s.href) : s.href} className={`${link} gap-2`}>
                    {bn ? s.titleBn : s.titleEn}
                    {s.href.startsWith("/") ? null : s.live ? (
                      <ArrowUpRight className="size-3.5" />
                    ) : (
                      <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
                        {t.home.soon}
                      </span>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          </div>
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
