import type { Metadata } from "next";
import { Settings, ShieldCheck } from "lucide-react";
import { notFound } from "next/navigation";

import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { UserAvatar } from "@/components/ui/user-avatar";
import { requireUser } from "@/lib/auth/session";
import { isLocale, timeAgo } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { listConversations } from "@/lib/messages";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** The member's conversations, newest first. */
export default async function MessagesPage({ params }: PageProps<"/[lang]/messages">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, href(lang, "/messages"));
  const t = getDict(lang);
  const L = t.messages;
  const list = await listConversations(user.id);

  return (
    <>
      <PageHero title={L.title} text={L.intro} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: L.title }]}>
        <Link href={href(lang, "/messages/settings")} className="mt-5 inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold transition hover:bg-muted">
          <Settings className="size-4" />
          {L.settings}
        </Link>
      </PageHero>
      <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-8">
        {list.length ? (
          <ul className="overflow-hidden rounded-3xl bg-card shadow-soft">
            {list.map((c) => (
              <li key={c.id} className="border-b border-border last:border-0">
                <Link href={href(lang, `/messages/${c.id}`)} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-muted sm:px-5">
                  <UserAvatar name={c.name} image={c.image} className="size-12" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className={cn("truncate", c.unread ? "font-bold" : "font-semibold")}>{c.name}</p>
                      <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(c.lastAt, lang)}</span>
                    </div>
                    <p className={cn("truncate text-sm", c.unread ? "font-semibold text-foreground" : "text-muted-foreground")}>
                      {c.empty ? L.noMessages : `${c.mine ? `${L.you}: ` : ""}${c.lastBody}`}
                    </p>
                  </div>
                  {c.unread && <span className="size-2.5 shrink-0 rounded-full bg-accent" aria-hidden />}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-3xl bg-card p-8 text-center shadow-soft">
            <p className="text-sm leading-relaxed text-muted-foreground">{L.empty}</p>
            <Link href={href(lang, "/tutors")} className="mt-4 inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
              {L.findTutor}
            </Link>
          </div>
        )}
        <p className="flex items-start gap-2 rounded-3xl bg-warning-soft p-4 text-sm leading-relaxed">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" />
          {L.safety}
        </p>
      </div>
    </>
  );
}
