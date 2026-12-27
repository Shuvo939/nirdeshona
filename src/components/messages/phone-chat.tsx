"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { Loader2 } from "@/components/icons";
import { chatTarget } from "@/lib/chat/links";
import type { Locale } from "@/lib/i18n/config";

import { LAST_PAGE } from "./chat-dock";

/** A narrow window that reached the messages page (phones are sent on by proxy.ts already): the page before, with the chat over it. */
export function PhoneChat({ locale }: { locale: Locale }) {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  useEffect(() => {
    if (window.matchMedia("(min-width: 768px)").matches) return;
    let under = `/${locale}`;
    try {
      const last = sessionStorage.getItem(LAST_PAGE);
      if (last && /^\/(bn|en)(\/|$)/.test(last) && !/^\/(bn|en)\/login/.test(last)) under = last;
    } catch {
      /* private mode */
    }
    router.replace(`${under}?chat=${chatTarget(pathname) ?? "list"}`);
  }, [router, pathname, locale]);
  return (
    <p className="grid min-h-[70dvh] place-items-center md:hidden" role="status">
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
    </p>
  );
}
