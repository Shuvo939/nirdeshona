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
      className="grid h-10 min-w-10 place-items-center rounded-full px-2 text-sm font-semibold text-foreground/75 transition hover:bg-muted hover:text-primary"
      aria-label={other === "en" ? "Switch to English" : "বাংলায় দেখুন"}
      title={other === "en" ? "English" : "বাংলা"}
    >
      {other === "en" ? "EN" : "বাং"}
    </Link>
  );
}
