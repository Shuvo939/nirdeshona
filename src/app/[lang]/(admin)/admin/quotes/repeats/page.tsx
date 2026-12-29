import { notFound } from "next/navigation";

import { KeepOne } from "@/components/admin/quotes/forms";
import { AdminHeader, AdminTabs, Badge, Card, Empty } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { repeatedQuotes } from "@/lib/quotes/admin";

export const metadata = { title: "Repeated quotes" };

export default async function QuoteRepeats({ params }: PageProps<"/[lang]/admin/quotes/repeats">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const base = `/${lang}/admin/quotes`;
  const groups = await repeatedQuotes();
  return (
    <>
      <AdminHeader title="Repeated quotes" text="The same words twice, or nearly. The one you keep gets the reactions, saves and collections of the others; those go to the Trash." tabs={<AdminTabs label="Import and repeats" items={[{ href: `${base}/import`, label: "Import", active: false }, { href: `${base}/repeats`, label: "Repeats", active: true }]} />} />
      {groups.length === 0 ? <Empty>No quote is here twice.</Empty> : (
        <ul className="flex flex-col gap-4">
          {groups.slice(0, 50).map((g) => (
            <li key={g.items[0].id}>
              <Card>
                <p className="mb-3 text-sm font-semibold text-muted-foreground">{g.same ? "The same words" : "Nearly the same words"}</p>
                <ul className="flex flex-col divide-y divide-border">
                  {g.items.map((q) => (
                    <li key={q.id} className="flex flex-col gap-2 py-3 text-sm first:pt-0 last:pb-0">
                      <p>“{q.text}”</p>
                      <p className="text-muted-foreground">— {q.author}{q.source && `, ${q.source}`} <Badge value={q.status} /> {q.sourceState === "checked" && <Badge value="verified">source checked</Badge>} · {q.likes} reactions, {q.saves} saves</p>
                      <div className="flex flex-wrap items-center gap-3"><KeepOne keep={q.id} others={g.items.filter((x) => x.id !== q.id).map((x) => x.id)} /><Link href={`${base}?edit=${q.id}`} className="font-semibold text-primary">Edit</Link></div>
                    </li>
                  ))}
                </ul>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
