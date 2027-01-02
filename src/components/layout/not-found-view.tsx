"use client";

import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  ClipboardCheck,
  Compass,
  GraduationCap,
  Home,
  Mail,
  Search,
} from "@/components/icons";
import Link from "@/components/ui/link";
import { usePathname, useRouter } from "next/navigation";
import { useLayoutEffect } from "react";

import { openSearch } from "@/components/search/search-dialog";
import { Orbits } from "@/components/ui/backdrop";
import { themeInitScript } from "@/components/theme/init-script";

type L = {
  nfPill: string;
  nfTitle: string;
  nfText: string;
  nfHome: string;
  nfBack: string;
  nfSearch: string;
  nfSearchText: string;
  nfMaybe: string;
  homeDesc: string;
  exams: string;
  examsDesc: string;
  courses: string;
  coursesDesc: string;
  contact: string;
  contactDesc: string;
  brand: string;
};

export function NotFoundView({ labels }: { labels: { bn: L; en: L } }) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const locale = pathname.startsWith("/en") ? "en" : "bn";
  // A missing address is drawn by the browser alone, so the theme script of <head> never ran there.
  useLayoutEffect(() => {
    const s = document.createElement("script");
    s.textContent = themeInitScript;
    document.head.append(s);
    s.remove();
  }, []);
  const t = labels[locale];
  const base = `/${locale}`;
  const links = [
    { href: base, icon: Home, label: t.brand, desc: t.homeDesc },
    {
      href: `${base}/exams`,
      icon: ClipboardCheck,
      label: t.exams,
      desc: t.examsDesc,
    },
    {
      href: `${base}/courses`,
      icon: GraduationCap,
      label: t.courses,
      desc: t.coursesDesc,
    },
    {
      href: `${base}/contact`,
      icon: Mail,
      label: t.contact,
      desc: t.contactDesc,
    },
  ];

  return (
    <section
      lang={locale}
      className="relative isolate overflow-hidden bg-background"
    >
      <Orbits />
      <div className="relative mx-auto flex min-h-[calc(100dvh-4rem)] max-w-3xl flex-col items-center justify-center px-5 py-16 text-center sm:py-24">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/90 px-3.5 py-2 shadow-sm backdrop-blur">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-muted-foreground opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-foreground" />
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {t.nfPill}
          </span>
        </span>

        <div className="relative mt-8 select-none">
          <p
            aria-hidden
            className="bg-gradient-to-b from-border via-muted to-transparent bg-clip-text text-[clamp(8rem,32vw,15rem)] font-black leading-[0.75] tracking-[-0.08em] text-transparent"
          >
            404
          </p>
          <span className="absolute left-1/2 top-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-3xl border border-border bg-card shadow-float">
            <Compass className="size-9" />
          </span>
        </div>

        <h1 className="mt-8 text-[clamp(1.9rem,6vw,3.2rem)] leading-tight">
          {t.nfTitle}
        </h1>
        <p className="mt-4 max-w-xl text-[1.05rem] leading-relaxed text-muted-foreground">
          {t.nfText}
        </p>

        <div className="mt-9 flex w-full max-w-xl flex-col gap-3">
          <Link
            href={base}
            className="inline-flex h-14 items-center justify-center gap-2.5 rounded-2xl bg-primary px-6 font-semibold text-primary-foreground shadow-soft transition hover:opacity-90"
          >
            <Home className="size-5" /> {t.nfHome}{" "}
            <ArrowRight className="size-5" />
          </Link>
          <button
            type="button"
            onClick={() =>
              window.history.length > 1 ? router.back() : router.push(base)
            }
            className="inline-flex h-14 items-center justify-center gap-2.5 rounded-2xl border border-border bg-card px-6 font-semibold transition hover:bg-muted"
          >
            <ArrowLeft className="size-5" /> {t.nfBack}
          </button>
          <button
            type="button"
            onClick={openSearch}
            className="group flex items-center gap-4 rounded-3xl border border-border bg-card p-4 text-left transition"
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-muted">
              <Search className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{t.nfSearch}</span>
              <span className="block text-sm text-muted-foreground">
                {t.nfSearchText}
              </span>
            </span>
            <ArrowRight className="size-5 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-foreground" />
          </button>
        </div>

        <div className="mt-14 w-full max-w-xl border-t border-border pt-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
            {t.nfMaybe}
          </p>
          <ul className="mt-6 flex flex-col gap-1 text-left">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="group flex items-center gap-4 rounded-2xl px-3 py-3 transition hover:bg-muted"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-muted transition group-hover:bg-primary group-hover:text-primary-foreground">
                    <l.icon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{l.label}</span>
                    <span className="block text-sm text-muted-foreground">
                      {l.desc}
                    </span>
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground/50" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
