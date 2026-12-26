import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { ThreadModeration } from "@/components/admin/thread-moderation";
import { AdminHeader, btnGhost, Empty, input, Pager } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { listThreadsAdmin } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

export const metadata = { title: "Community" };

const TABS = ["reported", "all", "open", "closed", "hidden", "pinned", "faq"];

export default async function CommunityAdmin({ params, searchParams }: PageProps<"/[lang]/admin/community">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const tab = sp(s, "tab") ?? "reported";
  const q = sp(s, "q");
  const page = pageOf(s);
  const { rows, hasNext } = await listThreadsAdmin(tab, q, page);
  const base = `/${lang}/admin/community`;

  return (
    <>
      <AdminHeader
        title="Community"
        text="Moderation hub for group posts. Reported items come first; hiding settles their reports. The FAQ tab holds the picked answers shown on the FAQ page. Comments are moderated on the page itself (staff see a remove button). Every action is logged."
      />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <Link key={t} href={qs(base, { tab: t, q })} className={cn("rounded-full px-4 py-1.5 text-sm font-medium capitalize", tab === t ? "bg-primary text-primary-foreground" : "bg-card")}>
            {t === "faq" ? "FAQ" : t}
          </Link>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <form method="get" className="ml-auto flex gap-2">
          <input type="hidden" name="tab" value={tab} />
          <input name="q" defaultValue={q} placeholder="Search title or text" className={cn(input, "w-56")} />
          <VoiceButton />
          <button className={btnGhost}>Search</button>
        </form>
      </div>
      {rows.length === 0 ? (
        <Empty>{tab === "reported" ? "No open reports. All clear." : "Nothing here."}</Empty>
      ) : (
        <ThreadModeration
          rows={rows.map((r) => ({
            ...r,
            createdAt: r.createdAt.toISOString(),
            reasons: r.reasons ?? [],
            where: r.kind === "question" ? "FAQ answer" : r.groupName ? `Group: ${r.groupName}` : "Member's own post",
            url: r.kind === "question" ? `/${lang}/faq` : r.groupSlug ? `/${lang}/community/groups/${r.groupSlug}/posts/${r.id}` : `/${lang}/community/posts/${r.id}`,
          }))}
        />
      )}
      <Pager page={page} hasNext={hasNext} hrefFor={(p) => qs(base, { tab, q, page: p })} />
    </>
  );
}
