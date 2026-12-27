"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { discardBehaviour, draftFromVersion, publishBehaviour, saveBehaviourDraft, saveDishaSettings } from "@/app/actions/disha-control";
import { ActionForm } from "@/components/admin/action-form";
import { btnGhost, btnPrimary, input, Label } from "@/components/admin/ui";
import { History, Send } from "@/components/icons";
import { useConfirm } from "@/components/ui/confirm";
import { KEEP_DAYS, LENGTHS, PAGE_KINDS, PAGE_NAMES, TONES, type Behaviour, type DishaSettings } from "@/lib/help/behaviour-rules";

function Pair({ name, text, hint, value, rows = 2, max = 400, error }: { name: string; text: string; hint?: string; value: { bn: string; en: string }; rows?: number; max?: number; error?: string }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{text}</legend>
      <div className="mt-1 grid gap-2 sm:grid-cols-2">
        <textarea name={`${name}_bn`} aria-label={`${text}, Bangla`} placeholder="Bangla" lang="bn" defaultValue={value.bn} rows={rows} maxLength={max} className={input} />
        <textarea name={`${name}_en`} aria-label={`${text}, English`} placeholder="English" lang="en" defaultValue={value.en} rows={rows} maxLength={max} className={input} />
      </div>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </fieldset>
  );
}

export function BehaviourForm({ value, note }: { value: Behaviour; note: string | null }) {
  const own = PAGE_KINDS.filter((k) => value.starters[k]);
  return (
    <ActionForm action={saveBehaviourDraft} submitLabel="Save as draft">
      {(s) => (
        <>
          <Pair name="greeting" text="Greeting" value={value.greeting} hint="The first message of an empty chat. {name} becomes the reader's first name. Empty: the built-in greeting." error={s?.fieldErrors?.greeting} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Label text="Way of speaking">
              <select name="tone" defaultValue={value.tone} className={input}>
                {Object.entries(TONES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Label>
            <Label text="Length of AI answers">
              <select name="length" defaultValue={value.length} className={input}>
                {Object.entries(LENGTHS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Label>
          </div>
          <Label text="Extra instructions to the AI" hint="Plain words, like “Say শিক্ষার্থী, not ছাত্র”. These shape new AI answers; answers Disha already keeps stay as they are." error={s?.fieldErrors?.extra}>
            <textarea name="extra" defaultValue={value.extra} rows={4} maxLength={1500} className={input} />
          </Label>
          <Label text="Topics Disha doesn't talk about" hint="One word or phrase on each line. A question with a word that begins like it gets the reply below, without AI." error={s?.fieldErrors?.banned}>
            <textarea name="banned" defaultValue={value.banned.join("\n")} rows={3} className={input} />
          </Label>
          <Pair name="banned" text="Reply for those topics" value={value.bannedReply} hint="Empty: a polite built-in line." error={s?.fieldErrors?.bannedReply} />
          <Label text="Always pass to a person" hint="One word or phrase on each line, like “refund”. The reader gets the form to our team." error={s?.fieldErrors?.handoff}>
            <textarea name="handoff" defaultValue={value.handoff.join("\n")} rows={3} className={input} />
          </Label>
          <fieldset>
            <legend className="text-sm font-medium">First questions by page</legend>
            <p className="mt-0.5 text-xs text-muted-foreground">Up to four each, one on each line. They come before the ones Disha picks for the reader.</p>
            <div className="mt-2 divide-y divide-border rounded-2xl border border-border">
              {PAGE_KINDS.map((k) => (
                <details key={k} open={own.includes(k)} className="px-4 py-2.5">
                  <summary className="cursor-pointer text-sm font-medium">{PAGE_NAMES[k]}</summary>
                  <div className="mt-2 grid gap-2 pb-1 sm:grid-cols-2">
                    <textarea name={`s_${k}_bn`} aria-label={`${PAGE_NAMES[k]}, Bangla`} placeholder="Bangla" lang="bn" defaultValue={value.starters[k]?.bn.join("\n")} rows={3} className={input} />
                    <textarea name={`s_${k}_en`} aria-label={`${PAGE_NAMES[k]}, English`} placeholder="English" lang="en" defaultValue={value.starters[k]?.en.join("\n")} rows={3} className={input} />
                  </div>
                </details>
              ))}
            </div>
            {s?.fieldErrors?.starters && <p className="mt-1 text-xs text-danger">Each question needs 3 to 120 letters, at most four for a page.</p>}
          </fieldset>
          <Label text="What changed" hint="For the list of versions.">
            <input name="note" defaultValue={note ?? ""} maxLength={200} className={input} />
          </Label>
        </>
      )}
    </ActionForm>
  );
}

export function PublishBehaviour({ tested, failed, changed }: { tested: boolean; failed: number; changed: number }) {
  const router = useRouter();
  const [confirm, dialog] = useConfirm("en");
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      {dialog}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={btnPrimary}
          disabled={!tested || busy}
          onClick={async () => {
            const text = failed ? `${failed} saved question${failed === 1 ? " is" : "s are"} answered wrongly with this draft. Publish it anyway? Every reader gets it within a minute.` : `Every saved question is answered as it should be${changed ? `, ${changed} differently from before` : ""}. Every reader gets it within a minute. You can bring any earlier version back.`;
            if (!(await confirm({ title: "Publish this behaviour?", text, confirmLabel: "Publish", icon: <Send className="size-5" /> }))) return;
            start(async () => {
              const r = await publishBehaviour().catch(() => ({ error: "Failed. Try again." }));
              setError(r.error ?? null);
              router.refresh();
            });
          }}
        >
          {busy ? "Publishing…" : "Publish"}
        </button>
        <button
          type="button"
          className={btnGhost}
          disabled={busy}
          onClick={async () => {
            if (!(await confirm({ title: "Drop this draft?", text: "What is live now stays live. The draft can't be brought back.", confirmLabel: "Drop draft" }))) return;
            start(async () => {
              await discardBehaviour().catch(() => null);
              router.refresh();
            });
          }}
        >
          Drop draft
        </button>
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}

export function RestoreVersion({ version, hasDraft }: { version: number; hasDraft: boolean }) {
  const router = useRouter();
  const [confirm, dialog] = useConfirm("en");
  const [busy, start] = useTransition();
  return (
    <>
      {dialog}
      <button
        type="button"
        className={btnGhost}
        disabled={busy}
        onClick={async () => {
          if (hasDraft && !(await confirm({ title: "Replace the draft?", text: "The draft you have now is replaced by this version. What is live doesn't change until you publish.", confirmLabel: "Replace", icon: <History className="size-5" /> }))) return;
          start(async () => {
            await draftFromVersion(version).catch(() => null);
            router.refresh();
          });
        }}
      >
        {busy ? "Opening…" : "Open as draft"}
      </button>
    </>
  );
}

export function DishaSettingsForm({ value }: { value: DishaSettings }) {
  const box = "flex items-start gap-2.5 text-sm";
  return (
    <ActionForm action={saveDishaSettings} submitLabel="Save settings" className="flex flex-col gap-5">
      {(s) => (
        <>
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">On or off</h2>
            <label className={box}>
              <input type="checkbox" name="on" defaultChecked={value.on} className="mt-1" />
              <span>
                <span className="font-medium">Disha answers</span>
                <span className="block text-xs text-muted-foreground">Turn off in an emergency. Readers get the message below and the form to our team; no AI is asked.</span>
              </span>
            </label>
            <Pair name="off" text="Message while it is off" value={value.offMessage} hint="Empty: a short built-in message." error={s?.fieldErrors?.offMessage} />
            <label className={box}>
              <input type="checkbox" name="guests" defaultChecked={value.guests} className="mt-1" />
              <span>
                <span className="font-medium">Guests may ask</span>
                <span className="block text-xs text-muted-foreground">Off: a reader who isn&apos;t signed in is asked to log in first.</span>
              </span>
            </label>
          </section>
          <fieldset>
            <legend className="font-semibold">Pages where Disha answers</legend>
            <p className="mt-0.5 text-xs text-muted-foreground">On the others the chat opens and says it isn&apos;t available there. During an exam it is always closed.</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {PAGE_KINDS.map((k) => (
                <label key={k} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name={`page_${k}`} defaultChecked={!value.hidden.includes(k)} /> {PAGE_NAMES[k]}
                </label>
              ))}
            </div>
          </fieldset>
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">Announcement</h2>
            <Pair name="notice" text="Shown on top of an empty chat" value={value.notice} max={200} error={s?.fieldErrors?.notice} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Label text="Opens" hint="An address on this site, like /exams. May be empty.">
                <input name="notice_href" defaultValue={value.notice.href} maxLength={200} className={input} />
              </Label>
              <Label text="Last day" hint="Empty: until you clear it.">
                <input name="notice_until" type="date" defaultValue={value.notice.until} className={input} />
              </Label>
            </div>
          </section>
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">Knowledge and records</h2>
            <Label text="New answers written by AI">
              <select name="learn" defaultValue={value.learn} className={input}>
                <option value="now">Used for everyone at once (two &ldquo;not helpful&rdquo; hide one)</option>
                <option value="approve">Wait in Knowledge until an editor approves them</option>
              </select>
            </Label>
            <Label text="Keep questions and settled reports for (days)" hint={`${KEEP_DAYS.min} to ${KEEP_DAYS.max}. The privacy policy says 180; change it there too if you go above.`} error={s?.fieldErrors?.keepDays}>
              <input name="keepDays" type="number" min={KEEP_DAYS.min} max={KEEP_DAYS.max} defaultValue={value.keepDays} className={input} />
            </Label>
            <label className={box}>
              <input type="checkbox" name="weekly" defaultChecked={value.weekly} className="mt-1" />
              <span className="font-medium">Send super admins a summary every Friday morning</span>
            </label>
          </section>
        </>
      )}
    </ActionForm>
  );
}
