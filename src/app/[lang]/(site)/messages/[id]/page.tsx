import type { Metadata } from "next";
import { ArrowLeft, BadgeCheck, ShieldCheck } from "lucide-react";
import { notFound } from "next/navigation";

import { Thread, ThreadActions } from "@/components/messages/message-ui";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { getThread } from "@/lib/messages";
import { profileHref } from "@/lib/profile/link";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** One conversation. Only its two members can open it. */
export default async function ConversationPage({ params }: PageProps<"/[lang]/messages/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, href(lang, `/messages/${id}`));
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const th = await getThread(user.id, id);
  if (!th) notFound();
  const t = getDict(lang);
  const L = t.messages;
  const problem = th.iBlocked ? L.blocked : th.problem && th.problem !== "wait" ? L.errors[th.problem] : null;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-3 px-3 py-4 sm:px-4 sm:py-8">
      <Link href={href(lang, "/messages")} className="inline-flex items-center gap-1.5 self-start rounded-full px-2 py-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {L.back}
      </Link>
      <section className="overflow-hidden rounded-3xl bg-card shadow-soft">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
          <Link href={profileHref(lang, th.other)} className="flex min-w-0 items-center gap-3">
            <UserAvatar name={th.other.name} image={th.other.image} className="size-11" />
            <span className="min-w-0">
              <span className="block truncate font-bold">{th.other.name}</span>
              {(th.other.verifiedTutor || th.other.staff) && (
                <span className="flex items-center gap-1 text-xs font-medium text-verified">
                  <BadgeCheck className="size-3.5" /> {th.other.staff ? L.staff : L.verifiedTutor}
                </span>
              )}
            </span>
          </Link>
          <ThreadActions id={th.id} otherId={th.other.id} otherName={th.other.name} iBlocked={th.iBlocked} locale={lang} L={L} />
        </header>
        <Thread key={`${th.id}:${problem ?? ""}`} id={th.id} initial={th.messages} hasMore={th.hasMore} problem={problem} locale={lang} L={L} />
      </section>
      <p className="flex items-start gap-2 rounded-3xl bg-warning-soft p-4 text-sm leading-relaxed">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" />
        <span>
          {L.safety} {th.minor && L.safetyMinor} {L.reportHint}
        </span>
      </p>
    </div>
  );
}
