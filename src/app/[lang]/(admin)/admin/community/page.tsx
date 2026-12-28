import { notFound } from "next/navigation";

import { ThreadModeration } from "@/components/admin/thread-moderation";
import { FilterBar } from "@/components/admin/filter-bar";
import { FilterSearch } from "@/components/admin/filter-fields";
import { AdminTabs, AdminHeader, Empty, Pager } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { listThreadsAdmin } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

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
  const { rows, pages } = await listThreadsAdmin(tab, q, page);
  const base = `/${lang}/admin/community`;

  return (
    <>
      <AdminHeader
        title="Community"
        text="Posts in groups, reported ones first; hiding one settles its reports. FAQ holds the picked answers of the FAQ page." tabs={<AdminTabs label="Community" items={TABS.map((t) => ({ href: qs(base, { tab: t, q }), label: t === "faq" ? "FAQ" : t[0].toUpperCase() + t.slice(1), active: tab === t }))} />} />
      <FilterBar keep={["tab"]}>
        <input type="hidden" name="tab" value={tab} />
        <FilterSearch value={q} placeholder="Search title or text" />
      </FilterBar>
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
      <Pager page={page} pages={pages} hrefFor={(p) => qs(base, { tab, q, page: p })} />
    </>
  );
}
