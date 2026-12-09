import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ChatThread } from "@/components/messages/chat-thread";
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
  const L = getDict(lang).messages;
  const problem = th.iBlocked ? L.blocked : th.problem && th.problem !== "wait" ? L.errors[th.problem] : null;

  return (
    <ChatThread
      key={`${th.id}:${problem ?? ""}`}
      id={th.id}
      other={{ id: th.other.id, name: th.other.name, image: th.other.image, verifiedTutor: th.other.verifiedTutor, staff: th.other.staff }}
      profileHref={profileHref(lang, th.other)}
      initial={th.messages}
      hasMore={th.hasMore}
      problem={problem}
      iBlocked={th.iBlocked}
      minor={th.minor}
      otherReadAt={th.otherReadAt}
      locale={lang}
      L={L}
    />
  );
}
