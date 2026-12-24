import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { AdminHeader, Empty, Table } from "@/components/admin/ui";
import { requireRole } from "@/lib/auth/session";
import { blogPostsAdmin } from "@/lib/blog/queries";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export const metadata = { title: "Blog review" };

const TABS = [
  ["review", "Waiting for review"],
  ["published", "Published"],
  ["draft", "Drafts"],
] as const;

/** Blog posts by status. Writers' posts wait under "Waiting for review", oldest first. */
export default async function BlogAdmin({ params, searchParams }: PageProps<"/[lang]/admin/blog">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const tab = TABS.find(([k]) => k === s.tab)?.[0] ?? "review";
  const rows = await blogPostsAdmin(tab);
  const base = `/${lang}/admin/blog`;

  return (
    <>
      <AdminHeader
        title="Blog review"
        text="Read each submitted post, file it under the right category, then publish it or send it back with a note."
        action={
          <Link href={`/${lang}/dashboard/studio/writing/new`} className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
            + Write a post
          </Link>
        }
      />
      <nav className="mb-4 flex flex-wrap gap-2">
        {TABS.map(([k, label]) => (
          <Link key={k} href={`${base}?tab=${k}`} className={cn("rounded-full px-4 py-1.5 text-sm font-semibold", k === tab ? "bg-foreground text-background" : "border border-border")}>
            {label}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <Empty>{tab === "review" ? "Nothing waiting — all clear." : "No posts here yet."}</Empty>
      ) : (
        <Table head={["Title", "Writer", "Category", "Lang", tab === "review" ? "Sent" : "Updated"]}>
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-muted/40">
              <td className="px-4 py-3">
                <Link href={`${base}/${r.id}`} className="font-semibold hover:text-primary">
                  {r.title}
                </Link>
              </td>
              <td className="px-4 py-3">{r.authorName ?? "—"}</td>
              <td className="px-4 py-3">{r.categoryName ?? <span className="text-warning">none</span>}</td>
              <td className="px-4 py-3 uppercase">{r.locale}</td>
              <td className="whitespace-nowrap px-4 py-3">{formatDate((tab === "review" ? r.submittedAt : r.updatedAt) ?? r.updatedAt, "en", true)}</td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
