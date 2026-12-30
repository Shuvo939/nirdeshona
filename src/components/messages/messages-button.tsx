"use client";

import { HEADER_BTN, HEADER_ICON } from "@/components/layout/header-btn";
import { MessageCircle } from "@/components/icons";
import { usePathname } from "next/navigation";

import { useExamRunning } from "@/components/exam/running";
import { useAccount } from "@/components/account/account-provider";
import { useLive } from "@/components/live/live-provider";
import { TabIcon } from "@/components/layout/tab-icon";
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
  const inExam = useExamRunning();
  const active = usePathname()?.startsWith(`/${locale}/messages`) || chat?.listOpen;
  const cls = cn(
    HEADER_BTN,
    active && "bg-foreground/[0.14]",
  );
  const body = (
    <>
      <MessageCircle className={HEADER_ICON} />
      <Badge n={dm} locale={locale} className="-right-0.5 -top-0.5 ring-2 ring-background" />
    </>
  );
  const aria = dm ? `${label} (${formatNumber(dm, locale)})` : label;
  if (inExam) return null; // the chat is closed while an exam is being answered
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
  const cls = cn("group relative flex min-w-0 flex-col items-center justify-center", on ? "text-foreground" : "text-muted-foreground");
  const body = (
    <>
      <TabIcon icon={MessageCircle} on={on} label={label} />
      <Badge n={dm} locale={locale} className="left-1/2 top-1 ml-1" />
    </>
  );
  if (chat && !onPage)
    return (
      <button type="button" onClick={chat.toggleList} data-tour="tab-messages" title={label} aria-haspopup="dialog" aria-expanded={chat.listOpen} className={cls}>
        {body}
      </button>
    );
  return (
    <Link href={`/${locale}/messages`} data-tour="tab-messages" title={label} aria-current={onPage ? "page" : undefined} className={cls}>
      {body}
    </Link>
  );
}
