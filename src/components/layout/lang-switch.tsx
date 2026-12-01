"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function LangSwitch({ locale }: { locale: string }) {
  const pathname = usePathname();
  const other = locale === "bn" ? "en" : "bn";
  const target = pathname.replace(/^\/(bn|en)(?=\/|$)/, `/${other}`);
  return (
    <Link
      href={target}
      hrefLang={other}
      className="rounded-full border border-border px-2.5 py-1 text-sm font-semibold text-foreground/80 hover:border-primary hover:text-primary"
      aria-label={other === "en" ? "Switch to English" : "বাংলায় দেখুন"}
    >
      {other === "en" ? "EN" : "বাং"}
    </Link>
  );
}
