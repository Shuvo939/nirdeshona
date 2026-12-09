"use client";

import { MessageCircle } from "lucide-react";
import { usePathname } from "next/navigation";

import { useLive } from "@/components/live/live-provider";
import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/** Header: messages, with the number of conversations that have unread messages (live). */
export function MessagesButton({ locale, label }: { locale: Locale; label: string }) {
  const { dm } = useLive();
  const active = usePathname()?.startsWith(`/${locale}/messages`);
  return (
    <Link
      href={`/${locale}/messages`}
      aria-label={dm ? `${label} (${dm})` : label}
      data-tour="messages"
      className={cn(
        "relative grid size-9 place-items-center rounded-xl text-foreground/75 transition hover:bg-muted hover:text-primary sm:size-10",
        active && "bg-muted text-foreground",
      )}
    >
      <MessageCircle className="size-[1.15rem]" />
      {dm > 0 && (
        <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[0.62rem] font-bold leading-4 text-white">
          {dm > 9 ? `${formatNumber(9, locale)}+` : formatNumber(dm, locale)}
        </span>
      )}
    </Link>
  );
}
