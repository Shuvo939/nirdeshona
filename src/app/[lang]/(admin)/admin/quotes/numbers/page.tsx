import { notFound } from "next/navigation";

import { QuoteTabs } from "@/components/admin/quotes/quote-tabs";
import { AdminHeader, Card, Empty, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { formatNumber } from "@/lib/i18n/config";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { quoteNumbers } from "@/lib/quotes/admin";

export const metadata = { title: "Quote numbers" };

export default async function QuoteNumbers({ params }: PageProps<"/[lang]/admin/quotes/numbers">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const base = `/${lang}/admin/quotes`;
  const { all, topics, top, authors } = await quoteNumbers();
  const n = (v: number) => formatNumber(v, "en");
  const groups: [string, [string, number, string?][]][] = [
    ["Quotes", [["Published", all.published, "?status=published"], ["Drafts", all.drafts, "?status=draft"], ["Sent in, waiting", all.waiting, "?status=review&sent=1"], ["In Bangla", all.bn], ["In English", all.en]]],
    ["Still to do", [["Source not certain", all.published - all.checked, "/sources"], ["No topic", all.noTopic], ["No tags", all.noTags], ["No share picture", all.noPicture]]],
    ["Readers", [["Reactions", all.reactions], ["Saves", all.saves], ["Collections", all.collections], ["Follows of authors", all.follows], ["Ask for the daily quote", all.daily], ["Sent in so far", all.sent, "?sent=1"]]],
  ];
  return (
    <>
      <AdminHeader title="Quote numbers" text="Totals only; nobody's own list is shown." tabs={<QuoteTabs lang={lang} on="/numbers" />} />
      <div className="grid gap-4 md:grid-cols-3">
        {groups.map(([title, rows]) => (
          <Card key={title}>
            <h2 className="mb-2 font-semibold">{title}</h2>
            <dl className="divide-y divide-border text-sm">
              {rows.map(([label, v, to]) => (
                <div key={label} className="flex items-center justify-between gap-3 py-2.5"><dt className="text-muted-foreground">{to ? <Link href={base + to} className="hover:text-foreground hover:underline">{label}</Link> : label}</dt><dd className="font-semibold tabular-nums">{n(v)}</dd></div>
              ))}
            </dl>
          </Card>
        ))}
      </div>
      <h2 className="mb-3 mt-8 font-semibold">Readers like these most</h2>
      {top.length === 0 ? <Empty>No reactions or saves yet.</Empty> : (
        <Table head={["Quote", "Reactions", "Saves", "Comments"]}>
          {top.map((q) => (
            <tr key={q.id}><td className="px-4 py-3"><Link href={`/${lang}/quotes/${q.slug ?? "general"}/${q.id}`} className="line-clamp-2 hover:underline">{q.text}</Link><span className="text-muted-foreground">— {q.author}</span></td><td className="px-4 py-3 tabular-nums">{n(q.likes)}</td><td className="px-4 py-3 tabular-nums">{n(q.saves)}</td><td className="px-4 py-3 tabular-nums">{n(q.comments)}</td></tr>
          ))}
        </Table>
      )}
      <div className="mt-8 grid items-start gap-4 md:grid-cols-2">
        <Table head={["Author", "Quotes", "Followers"]}>
          {authors.map((a) => <tr key={a.id}><td className="px-4 py-3"><Link href={`${base}/authors/${a.id}`} className="hover:underline">{a.bn || a.en}</Link></td><td className="px-4 py-3 tabular-nums">{n(a.quotes)}</td><td className="px-4 py-3 tabular-nums">{n(a.followers)}</td></tr>)}
        </Table>
        <Table head={["Topic", "Published quotes"]}>
          {topics.map((x) => <tr key={x.name ?? "none"}><td className="px-4 py-3">{x.name ?? "No topic"}</td><td className="px-4 py-3 tabular-nums">{n(x.n)}</td></tr>)}
        </Table>
      </div>
    </>
  );
}
