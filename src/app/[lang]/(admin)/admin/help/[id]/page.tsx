import { notFound } from "next/navigation";
import { z } from "zod";

import { HelpArticleForm } from "@/components/admin/help-form";
import { AdminHeader, Card } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { getHelpById, HELP_TOPICS } from "@/lib/help";
import { formatDate, isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Edit help article" };

/** Create (id = "new") or edit a help article, with its versions and "not helpful" notes. */
export default async function AdminHelpEdit({ params }: PageProps<"/[lang]/admin/help/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  const me = await requireRole(lang, "editor", `/${lang}/admin/help/${id}`);
  const isNew = id === "new";
  if (!isNew && !z.uuid().safeParse(id).success) notFound();
  const data = isNew ? null : await getHelpById(id);
  if (!isNew && !data) notFound();
  const row = data?.row;

  return (
    <div>
      <AdminHeader
        title={row ? row.title : "New help article"}
        text={row ? `v${row.version} · ${row.locale} · ${row.views} views · 👍 ${row.helpfulYes} / 👎 ${row.helpfulNo}` : undefined}
        action={
          row && (
            <Link href={`/${row.locale}/help/${row.slug}`} className="text-sm font-semibold underline">
              View on site ↗
            </Link>
          )
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <Card>
          <HelpArticleForm
            lang={lang}
            topics={[...HELP_TOPICS]}
            canDelete={roleAtLeast(me.role, "admin") && !!row}
            initial={
              row
                ? { id: row.id, locale: row.locale, slug: row.slug, topic: row.topic, title: row.title, summary: row.summary ?? "", body: row.body, keywords: row.keywords.join(", "), status: row.status, sort: row.sort }
                : { id: "", locale: lang, slug: "", topic: "start", title: "", summary: "", body: "", keywords: "", status: "published", sort: 10 }
            }
          />
        </Card>
        {data && (
          <div className="flex flex-col gap-4">
            <Card>
              <h2 className="mb-2 font-semibold">Earlier versions</h2>
              {data.versions.length ? (
                <ul className="flex flex-col gap-1 text-sm">
                  {data.versions.map((v) => (
                    <li key={v.version}>
                      v{v.version} · {formatDate(v.createdAt, lang)}
                      <span className="block truncate text-xs text-muted-foreground">{v.title}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">None yet.</p>
              )}
            </Card>
            <Card>
              <h2 className="mb-2 font-semibold">Reader notes</h2>
              {data.notes.length ? (
                <ul className="flex flex-col gap-2 text-sm">
                  {data.notes.map((n, i) => (
                    <li key={i}>
                      {n.helpful ? "👍" : "👎"} {n.note}
                      <span className="block text-xs text-muted-foreground">{formatDate(n.createdAt, lang)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">None yet.</p>
              )}
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
