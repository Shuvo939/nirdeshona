import { notFound } from "next/navigation";

import { AdminHeader, AdminTabs, Badge, btnGhost, btnPrimary, Empty, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { dhakaToday } from "@/lib/circulars/rules";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { listNoticesAdmin } from "@/lib/notices";
import { bannerShows } from "@/lib/notices/rules";

export const metadata = { title: "Notices" };

const STATUSES = ["", "published", "draft", "archived"] as const;

/** Site notices (editor+): /notices, and optionally the strip at the top of every page. */
export default async function NoticesAdmin({ params, searchParams }: PageProps<"/[lang]/admin/notices">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const wanted = sp(s, "status") ?? "";
  const status = (STATUSES as readonly string[]).includes(wanted) ? wanted : "";
  const rows = await listNoticesAdmin(status || null);
  const base = `/${lang}/admin/notices`;
  const today = dhakaToday();
  return (
    <>
      <AdminHeader
        title="Notices"
        text="Official announcements at /notices. Tick “Show as the strip” to put one at the top of every page (the newest such notice shows; readers can close it). Special days use their own page."
        tabs={<AdminTabs label="Status" items={STATUSES.map((x) => ({ href: x ? `${base}?status=${x}` : base, label: x ? x[0]!.toUpperCase() + x.slice(1).replace("_", " ") : "All", active: status === x }))} />}
        action={
          <div className="flex flex-wrap gap-2">
            <Link className={btnGhost} href={`/${lang}/notices`}>
              Public page
            </Link>
            <Link className={btnPrimary} href={`${base}/new`}>
              + New notice
            </Link>
          </div>
        }
      />
      {rows.length === 0 ? (
        <Empty>No notices yet.</Empty>
      ) : (
        <Table head={["Notice", "Kind", "Published", "Strip", "Status"]}>
          {rows.map((n) => (
            <tr key={n.id} className="hover:bg-muted/40">
              <td className="px-4 py-3">
                <Link href={`${base}/${n.id}`} className="font-semibold hover:text-primary">
                  {n.titleBn}
                </Link>
                {n.pinned && <p className="text-xs text-muted-foreground">Pinned</p>}
              </td>
              <td className="px-4 py-3">{n.kind}</td>
              <td className="whitespace-nowrap px-4 py-3">{n.publishedAt ? formatDate(n.publishedAt, "en") : "—"}</td>
              <td className="whitespace-nowrap px-4 py-3">
                {n.banner ? (bannerShows(n, today) ? "On" : "Ended") : "—"}
                {n.banner && n.bannerUntil && <p className="text-xs text-muted-foreground">until {formatDate(n.bannerUntil, "en")}</p>}
              </td>
              <td className="px-4 py-3">
                <Badge value={n.status} />
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
