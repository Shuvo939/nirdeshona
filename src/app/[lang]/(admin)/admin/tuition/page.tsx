import { notFound } from "next/navigation";

import { AdminHeader, Badge, Empty, Table } from "@/components/admin/ui";
import { TuitionHide } from "@/components/admin/tutor-decision";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { districtName } from "@/lib/tutors/places";
import { listTuitionAdmin } from "@/lib/tutors/tuition";
import { POST_STATUSES, type PostStatus } from "@/lib/tutors/tuition-rules";
import { cn } from "@/lib/utils";

export const metadata = { title: "Tuition posts" };

/** Tuition posts: look over new ones and hide anything that breaks the rules (the poster is told). */
export default async function AdminTuition({ params, searchParams }: PageProps<"/[lang]/admin/tuition">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor", `/${lang}/admin/tuition`);
  const sp = await searchParams;
  const raw = Array.isArray(sp.status) ? sp.status[0] : sp.status;
  const status: PostStatus | "all" = POST_STATUSES.find((s) => s === raw) ?? "all";
  const rows = await listTuitionAdmin(status);
  return (
    <div>
      <AdminHeader title="Tuition posts" text="Phone numbers are never shown here. Hide a post that breaks the rules — the poster gets a notification with your reason." />
      <div className="mb-4 flex flex-wrap gap-2">
        {(["all", ...POST_STATUSES] as const).map((s) => (
          <Link key={s} href={`/${lang}/admin/tuition?status=${s}`} className={cn("rounded-full px-3.5 py-1.5 text-sm font-semibold", status === s ? "bg-foreground text-background" : "bg-card text-muted-foreground hover:text-foreground")}>
            {s}
          </Link>
        ))}
      </div>
      {rows.length ? (
        <Table head={["Post", "Poster", "Salary", "Applied", "Status", "Posted", ""]}>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-border align-top">
              <td className="max-w-72 p-3">
                <Link href={`/${lang}/tuition/${r.id}`} className="font-semibold hover:underline">
                  {r.subjects.join(", ")}
                </Link>
                <div className="text-xs text-muted-foreground">
                  {r.levelSlug} · {[r.area, districtName(r.district, "en")].filter(Boolean).join(", ")}
                </div>
                {r.requirements && <div className="mt-1 line-clamp-2 text-xs">{r.requirements}</div>}
              </td>
              <td className="p-3 text-sm">
                {r.author}
                <div className="text-xs text-muted-foreground">{r.authorEmail}</div>
              </td>
              <td className="p-3 text-sm">৳{r.salary}</td>
              <td className="p-3 text-sm">{r.applications}</td>
              <td className="p-3">
                <Badge value={r.status} />
              </td>
              <td className="p-3 text-sm text-muted-foreground">{formatDate(r.createdAt, "en")}</td>
              <td className="p-3">
                <TuitionHide id={r.id} hidden={r.status === "hidden"} />
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty>No posts here.</Empty>
      )}
    </div>
  );
}
