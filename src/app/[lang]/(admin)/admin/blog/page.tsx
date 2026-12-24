import Form from "next/form";
import { notFound } from "next/navigation";

import { ApproveButton } from "@/components/admin/approve-button";
import { AdminHeader, AdminTabs, btnGhost, btnPrimary, Empty, input, Pager, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { site as siteConfig } from "@/config/site";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { blogPostsAdmin, blogStatusCounts, type BlogAdminTab } from "@/lib/blog/queries";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

export const metadata = { title: "Blog posts" };

const TABS: [BlogAdminTab, string][] = [
  ["review", "Waiting for review"],
  ["published", "Published"],
  ["scheduled", "Scheduled"],
  ["draft", "Drafts"],
  ["archived", "Archived"],
];

/**
 * Every blog post in one place (all former articles are blog posts now), one status per tab.
 * A post waiting for review opens the review page (publish or send back); every other post opens the editor.
 */
export default async function BlogAdmin({ params, searchParams }: PageProps<"/[lang]/admin/blog">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireRole(lang, "editor");
  const s = await searchParams;
  const tab = TABS.find(([k]) => k === sp(s, "tab"))?.[0] ?? "review";
  const f = { q: sp(s, "q"), locale: sp(s, "locale"), page: pageOf(s) };
  const [{ rows, hasNext }, counts] = await Promise.all([blogPostsAdmin(tab, f), blogStatusCounts()]);
  const base = `/${lang}/admin/blog`;
  const editor = `/${lang}/admin/articles`;
  const isAdmin = roleAtLeast(user.role, "admin");
  const filtered = !!(f.q || f.locale);

  return (
    <>
      <AdminHeader
        title="Blog posts"
        text="Every post on the blog. Review what writers send, then publish, schedule or edit any post."
        action={
          <Link href={`${editor}/new`} className={btnPrimary}>
            + New post
          </Link>
        }
        tabs={
          <AdminTabs
            label="Post status"
            items={TABS.map(([k, label]) => ({
              href: qs(base, { tab: k === "review" ? undefined : k, q: f.q, locale: f.locale }),
              label: `${label} · ${formatNumber(counts[k], "en")}`,
              active: k === tab,
            }))}
          />
        }
      />
      <Form action={base} className="mb-4 flex flex-col gap-2 sm:flex-row">
        {tab !== "review" && <input type="hidden" name="tab" value={tab} />}
        <input name="q" defaultValue={f.q} placeholder="Search title or slug" className={cn(input, "sm:flex-1")} />
        <VoiceButton />
        <div className="flex gap-2">
          <select name="locale" defaultValue={f.locale ?? ""} className={cn(input, "sm:w-36")} aria-label="Language">
            <option value="">Both languages</option>
            <option value="bn">Bangla</option>
            <option value="en">English</option>
          </select>
          <button className={btnGhost}>Search</button>
        </div>
      </Form>
      {rows.length === 0 ? (
        <Empty>{filtered ? "No posts match." : tab === "review" ? "Nothing waiting — all clear." : "No posts here yet."}</Empty>
      ) : (
        <Table head={["Title", "Category", "Lang", tab === "published" ? "Views" : "", tab === "review" ? "Sent" : "Updated"]}>
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-muted/40">
              <td className="px-4 py-3">
                <Link href={tab === "review" ? `${base}/${r.id}` : `${editor}/${r.id}`} className="font-semibold hover:text-primary">
                  {r.title}
                </Link>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {r.authorName ?? "—"}
                  {r.status === "published" && (
                    // The post lives on the main site (another host), so this opens a new tab.
                    <a href={`${siteConfig.url}/${r.locale}/blog/${r.categorySlug ?? "general"}/${r.slug}`} target="_blank" rel="noreferrer" className="font-semibold text-primary hover:underline">
                      View ↗
                    </a>
                  )}
                  {r.status === "review" && isAdmin && <ApproveButton id={r.id} compact />}
                </p>
              </td>
              <td className="px-4 py-3">{r.categoryName ?? <span className="text-warning">none</span>}</td>
              <td className="px-4 py-3 uppercase">{r.locale}</td>
              <td className="px-4 py-3 tabular-nums">{tab === "published" ? formatNumber(r.views, "en") : ""}</td>
              <td className="whitespace-nowrap px-4 py-3">{formatDate((tab === "review" ? r.submittedAt : r.updatedAt) ?? r.updatedAt, "en", true)}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={f.page} hasNext={hasNext} hrefFor={(p) => qs(base, { tab: tab === "review" ? undefined : tab, q: f.q, locale: f.locale, page: p })} />
    </>
  );
}
