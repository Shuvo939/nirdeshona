import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { reviewBlogPost } from "@/app/actions/blog";
import { DecisionForm } from "@/components/admin/decision-form";
import { AdminHeader, Badge, Card, input } from "@/components/admin/ui";
import { RichMarkdown } from "@/components/content/rich-markdown";
import { requireRole } from "@/lib/auth/session";
import { blogSection, getBlogPost } from "@/lib/blog/queries";
import { sourceLabel } from "@/lib/blog/rules";
import { formatDate, isLocale, type Locale } from "@/lib/i18n/config";
import { publicUrl } from "@/lib/storage/url";

export const metadata = { title: "Review blog post" };

/** One blog post as readers will see it, with the editor's decision. */
export default async function BlogReview({ params }: PageProps<"/[lang]/admin/blog/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  await requireRole(lang, "editor");
  const [row, blog] = await Promise.all([getBlogPost(id), blogSection()]);
  if (!row) notFound();
  const a = row.article;
  const cover = publicUrl(a.coverKey);
  const live = a.status === "published" ? `/${a.locale}/blog/${row.categorySlug ?? "general"}/${a.slug}` : null;
  const source = sourceLabel(a.sourceName, a.sourceUrl);

  return (
    <>
      <AdminHeader title="Review blog post" text={[row.authorName && `By ${row.authorName}`, a.submittedAt && `sent ${formatDate(a.submittedAt, "en", true)}`].filter(Boolean).join(" · ")} action={<Badge value={a.status} />} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card className="min-w-0">
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="mb-5 aspect-[16/9] w-full rounded-2xl object-cover" />
          )}
          <h1 lang={a.locale} className="text-2xl font-semibold leading-snug">{a.title}</h1>
          {a.excerpt && <p className="mt-2 text-muted-foreground">{a.excerpt}</p>}
          <hr className="my-5 border-border" />
          <div lang={a.locale}>
            <RichMarkdown className="prose-nd" locale={a.locale as Locale} drafts>
              {a.body}
            </RichMarkdown>
          </div>
          {source && (
            <p className="mt-6 rounded-xl bg-muted p-3 text-sm">
              Source: {a.sourceUrl ? <a href={a.sourceUrl} target="_blank" rel="noreferrer nofollow" className="font-semibold text-primary hover:underline">{source} ↗</a> : source} — the writer confirmed permission.
            </p>
          )}
        </Card>

        <div className="flex flex-col gap-4">
          {a.status === "review" ? (
            <Card>
              <DecisionForm
                action={reviewBlogPost}
                hidden={{ id: a.id }}
                noteLabel="Note to the writer (required when sending back)"
                notePlaceholder="What to change, or a word of thanks"
                choices={[
                  { value: "publish", label: "Publish", tone: "primary" },
                  { value: "return", label: "Send back", tone: "ghost" },
                ]}
              >
                <label className="flex flex-col gap-1 text-sm font-medium">
                  Category
                  <select name="categoryId" defaultValue={a.categoryId ?? ""} className={input}>
                    <option value="">— choose —</option>
                    {blog?.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameEn} · {c.nameBn}
                      </option>
                    ))}
                  </select>
                </label>
              </DecisionForm>
            </Card>
          ) : (
            <Card className="text-sm text-muted-foreground">
              {a.status === "published" ? "Published" : "Not waiting for review"}
              {a.reviewNote && <p className="mt-2 text-foreground">Last note: {a.reviewNote}</p>}
            </Card>
          )}
          <Card className="flex flex-col gap-2 text-sm">
            <p>Language: {a.locale === "en" ? "English" : "বাংলা"}</p>
            <p>Reading time: {a.readingMinutes} min</p>
            {live && (
              <a href={live} target="_blank" rel="noreferrer" className="font-semibold text-primary hover:underline">
                View on site ↗
              </a>
            )}
            <Link href={`/${lang}/admin/blog/${a.id}/edit`} className="font-semibold text-primary hover:underline">
              Open in the editor
            </Link>
          </Card>
        </div>
      </div>
    </>
  );
}
