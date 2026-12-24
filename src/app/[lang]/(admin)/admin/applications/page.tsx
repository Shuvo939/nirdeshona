import { notFound } from "next/navigation";

import { AdminHeader, Badge, btnGhost, Empty, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { Pagination } from "@/components/ui/pagination";
import { sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { listApplications } from "@/lib/work";
import { APPLICATION_STATUSES, areaLabelEn } from "@/lib/work/rules";

export const metadata = { title: "Applications" };

const PER = 30;

/** "Work with us" applications (admin only: they hold personal data). */
export default async function ApplicationsAdmin({ params, searchParams }: PageProps<"/[lang]/admin/applications">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "admin");
  const s = await searchParams;
  const wanted = sp(s, "status") ?? "";
  const status = (APPLICATION_STATUSES as readonly string[]).includes(wanted) ? wanted : "";
  const opening = /^[0-9a-f-]{36}$/.test(sp(s, "opening") ?? "") ? sp(s, "opening")! : null;
  const page = Math.max(1, Number(sp(s, "page")) || 1);
  const { rows, total } = await listApplications({ status: status || null, openingId: opening, limit: PER, offset: (page - 1) * PER });
  const base = `/${lang}/admin/applications`;
  const qs = (x: Record<string, string | number | null>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ status: status || null, opening, ...x })) if (v != null && v !== "") u.set(k, String(v));
    const q = u.toString();
    return base + (q ? `?${q}` : "");
  };
  return (
    <>
      <AdminHeader
        title="Applications"
        text="From /work-with-us. They hold personal data: read them here, don't copy them elsewhere, and delete the ones you no longer need."
        action={
          <Link className={btnGhost} href={`/${lang}/admin/openings`}>
            Openings
          </Link>
        }
      />
      <nav className="mb-4 flex flex-wrap gap-2">
        {["", ...APPLICATION_STATUSES].map((x) => (
          <Link key={x || "all"} href={qs({ status: x || null, page: null })} className={cn(btnGhost, status === x && "bg-foreground text-background hover:bg-foreground")}>
            {x || "All"}
          </Link>
        ))}
        {opening && (
          <Link href={qs({ opening: null, page: null })} className={btnGhost}>
            Clear role filter ✕
          </Link>
        )}
      </nav>
      {rows.length === 0 ? (
        <Empty>No applications here.</Empty>
      ) : (
        <Table head={["Applicant", "For", "Received", "Status"]}>
          {rows.map(({ a, openingTitle, openingTitleBn }) => (
            <tr key={a.id} className="hover:bg-muted/40">
              <td className="px-4 py-3">
                <Link href={`${base}/${a.id}`} className="font-semibold hover:text-primary">
                  {a.name}
                </Link>
                <p className="text-xs text-muted-foreground">{a.city || "—"}</p>
              </td>
              <td className="px-4 py-3">
                {openingTitle || openingTitleBn || <span className="text-muted-foreground">General</span>}
                <p className="text-xs text-muted-foreground">{areaLabelEn(a.area)}</p>
              </td>
              <td className="whitespace-nowrap px-4 py-3">{formatDate(a.createdAt, "en")}</td>
              <td className="px-4 py-3">
                <Badge value={a.status} />
              </td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination page={page} total={total} per={PER} locale="en" hrefFor={(p) => qs({ page: p > 1 ? p : null })} />
    </>
  );
}
