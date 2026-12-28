"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { decideQuoteSource, importQuoteCsv, keepOneQuote, mergeQuoteAuthors, planQuoteDay, previewQuoteCsv, saveQuoteAuthor, saveQuoteTag, unplanQuoteDay } from "@/app/actions/quotes-admin";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Badge, btnGhost, btnPrimary, input, Label, Table } from "@/components/admin/ui";
import { UploadField } from "@/components/admin/upload-field";
import type { Planned } from "@/lib/quotes/admin";
import type { quoteAuthors } from "@/lib/db/schema";

type Author = typeof quoteAuthors.$inferSelect;

export function AuthorForm({ a, base }: { a?: Author; base: string }) {
  return (
    <ActionForm action={saveQuoteAuthor} redirectTo={a ? undefined : `${base}/authors/{id}`} submitLabel={a ? "Save author" : "Add author"} className="grid gap-4 sm:grid-cols-2">
      {(s) => (
        <>
          <input type="hidden" name="id" value={a?.id ?? ""} />
          <Label text="Name in Bangla" error={s?.fieldErrors?.nameBn}><input name="nameBn" defaultValue={a?.nameBn} className={input} /></Label>
          <Label text="Name in English" error={s?.fieldErrors?.nameEn}><input name="nameEn" defaultValue={a?.nameEn} className={input} /></Label>
          <Label text="Other spellings, one per line" className="sm:col-span-2"><textarea name="aliases" rows={3} defaultValue={a?.aliases.join("\n")} className={input} /></Label>
          <Label text="Who they were, in Bangla (one line)" error={s?.fieldErrors?.bioBn}><input name="bioBn" defaultValue={a?.bioBn ?? ""} className={input} /></Label>
          <Label text="Who they were, in English (one line)" error={s?.fieldErrors?.bioEn}><input name="bioEn" defaultValue={a?.bioEn ?? ""} className={input} /></Label>
          <div className="grid grid-cols-2 gap-3">
            <Label text="Born, year" hint="BC with a minus" error={s?.fieldErrors?.bornYear}><input name="bornYear" type="number" defaultValue={a?.bornYear ?? ""} className={input} /></Label>
            <Label text="Day (MM-DD)" error={s?.fieldErrors?.bornDay}><input name="bornDay" placeholder="05-07" defaultValue={a?.bornDay ?? ""} className={input} /></Label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Label text="Died, year" error={s?.fieldErrors?.diedYear}><input name="diedYear" type="number" defaultValue={a?.diedYear ?? ""} className={input} /></Label>
            <Label text="Day (MM-DD)" error={s?.fieldErrors?.diedDay}><input name="diedDay" placeholder="08-07" defaultValue={a?.diedDay ?? ""} className={input} /></Label>
          </div>
          <div className="flex flex-col gap-1 text-sm font-medium">
            Photo (only with a known licence)
            <UploadField name="photoUrl" folder="quote-authors" defaultKey={a?.photoUrl} maxSide={600} />
          </div>
          <Label text="Photographer and licence" hint="Shown under the photo" error={s?.fieldErrors?.photoCredit}><input name="photoCredit" defaultValue={a?.photoCredit ?? ""} className={input} /></Label>
          <label className="flex items-start gap-2.5 text-sm sm:col-span-2">
            <input type="checkbox" name="quiet" defaultChecked={a?.quiet} className="mt-0.5 size-4" />
            <span><b>Known for their faith or politics.</b> What people read by them teaches &quot;For you&quot; nothing.</span>
          </label>
        </>
      )}
    </ActionForm>
  );
}

const nameOf = (a: { nameBn: string; nameEn: string }) => [a.nameEn, a.nameBn].filter(Boolean).join(" · ");

/** Joins this author with another spelling of the same person. */
export function MergeAuthor({ a, all, base }: { a: Author; all: { id: string; nameBn: string; nameEn: string }[]; base: string }) {
  const [name, setName] = useState("");
  const [failed, setFailed] = useState(false);
  const router = useRouter();
  const into = all.find((x) => nameOf(x) === name && x.id !== a.id);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">If this is the same person as another author here, their quotes and followers move there and this address leads to them.</p>
      <input list="merge-into" value={name} onChange={(e) => setName(e.target.value)} placeholder="Choose the author to keep" aria-label="Author to keep" className={input} />
      <datalist id="merge-into">{all.filter((x) => x.id !== a.id).map((x) => <option key={x.id} value={nameOf(x)} />)}</datalist>
      {into && (
        <div>
          <ConfirmButton
            confirmLabel={`Move to ${into.nameEn || into.nameBn}`}
            onConfirm={async () => {
              const r = await mergeQuoteAuthors(a.id, into.id);
              if (r.ok) router.push(`${base}/authors/${into.id}`);
              else setFailed(true);
            }}
          >
            Merge
          </ConfirmButton>
        </div>
      )}
      {failed && <p className="text-sm text-danger">These two could not be merged.</p>}
    </div>
  );
}

export function TagForm({ t }: { t?: { slug: string; nameBn: string; nameEn: string } }) {
  return (
    <ActionForm action={saveQuoteTag} submitLabel={t ? "Save" : "Add tag"} className="grid gap-3 sm:grid-cols-3">
      {(s) => (
        <>
          <Label text="In English" error={s?.fieldErrors?.nameEn}><input name="nameEn" required defaultValue={t?.nameEn} className={input} /></Label>
          <Label text="In Bangla" error={s?.fieldErrors?.nameBn}><input name="nameBn" required defaultValue={t?.nameBn} className={input} /></Label>
          <Label text="Address" hint={t ? "Can't be changed" : "Small English letters"} error={s?.fieldErrors?.slug}><input name="slug" required readOnly={!!t} defaultValue={t?.slug} className={input} /></Label>
        </>
      )}
    </ActionForm>
  );
}

const STATE = { new: ["open", "New"], same: ["draft", "Already here"], error: ["failed", "Can't be added"] } as const;

/** Choose a file, look at every row, then add the new ones as drafts. */
export function CsvImport({ base }: { base: string }) {
  const [csv, setCsv] = useState("");
  const [plan, setPlan] = useState<{ rows: Planned[]; problem: string | null } | null>(null);
  const [done, setDone] = useState<Awaited<ReturnType<typeof importQuoteCsv>> | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const go = (f: () => Promise<void>) => start(() => (setFailed(false), f().catch(() => setFailed(true))));
  const look = (text: string) => go(async () => (setCsv(text), setDone(null), setPlan(await previewQuoteCsv(text))));
  const fresh = plan?.rows.filter((r) => r.state === "new").length ?? 0;
  return (
    <div className="flex flex-col gap-4">
      <input type="file" accept=".csv,text/csv" aria-label="CSV file" className={input} onChange={async (e) => {
        const f = e.target.files?.[0];
        if (f) look(await f.text());
      }} />
      {pending && <p role="status" className="text-sm text-muted-foreground">Working…</p>}
      {(failed || plan?.problem || done?.problem) && <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{plan?.problem ?? done?.problem ?? "That didn't work. Try again."}</p>}
      {done && !done.problem && (
        <p role="status" className="rounded-xl bg-success-soft p-3 text-sm text-success">
          {done.added} added as drafts, {done.same} were here already, {done.errors} could not be added.
        </p>
      )}
      {plan && !plan.problem && !done && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" disabled={pending || !fresh} className={btnPrimary} onClick={() => go(async () => (setDone(await importQuoteCsv(csv)), router.refresh()))}>
              Add {fresh} as drafts
            </button>
            <span className="text-sm text-muted-foreground">Nothing is written before you press this. {plan.rows.length} rows read.</span>
          </div>
          <Table head={["Row", "Quote", "Author", "Source", ""]}>
            {plan.rows.map((r) => (
              <tr key={r.line} className={r.state === "new" ? undefined : "opacity-60"}>
                <td className="px-4 py-3 tabular-nums">{r.line}</td>
                <td className="max-w-sm px-4 py-3">{r.text}</td>
                <td className="px-4 py-3">{r.author}{r.state === "new" && r.newAuthor && <span className="block text-xs text-warning">new author</span>}</td>
                <td className="px-4 py-3">{r.source ?? "—"}{r.checked && <span className="block text-xs text-success">checked</span>}</td>
                <td className="px-4 py-3"><Badge value={STATE[r.state][0]}>{STATE[r.state][1]}</Badge>{r.error && <span className="mt-1 block text-xs text-danger">{r.error}</span>}{r.unknown.length > 0 && <span className="mt-1 block text-xs text-warning">Left out, not known: {r.unknown.join(", ")}</span>}</td>
              </tr>
            ))}
          </Table>
        </>
      )}
      {done && <a href={`${base}?status=draft`} className={btnGhost}>See the drafts</a>}
    </div>
  );
}

/** Of quotes that are the same, this one stays. */
export function KeepOne({ keep, others }: { keep: string; others: string[] }) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  return (
    <span className="flex flex-wrap items-center gap-2">
      <ConfirmButton className={btnGhost} confirmLabel="Keep only this one" onConfirm={async () => {
        for (const o of others) if (!(await keepOneQuote(o, keep)).ok) setFailed(true);
        router.refresh();
      }}>Keep this one</ConfirmButton>
      {failed && <span className="text-sm text-danger">Not all could be joined.</span>}
    </span>
  );
}

export function DayForm({ quoteId, locale, min }: { quoteId: string; locale: string; min: string }) {
  return (
    <ActionForm action={planQuoteDay} submitLabel="Set for this day" className="flex flex-wrap items-end gap-3">
      {(s) => (
        <>
          <input type="hidden" name="quoteId" value={quoteId} />
          <Label text="Day" error={s?.fieldErrors?.day}><input type="date" name="day" min={min} required className={input} /></Label>
          <Label text="Readers in"><select name="locale" defaultValue={locale} className={input}><option value="bn">Bangla</option><option value="en">English</option></select></Label>
        </>
      )}
    </ActionForm>
  );
}

export function Unplan({ day, locale }: { day: string; locale: string }) {
  const router = useRouter();
  return <ConfirmButton className={btnGhost} confirmLabel="Yes, take it off" onConfirm={async () => (await unplanQuoteDay(day, locale), router.refresh())}>Take off</ConfirmButton>;
}

export function SourceForm({ q }: { q: { id: string; source: string | null; checkedUrl: string | null; staffNote: string | null } }) {
  return (
    <ActionForm action={decideQuoteSource} submitLabel="Checked: it is there" className="grid gap-3 sm:grid-cols-2"
      extraButtons={<button type="submit" name="keep" value="1" className={btnGhost}>Still not certain, save the note</button>}>
      {(s) => (
        <>
          <input type="hidden" name="id" value={q.id} />
          <Label text="Source (book, poem, speech, year)" error={s?.fieldErrors?.source}><input name="source" defaultValue={q.source ?? ""} className={input} /></Label>
          <Label text="Page where you saw it" error={s?.fieldErrors?.checkedUrl}><input name="checkedUrl" type="url" placeholder="https://" defaultValue={q.checkedUrl ?? ""} className={input} /></Label>
          <Label text="Note for staff" className="sm:col-span-2"><input name="staffNote" defaultValue={q.staffNote ?? ""} className={input} /></Label>
        </>
      )}
    </ActionForm>
  );
}
