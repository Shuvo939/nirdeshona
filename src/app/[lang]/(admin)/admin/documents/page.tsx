import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { AdminHeader, Badge, btnGhost, btnPrimary, Empty, input, Pager, Table } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { listDocumentsAdmin } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { VoiceButton } from "@/components/ui/voice-button";

export const metadata = { title: "Documents" };

export default async function DocumentsAdmin({ params, searchParams }: PageProps<"/[lang]/admin/documents">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const q = sp(s, "q");
  const page = pageOf(s);
  const { rows, hasNext } = await listDocumentsAdmin(q, page);
  const base = `/${lang}/admin/documents`;
  return (
    <>
      <AdminHeader title="Documents" text="Forms, templates and papers for /documents." action={<Link className={btnPrimary} href={`${base}/new`}>+ New document</Link>} />
      <form method="get" className="mb-4 flex gap-2"><input name="q" defaultValue={q} placeholder="Search" className={input} />
      <VoiceButton /><button className={btnGhost}>Search</button></form>
      {rows.length === 0 ? <Empty>No documents yet.</Empty> : (
        <Table head={["Title", "Category", "File", "Status", "Downloads", "Updated"]}>
          {rows.map(({ doc, categoryName }) => (
            <tr key={doc.id} className="hover:bg-muted/40">
              <td className="px-4 py-3"><Link href={`${base}/${doc.id}`} className="font-semibold hover:text-primary">{doc.titleBn}</Link><p className="text-xs text-muted-foreground">{doc.titleEn}</p></td>
              <td className="px-4 py-3">{categoryName ?? "—"}</td>
              <td className="px-4 py-3">{doc.fileKey ? doc.mime?.split("/").pop() : doc.sourceUrl ? "link" : "—"}</td>
              <td className="px-4 py-3"><Badge value={doc.status} /></td>
              <td className="px-4 py-3 tabular-nums">{doc.downloads}</td>
              <td className="px-4 py-3 whitespace-nowrap">{formatDate(doc.updatedAt, "en")}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={page} hasNext={hasNext} hrefFor={(p) => qs(base, { q, page: p })} />
    </>
  );
}
