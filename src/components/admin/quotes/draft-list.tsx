"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { publishQuotes } from "@/app/actions/quotes-admin";
import { BulkList } from "@/components/admin/bulk-select";
import { Badge } from "@/components/admin/ui";
import Link from "@/components/ui/link";

type Draft = { id: string; text: string; author: string; source: string | null; sourceState: string; checkedUrl: string | null; staffNote: string | null };

/** The drafts of one page: read them, tick the good ones, publish them together. */
export function DraftList({ rows, base }: { rows: Draft[]; base: string }) {
  const router = useRouter();
  const [said, setSaid] = useState("");
  const publish = async (ids: string[]) => {
    const n = await publishQuotes(ids);
    setSaid(`${n} published.`);
    router.refresh();
  };
  return (
    <BulkList ids={rows.map((r) => r.id)} selectAllLabel="All on this page" actions={[{ label: "Publish", run: publish }]}>
      {({ selected, toggle }) => (
        <>
          <p role="status" className="mb-2 min-h-5 text-sm text-success">{said}</p>
          <ul className="grid gap-3 md:grid-cols-2">
            {rows.map((r) => (
              <li key={r.id} className="flex gap-3 rounded-2xl bg-card p-4 text-sm shadow-soft">
                <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Choose: ${r.text.slice(0, 60)}`} className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <p className="whitespace-pre-line">“{r.text}”</p>
                  <p className="text-muted-foreground">— {r.author}{r.source && `, ${r.source}`}</p>
                  {r.staffNote && <p className="rounded-xl bg-warning-soft px-3 py-2 text-warning">{r.staffNote}</p>}
                  <p className="mt-auto flex flex-wrap items-center gap-2">
                    <Badge value={r.sourceState === "checked" ? "verified" : "pending"}>{r.sourceState === "checked" ? "source checked" : "source not certain"}</Badge>
                    {r.checkedUrl && <a href={r.checkedUrl} target="_blank" rel="noreferrer" className="font-semibold text-primary">Where</a>}
                    <Link href={`${base}?edit=${r.id}`} className="ml-auto font-semibold text-primary">Edit</Link>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </BulkList>
  );
}
