import { notFound } from "next/navigation";

import { CsvImport } from "@/components/admin/quotes/forms";
import { AdminHeader, AdminTabs, Card } from "@/components/admin/ui";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { IMPORT_COLUMNS, IMPORT_MAX } from "@/lib/quotes/import-rules";

export const metadata = { title: "Import quotes" };

export default async function QuoteImport({ params }: PageProps<"/[lang]/admin/quotes/import">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const base = `/${lang}/admin/quotes`;
  return (
    <>
      <AdminHeader title="Import quotes" text="Many at once from a CSV file. You see every row first; all of them come in as drafts." tabs={<AdminTabs label="Import and repeats" items={[{ href: `${base}/import`, label: "Import", active: true }, { href: `${base}/repeats`, label: "Repeats", active: false }]} />} />
      <Card>
        <p className="mb-4 max-w-3xl text-sm text-muted-foreground">
          The first row names the columns: <b className="text-foreground">{IMPORT_COLUMNS.slice(0, 3).join(", ")}</b>, and if you like {IMPORT_COLUMNS.slice(3).join(", ")}. Tags are separated by |, language is bn or en, checked is yes only when somebody found the words in the
          source. At most {IMPORT_MAX} rows. A quote that is here already is left alone.
        </p>
        <CsvImport base={base} />
      </Card>
    </>
  );
}
