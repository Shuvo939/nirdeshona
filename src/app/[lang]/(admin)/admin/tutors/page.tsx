import { notFound } from "next/navigation";

import { AdminHeader, Badge, Empty, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { listTutorsAdmin } from "@/lib/tutors";
import { districtName } from "@/lib/tutors/places";
import { TUTOR_STATUSES, type TutorStatus } from "@/lib/tutors/rules";
import { cn } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

export const metadata = { title: "Tutors" };

/** Tutor verification queue: pending first (oldest first), then every other status. */
export default async function AdminTutors({ params, searchParams }: PageProps<"/[lang]/admin/tutors">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor", `/${lang}/admin/tutors`);
  const sp = await searchParams;
  const raw = Array.isArray(sp.status) ? sp.status[0] : sp.status;
  const status: TutorStatus | "all" = raw === "all" ? "all" : (TUTOR_STATUSES.find((s) => s === raw) ?? "pending");
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim().slice(0, 80) || null;
  const { rows, counts } = await listTutorsAdmin(status, q);
  const tabs: (TutorStatus | "all")[] = [...TUTOR_STATUSES, "all"];

  return (
    <div>
      <AdminHeader title="Tutors" text="Check each tutor's document against their name and education before verifying. Only verified tutors are listed on /tutors." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {tabs.map((s) => (
          <Link
            key={s}
            href={`/${lang}/admin/tutors?status=${s}`}
            className={cn("rounded-full px-3.5 py-1.5 text-sm font-semibold", status === s ? "bg-foreground text-background" : "bg-card text-muted-foreground hover:text-foreground")}
          >
            {s} {s !== "all" && counts[s] ? `(${counts[s]})` : ""}
          </Link>
        ))}
        <form className="ml-auto">
          <input type="hidden" name="status" value={status} />
          <input name="q" defaultValue={q ?? ""} placeholder="Name, email or code" className="h-9 rounded-full bg-card px-4 text-sm" />
          <VoiceButton />
        </form>
      </div>
      {rows.length ? (
        <Table head={["Tutor", "Code", "Teaches", "District", "Document", "Status", "Updated"]}>
          {rows.map((r) => (
            <tr key={r.userId} className="border-t border-border">
              <td className="p-3">
                <Link href={`/${lang}/admin/tutors/${r.userId}`} className="font-semibold hover:underline">
                  {r.name}
                </Link>
                <div className="text-xs text-muted-foreground">{r.email}</div>
              </td>
              <td className="p-3 font-mono text-sm">{r.code}</td>
              <td className="max-w-56 truncate p-3 text-sm">{r.subjects.join(", ")}</td>
              <td className="p-3 text-sm">{districtName(r.district, "en")}</td>
              <td className="p-3 text-sm">{r.hasDoc ? "✓" : <span className="text-danger">missing</span>}</td>
              <td className="p-3">
                <Badge value={r.status} />
              </td>
              <td className="p-3 text-sm text-muted-foreground">{formatDate(r.updatedAt, "en")}</td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty>No tutors here.</Empty>
      )}
    </div>
  );
}
