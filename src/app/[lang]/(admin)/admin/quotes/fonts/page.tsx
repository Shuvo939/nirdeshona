import { notFound } from "next/navigation";

import { FontForm, FontRow } from "@/components/admin/quotes/studio-fonts";
import { AdminHeader, Card } from "@/components/admin/ui";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { allQuoteFonts, lookCounts, type LookCount } from "@/lib/quotes/studio/fonts";

export const metadata = { title: "Picture studio" };

function Counts({ title, list }: { title: string; list: LookCount[] }) {
  return (
    <Card>
      <h2 className="mb-3 font-semibold">{title}</h2>
      <ol className="max-h-80 overflow-y-auto text-sm">
        {list.map((x) => (
          <li key={x.id} className="flex justify-between gap-3 border-b border-border py-1.5 last:border-0">
            <span>{x.name}</span> <span className="tabular-nums text-muted-foreground">{x.n}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

export default async function QuoteStudioAdmin({ params }: PageProps<"/[lang]/admin/quotes/fonts">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const me = await requireRole(lang, "editor");
  const [fonts, counts] = await Promise.all([allQuoteFonts(), lookCounts()]);
  const admin = roleAtLeast(me.role, "admin");
  return (
    <>
      <AdminHeader title="Picture studio" text="Fonts for quote pictures, and which looks people really use. A font needs a licence that allows this use, and a clean test, before it can be switched on." />
      <section aria-label="People who made a picture with each" className="mb-6 grid gap-4 md:grid-cols-3">
        <Counts title="Templates, by people" list={counts.templates} />
        <Counts title="Fonts, by people" list={counts.fonts} />
        <Counts title="Backgrounds, by people" list={counts.backs} />
      </section>
      {admin && <Card className="mb-6"><h2 className="mb-3 font-semibold">New font</h2><FontForm key={fonts.length} /></Card>}
      {fonts.length > 0 && <ul className="grid gap-3 md:grid-cols-2">{fonts.map((f) => <FontRow key={f.id} f={f} />)}</ul>}
    </>
  );
}
