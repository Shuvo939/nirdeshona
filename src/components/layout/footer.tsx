import { ArrowUpRight, Mail } from "lucide-react";
import Link from "next/link";

import { FacebookIcon, GithubIcon } from "@/components/ui/brand-icons";
import { mainNav, services, site } from "@/config/site";
import { getNavTree } from "@/lib/content/queries";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

import { BrandMark } from "./brand";

export async function Footer({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const bn = locale === "bn";
  const year = new Date().getFullYear();
  const tree = await getNavTree();
  const explore = tree.length
    ? tree.map((s) => ({ href: `/${s.slug}`, label: bn ? s.nameBn : s.nameEn }))
    : mainNav.filter((n) => n.href !== "/exams").map((n) => ({ href: n.href, label: bn ? n.bn : n.en }));
  explore.push({ href: "/exams", label: t.nav.exams }, { href: "/courses", label: t.nav.courses });

  const help = [
    { href: "/about", label: t.footer.about },
    { href: "/contact", label: t.footer.contact },
    { href: "/faq", label: t.footer.faq },
    { href: "/contact?topic=report", label: t.footer.report },
    { href: "/privacy", label: t.footer.privacy },
    { href: "/terms", label: t.footer.terms },
  ];

  const heading = "mb-4 text-sm font-semibold text-brand-deep";
  const link = "inline-flex min-h-8 items-center text-[0.95rem] text-muted-foreground transition hover:text-primary";

  return (
    <footer className="mt-12 border-t sm:mt-20 border-border bg-surface print:hidden">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-9 px-4 py-10 sm:py-12 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:gap-10">
        <div className="col-span-2 lg:col-span-1">
          <Link href={href(locale, "/")} className="inline-flex items-center gap-2.5">
            <BrandMark className="size-10" />
            <span className="font-display text-2xl text-brand-deep">{t.brand}</span>
          </Link>
          <p className="mt-4 max-w-sm text-[0.95rem] leading-relaxed text-muted-foreground">{t.ui.footerAbout}</p>
          <div className="mt-5 flex items-center gap-2">
            {[
              { href: site.social.facebook, label: "Facebook", icon: <FacebookIcon className="size-4" /> },
              { href: site.social.github, label: "GitHub", icon: <GithubIcon className="size-4" /> },
              { href: `mailto:${site.email}`, label: "Email", icon: <Mail className="size-4" /> },
            ]
              .filter((s) => s.href)
              .map((s) => (
              <a
                key={s.label}
                href={s.href}
                aria-label={s.label}
                target={s.href.startsWith("http") ? "_blank" : undefined}
                rel="noopener noreferrer"
                className="grid size-10 place-items-center rounded-full border border-border bg-card text-foreground/70 transition hover:border-primary/40 hover:text-primary"
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>

        <nav aria-label={t.ui.explore}>
          <p className={heading}>{t.ui.explore}</p>
          <ul className="flex flex-col gap-1">
            {explore.map((n) => (
              <li key={n.href}>
                <Link href={href(locale, n.href)} className={link}>
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label={t.ui.help}>
          <p className={heading}>{t.ui.help}</p>
          <ul className="flex flex-col gap-1">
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
          <ul className="flex flex-col gap-1">
            {services.map((s) => (
              <li key={s.key}>
                <a href={s.href} className={`${link} inline-flex items-center gap-1.5`}>
                  {bn ? s.titleBn : s.titleEn}
                  {s.live ? <ArrowUpRight className="size-3.5" /> : <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs text-warning">{t.home.soon}</span>}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-center text-sm text-muted-foreground sm:flex-row sm:text-left">
          <p>
            © {formatNumber(year, locale)} {t.brand} · {t.footer.rights}
          </p>
          <p>
            {t.ui.developedBy}{" "}
            <a href="https://web.nirdeshona.com" className="inline-flex min-h-10 items-center font-semibold text-foreground/80 hover:text-primary">
              Nirdeshona Web Development
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
