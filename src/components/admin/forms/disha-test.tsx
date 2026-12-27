"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import ReactMarkdown from "react-markdown";

import { finishRunAction, runOneAction, saveTestAction, startRunAction, trashTestAction, tryDishaAction } from "@/app/actions/disha-control";
import { ActionForm } from "@/components/admin/action-form";
import { btnGhost, btnPrimary, input, Label } from "@/components/admin/ui";
import { Loader2, Trash2 } from "@/components/icons";
import { useConfirm } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import type { Tried } from "@/lib/help/tests";

const AS = { guest: "A guest", free: "A new member, Free", pro: "A new member, Pro" } as const;
type As = keyof typeof AS;

/** Ask Disha as someone else and see where the answer came from. */
export function TryDisha({ owner, hasDraft, sources, lang }: { owner: boolean; hasDraft: boolean; sources: Record<string, string>; lang: string }) {
  const [q, setQ] = useState({ question: "", locale: "bn" as "bn" | "en", as: "guest" as As, path: "/", draft: false, withAi: false });
  const [got, setGot] = useState<{ for: string; a: Tried } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const set = (v: Partial<typeof q>) => setQ((x) => ({ ...x, ...v }));
  const ask = () =>
    start(async () => {
      setError(null);
      const r = await tryDishaAction(q).catch(() => ({ error: "Couldn't reach the server. Try again." }) as { answer?: Tried; error?: string });
      if (r.answer) setGot({ for: q.question, a: r.answer });
      else setError(r.error ?? "Failed.");
    });
  const a = got?.a;
  const entry = a?.sourceId?.startsWith("learned:") ? `/${lang}/admin/disha/knowledge/${a.sourceId.slice(8)}` : a?.sourceId?.startsWith("help:") ? `/${lang}/admin/help` : null;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          ask();
        }}
      >
        <Label text="Question">
          <textarea value={q.question} onChange={(e) => set({ question: e.target.value })} rows={3} required maxLength={1000} className={input} />
        </Label>
        <div className="grid gap-3 sm:grid-cols-2">
          <Label text="Asked by" hint="A made-up account with nothing in it yet.">
            <select value={q.as} onChange={(e) => set({ as: e.target.value as As })} className={input}>
              {Object.entries(AS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Label>
          <Label text="Site language">
            <select value={q.locale} onChange={(e) => set({ locale: e.target.value as "bn" | "en" })} className={input}>
              <option value="bn">Bangla</option>
              <option value="en">English</option>
            </select>
          </Label>
        </div>
        <Label text="On this page" hint="An address on the site, like /pricing or a lesson.">
          <input value={q.path} onChange={(e) => set({ path: e.target.value })} className={input} />
        </Label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={q.withAi} onChange={(e) => set({ withAi: e.target.checked })} /> Really ask the AI when nothing else answers (costs a little)
        </label>
        {owner && hasDraft && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={q.draft} onChange={(e) => set({ draft: e.target.checked })} /> Use the draft behaviour
          </label>
        )}
        {error && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
        <div>
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? "Asking…" : "Ask Disha"}
          </button>
        </div>
      </form>
      <div className="min-w-0 rounded-2xl bg-muted/60 p-4" aria-live="polite">
        {!a ? (
          <p className="text-sm text-muted-foreground">The answer appears here, with where it came from. Nothing asked here is counted, kept or charged.</p>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">{got.for}</p>
            <div className="chat-md mt-1 break-words text-[15px] [&_a]:underline [&_li]:ml-5 [&_ol]:list-decimal [&_p]:my-1.5 [&_table]:block [&_table]:overflow-x-auto [&_ul]:list-disc">
              <ReactMarkdown>{a.text || (a.error ? `No answer: ${a.error}` : "(no text)")}</ReactMarkdown>
            </div>
            {a.cards.length > 0 && <p className="mt-2 text-sm text-muted-foreground">With links to: {a.cards.map((c) => c.title).join(", ")}</p>}
            <dl className="mt-3 grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1.5 border-t border-border pt-3 text-sm" data-tried={a.group ?? a.source}>
              <dt className="text-muted-foreground">Came from</dt>
              <dd className="font-semibold">
                {(a.group && sources[a.group]) ?? a.source}
                {a.sourceId &&
                  (entry ? (
                    <Link href={entry} className="ml-2 font-normal underline">
                      open it
                    </Link>
                  ) : (
                    <span className="ml-2 font-normal text-muted-foreground">{a.sourceId}</span>
                  ))}
              </dd>
              {a.why && (
                <>
                  <dt className="text-muted-foreground">Why</dt>
                  <dd>{a.why}</dd>
                </>
              )}
              <dt className="text-muted-foreground">Took</dt>
              <dd className="tabular-nums">{(a.ms / 1000).toFixed(1)} s</dd>
              {owner && (
                <>
                  <dt className="text-muted-foreground">Cost, about</dt>
                  <dd className="tabular-nums">{a.usd ? `$${a.usd.toFixed(5)}` : "nothing"}</dd>
                </>
              )}
              {a.model && a.model !== "not asked" && (
                <>
                  <dt className="text-muted-foreground">Model</dt>
                  <dd>
                    {a.model}
                    {a.version && `, ${a.version}`}
                  </dd>
                </>
              )}
              {(a.login || a.handoff) && (
                <>
                  <dt className="text-muted-foreground">Also shows</dt>
                  <dd>{a.login ? "a log in button" : "the form to our team"}</dd>
                </>
              )}
              {a.suggestions.length > 0 && (
                <>
                  <dt className="text-muted-foreground">Offers next</dt>
                  <dd>{a.suggestions.join(" / ")}</dd>
                </>
              )}
            </dl>
          </>
        )}
      </div>
    </div>
  );
}

export function SaveTestForm({ sources }: { sources: Record<string, string> }) {
  const [n, setN] = useState(0);
  return (
    <ActionForm
      key={n}
      action={async (s, f) => {
        const r = await saveTestAction(s, f);
        if (r?.ok) setN((x) => x + 1);
        return r;
      }}
      submitLabel="Save question"
    >
      {(s) => (
        <>
          <Label text="Question" error={s?.fieldErrors?.question}>
            <input name="question" required maxLength={300} className={input} />
          </Label>
          <div className="grid grid-cols-2 gap-3">
            <Label text="Language">
              <select name="locale" className={input}>
                <option value="bn">Bangla</option>
                <option value="en">English</option>
              </select>
            </Label>
            <Label text="Asked by">
              <select name="as" className={input}>
                {Object.entries(AS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Label>
          </div>
          <Label text="On this page" error={s?.fieldErrors?.path}>
            <input name="path" defaultValue="/" className={input} />
          </Label>
          <Label text="Should be answered from">
            <select name="expect" className={input}>
              <option value="">Anywhere, as long as there is an answer</option>
              {Object.entries(sources).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Label>
          <Label text="The answer must contain" hint="Words or numbers, with commas between. Leave empty if any wording is fine.">
            <input name="includes" maxLength={500} className={input} />
          </Label>
        </>
      )}
    </ActionForm>
  );
}

/** Run every saved question, one after another, with progress. */
export function RunTests({ count, owner, hasDraft, draftOnly = false, href }: { count: number; owner: boolean; hasDraft: boolean; draftOnly?: boolean; href: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState(draftOnly);
  const [withAi, setWithAi] = useState(false);
  const [at, setAt] = useState<{ done: number; of: number; wrong: number; now: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = async () => {
    setError(null);
    setAt({ done: 0, of: count, wrong: 0, now: "" });
    try {
      const r = await startRunAction({ draft, withAi });
      if (!r.run || !r.tests) throw new Error(r.error ?? "Couldn't start.");
      let wrong = 0;
      for (const [i, t] of r.tests.entries()) {
        setAt({ done: i, of: r.tests.length, wrong, now: t.question });
        // One more try: a dropped connection must not spoil the run.
        const one = await runOneAction(r.run, t.id).catch(() => runOneAction(r.run!, t.id));
        if (one.ok === false) wrong++;
      }
      if (!(await finishRunAction(r.run)).ok) throw new Error("The run stopped before the end. Run it again.");
      if (draftOnly) router.refresh();
      else router.push(`${href}?run=${r.run}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed.");
    }
    setAt(null);
  };
  return (
    <div className="flex flex-col gap-3">
      {!draftOnly && owner && hasDraft && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={draft} onChange={(e) => setDraft(e.target.checked)} disabled={!!at} /> With the draft behaviour
        </label>
      )}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={withAi} onChange={(e) => setWithAi(e.target.checked)} disabled={!!at} /> Really ask the AI (a few cents at most)
      </label>
      <div>
        <button type="button" onClick={() => void run()} disabled={!!at || !count} className={btnPrimary}>
          {at ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" /> {at.done} of {at.of}
            </span>
          ) : (
            `Run ${count} saved question${count === 1 ? "" : "s"}`
          )}
        </button>
      </div>
      {at && (
        <div role="status">
          <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full bg-foreground transition-[width]" style={{ width: `${(at.done / at.of) * 100}%` }} />
          </span>
          <p className="mt-1.5 truncate text-xs text-muted-foreground">
            {at.now}
            {at.wrong > 0 && `. ${at.wrong} wrong so far`}
          </p>
        </div>
      )}
      {error && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
    </div>
  );
}

export function TrashTest({ id, question }: { id: string; question: string }) {
  const router = useRouter();
  const [confirm, dialog] = useConfirm("en");
  const [busy, start] = useTransition();
  return (
    <>
      {dialog}
      <button
        type="button"
        disabled={busy}
        aria-label={`Delete: ${question}`}
        className={`${btnGhost} shrink-0 px-2.5!`}
        onClick={async () => {
          if (!(await confirm({ title: "Delete this question?", text: `${question}\n\nIt goes to Trash, where you can bring it back for 30 days.`, confirmLabel: "Delete" }))) return;
          start(async () => {
            await trashTestAction(id).catch(() => null);
            router.refresh();
          });
        }}
      >
        <Trash2 className="size-4" />
      </button>
    </>
  );
}
