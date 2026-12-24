import { notFound } from "next/navigation";

import { AdminHeader, btnGhost, Empty, input, Pager, Table } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { listActivity } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export const metadata = { title: "Activity log" };

export default async function ActivityAdmin({ params, searchParams }: PageProps<"/[lang]/admin/activity">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const s = await searchParams;
  const action = sp(s, "action");
  const page = pageOf(s);
  const { rows, hasNext } = await listActivity(page, action);
  const base = `/${lang}/admin/activity`;
  return (
    <>
      <AdminHeader title="Activity log" text="Every staff action: publishing, deleting, role changes, grade overrides." />
      <form method="get" className="mb-4 flex gap-2"><input name="action" defaultValue={action} placeholder="Filter by action, e.g. article, grade, user" className={cn(input, "max-w-sm")} /><button className={btnGhost}>Filter</button></form>
      {rows.length === 0 ? <Empty>No activity yet.</Empty> : (
        <Table head={["When", "Who", "Action", "Target", "Details"]}>
          {rows.map(({ log, actor }) => (
            <tr key={log.id}>
              <td className="px-4 py-3 whitespace-nowrap text-xs">{formatDate(log.createdAt, "en", true)}</td>
              <td className="px-4 py-3">{actor ?? "system"}</td>
              <td className="px-4 py-3 font-mono text-xs">{log.action}</td>
              <td className="px-4 py-3 text-xs">{log.targetType}{log.targetId ? ` · ${log.targetId.slice(0, 8)}` : ""}</td>
              <td className="max-w-xs truncate px-4 py-3 text-xs text-muted-foreground">{log.meta ? JSON.stringify(log.meta) : ""}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={page} hasNext={hasNext} hrefFor={(p) => qs(base, { action, page: p })} />
    </>
  );
}
