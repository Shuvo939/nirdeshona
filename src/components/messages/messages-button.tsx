"use client";

import { MessageCircle } from "lucide-react";
import { usePathname } from "next/navigation";

import { useAccount } from "@/components/account/account-provider";
import { useLive } from "@/components/live/live-provider";
import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { useChat } from "./chat-dock";

function Badge({ n, locale, className }: { n: number; locale: Locale; className?: string }) {
  if (n <= 0) return null;
  return (
    <span className={cn("absolute grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[0.62rem] font-bold leading-4 text-white", className)}>
      {n > 9 ? `${formatNumber(9, locale)}+` : formatNumber(n, locale)}
    </span>
  );
}

/**
 * Header (computers): messages, with the number of conversations that have unread messages (live).
 * A click opens the chat popup's list under it; on /messages it is a plain link. Phones use the tab bar.
 */
export function MessagesButton({ locale, label }: { locale: Locale; label: string }) {
  const { dm } = useLive();
  const chat = useChat();
  const active = usePathname()?.startsWith(`/${locale}/messages`) || chat?.listOpen;
  const cls = cn(
    "relative hidden size-9 place-items-center rounded-xl text-foreground/75 transition hover:bg-muted hover:text-primary sm:size-10 md:grid",
    active && "bg-muted text-foreground",
  );
  const body = (
    <>
      <MessageCircle className="size-[1.15rem]" />
      <Badge n={dm} locale={locale} className="right-1 top-1" />
    </>
  );
  const aria = dm ? `${label} (${dm})` : label;
  if (chat && !chat.onPage)
    return (
      <button type="button" onClick={chat.toggleList} aria-label={aria} aria-expanded={chat.listOpen} aria-haspopup="dialog" data-tour="messages" className={cls}>
        {body}
      </button>
    );
  return (
    <Link href={`/${locale}/messages`} aria-label={aria} data-tour="messages" className={cls}>
      {body}
    </Link>
  );
}

/** Phones: the "Messages" tab of the bottom bars; opens the chat sheet. Signed-in members only. */
export function MessagesTab({ locale, label }: { locale: Locale; label: string }) {
  const { user } = useAccount();
  const { dm } = useLive();
  const chat = useChat();
  const onPage = usePathname()?.startsWith(`/${locale}/messages`) ?? false;
  if (!user) return null;
  const on = onPage || !!chat?.listOpen;
  const cls = cn("relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold", on ? "text-foreground" : "text-muted-foreground");
  const body = (
    <>
      {on && <span className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-foreground" />}
      <span className="relative">
        <MessageCircle className="size-[23px]" strokeWidth={on ? 2.3 : 1.9} />
        <Badge n={dm} locale={locale} className="-right-2.5 -top-1.5" />
      </span>
      {label}
    </>
  );
  if (chat && !onPage)
    return (
      <button type="button" onClick={chat.toggleList} data-tour="tab-messages" aria-haspopup="dialog" aria-expanded={chat.listOpen} className={cls}>
        {body}
      </button>
    );
  return (
    <Link href={`/${locale}/messages`} data-tour="tab-messages" aria-current={onPage ? "page" : undefined} className={cls}>
      {body}
    </Link>
  );
}
