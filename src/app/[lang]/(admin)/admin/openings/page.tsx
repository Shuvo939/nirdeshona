import { notFound } from "next/navigation";

import { AdminHeader, Badge, btnGhost, btnPrimary, Empty, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { dhakaToday } from "@/lib/circulars/rules";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { listOpeningsAdmin } from "@/lib/work";
import { acceptsApplications, areaLabelEn } from "@/lib/work/rules";

export const metadata = { title: "Openings" };

/** Roles listed on /work-with-us (admin). */
export default async function OpeningsAdmin({ params }: PageProps<"/[lang]/admin/openings">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "admin");
  const rows = await listOpeningsAdmin();
  const base = `/${lang}/admin/openings`;
  const today = dhakaToday();
  return (
    <>
      <AdminHeader
        title="Openings"
        text="Roles shown on /work-with-us. People can also send a general application without a role. Applications are under Applications."
        action={
          <div className="flex flex-wrap gap-2">
            <Link className={btnGhost} href={`/${lang}/admin/applications`}>
              Applications
            </Link>
            <Link className={btnGhost} href={`/${lang}/work-with-us`}>
              Public page
            </Link>
            <Link className={btnPrimary} href={`${base}/new`}>
              + New opening
            </Link>
          </div>
        }
      />
      {rows.length === 0 ? (
        <Empty>No openings yet. The public page still takes general applications.</Empty>
      ) : (
        <Table head={["Opening", "Kind", "Apply by", "Applications", "Status"]}>
          {rows.map(({ o, applications }) => (
            <tr key={o.id} className="hover:bg-muted/40">
              <td className="px-4 py-3">
                <Link href={`${base}/${o.id}`} className="font-semibold hover:text-primary">
                  {o.titleEn || o.titleBn}
                </Link>
                <p className="text-xs text-muted-foreground">{areaLabelEn(o.area)}</p>
              </td>
              <td className="px-4 py-3">{o.kind.replace("_", "-")}</td>
              <td className="whitespace-nowrap px-4 py-3">
                {o.applyUntil ? formatDate(o.applyUntil, "en") : "—"}
                {o.status === "open" && !acceptsApplications(o, today) && <p className="text-xs text-muted-foreground">deadline passed</p>}
              </td>
              <td className="px-4 py-3 tabular-nums">
                <Link href={`/${lang}/admin/applications?opening=${o.id}`} className="hover:text-primary">
                  {applications}
                </Link>
              </td>
              <td className="px-4 py-3">
                <Badge value={o.status} />
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
