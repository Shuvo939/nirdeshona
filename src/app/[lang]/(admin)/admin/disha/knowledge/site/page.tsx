import { notFound } from "next/navigation";

import { MatchButton } from "@/components/admin/match-button";
import { AdminHeader, btnGhost, Numbers, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { registryStatus } from "@/lib/registry/status";

export const metadata = { title: "What Disha knows" };

const time = (d: Date | null) => (d ? d.toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "Not yet");

/** Every kind of content on the site: how much there is, how much Disha knows, when it was last matched (lib/registry). */
export default async function WhatDishaKnows({ params }: PageProps<"/[lang]/admin/disha/knowledge/site">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const rows = await registryStatus();
  const n = (v: number) => formatNumber(v, "en");
  const sum = (f: (r: (typeof rows)[number]) => number) => n(rows.reduce((a, r) => a + f(r), 0));
  return (
    <>
      <AdminHeader
        title="What Disha knows"
        text="Everything on the site Disha can find and link to. It keeps itself in step: a change is known in a minute or two, and everything is compared once a day."
        action={
          <div className="flex flex-wrap gap-2">
            <Link href={`/${lang}/admin/disha/knowledge`} className={btnGhost}>
              Learned answers
            </Link>
            <MatchButton label="Match everything" className={btnGhost} />
          </div>
        }
      />
      <Numbers
        items={[
          { label: "Things known", value: sum((r) => r.known) },
          { label: "Kinds of content", value: n(rows.length) },
          { label: "Changes waiting", value: sum((r) => r.waiting) },
          { label: "Kinds with a problem", value: sum((r) => (r.problem ? 1 : 0)) },
        ]}
      />
      <Table head={["Content", "On the site", "Known", "Last matched", "Last change", "State", ""]}>
        {rows.map((r) => (
          <tr key={r.kind}>
            <td className="px-4 py-3">
              <p className="font-semibold">{r.label}</p>
              <p className="max-w-md text-xs text-muted-foreground">{r.who}</p>
            </td>
            <td className="px-4 py-3 tabular-nums">{r.total === null ? "Not counted yet" : n(r.total)}</td>
            <td className="px-4 py-3 tabular-nums">{n(r.known)}</td>
            <td className="whitespace-nowrap px-4 py-3">{time(r.matchedAt)}</td>
            <td className="whitespace-nowrap px-4 py-3">{time(r.changedAt)}</td>
            <td className="px-4 py-3">{r.problem ? <span className="text-danger">{r.problem}</span> : r.waiting ? `${n(r.waiting)} waiting` : r.inCode ? "In step (changes with a release)" : "In step"}</td>
            <td className="px-4 py-3">
              <MatchButton kind={r.kind} className="whitespace-nowrap rounded-full bg-muted px-3 py-1.5 text-xs font-semibold hover:bg-muted/70" />
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
