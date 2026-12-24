import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { AdminHeader, Badge, Card, Empty, Table, btnPrimary } from "@/components/admin/ui";
import { requireRole } from "@/lib/auth/session";
import { docFeedbackSummary, helpSearchStats, listHelpAdmin } from "@/lib/help";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Help centre" };

/** Help centre articles, how helpful each one is, and what people search for (and don't find). */
export default async function AdminHelp({ params }: PageProps<"/[lang]/admin/help">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor", `/${lang}/admin/help`);
  const [rows, stats, docs] = await Promise.all([listHelpAdmin(), helpSearchStats(), docFeedbackSummary().catch(() => ({ pages: [], notes: [] }))]);
  const rate = (y: number, n: number) => (y + n ? `${Math.round((y / (y + n)) * 100)}% (${y + n})` : "—");
  const queries = (items: { query: string; locale: string; n: number }[]) =>
    items.length ? (
      <ul className="flex flex-col gap-1 text-sm">
        {items.map((q) => (
          <li key={q.locale + q.query} className="flex justify-between gap-3">
            <span className="truncate">
              <span className="mr-1.5 text-xs uppercase text-muted-foreground">{q.locale}</span>
              {q.query}
            </span>
            <span className="tabular-nums text-muted-foreground">{q.n}</span>
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-sm text-muted-foreground">Nothing yet.</p>
    );

  return (
    <div>
      <AdminHeader
        title="Help centre"
        text="Articles for /help and the assistant, readers' “was this helpful?” answers (help and docs) and searches. Each save keeps the previous version."
        action={
          <Link href={`/${lang}/admin/help/new`} className={btnPrimary}>
            New article
          </Link>
        }
      />
      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-2 font-semibold">Most searched (30 days)</h2>
          {queries(stats.top)}
        </Card>
        <Card>
          <h2 className="mb-2 font-semibold">Searched but not found — write these next</h2>
          {queries(stats.missing)}
        </Card>
      </div>
      {rows.length ? (
        <Table head={["Article", "Topic", "Status", "Views", "Helpful", "Version"]}>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-border">
              <td className="p-3">
                <Link href={`/${lang}/admin/help/${r.id}`} className="font-semibold hover:underline">
                  {r.title}
                </Link>
                <span className="block text-xs text-muted-foreground">
                  {r.locale} · /help/{r.slug}
                </span>
              </td>
              <td className="p-3 text-sm">{r.topic}</td>
              <td className="p-3">
                <Badge value={r.status} />
              </td>
              <td className="p-3 tabular-nums">{r.views}</td>
              <td className="p-3 tabular-nums">{rate(r.helpfulYes, r.helpfulNo)}</td>
              <td className="p-3 tabular-nums">v{r.version}</td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty>No help articles yet.</Empty>
      )}

      {/* Documentation pages (/docs): "was this helpful?" from readers; the least helpful first. */}
      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-1 font-semibold">Docs: was this helpful?</h2>
          <p className="mb-3 text-xs text-muted-foreground">Answers on /docs pages, most “no” first. Fix these pages first.</p>
          {docs.pages.length ? (
            <ul className="flex flex-col gap-1 text-sm">
              {docs.pages.map((d) => (
                <li key={d.locale + d.path} className="flex justify-between gap-3">
                  <Link href={d.path} className="truncate hover:underline">{d.path}</Link>
                  <span className="shrink-0 tabular-nums text-muted-foreground">👍 {d.yes} · 👎 {d.no}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nothing yet.</p>
          )}
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">Docs: what readers wrote</h2>
          {docs.notes.length ? (
            <ul className="flex flex-col gap-2 text-sm">
              {docs.notes.map((n, i) => (
                <li key={i} className="border-b border-border pb-2 last:border-0">
                  <span className="block">{n.note}</span>
                  <span className="text-xs text-muted-foreground">{n.path} · {n.createdAt.toISOString().slice(0, 10)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nothing yet.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
