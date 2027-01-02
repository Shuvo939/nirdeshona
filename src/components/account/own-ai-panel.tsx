"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";

import { toast } from "@/components/community/toast";
import { Check, ChevronDown, ExternalLink, LoaderCircle, Search, Sparkles } from "@/components/icons";
import { useConfirm } from "@/components/ui/confirm";
import { VoiceButton } from "@/components/ui/voice-button";
import { KINDS, OWN, OWN_IDS, OWN_TOOLS, type OwnModel, type OwnProvider, type OwnState, type OwnView } from "@/lib/ai/own-rules";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { ownText } from "@/lib/i18n/own-ai";
import { cn } from "@/lib/utils";

const card = "rounded-3xl bg-card p-5 shadow-soft sm:p-6";
const main = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-50";
const soft = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border px-4 text-sm font-semibold transition hover:bg-muted disabled:opacity-50";
const API = "/api/account/ai";

type Said = { good?: string; bad?: string } | null;
const send = (method: string, body: unknown, url = API) =>
  fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    .then(async (r) => ({ ok: r.ok, status: r.status, body: (await r.json().catch(() => ({}))) as { state?: OwnState; warn?: string | null; error?: string; url?: string } }))
    .catch(() => null);

function Toggle({ on, label, note, busy, onChange }: { on: boolean; label: string; note?: string; busy?: boolean; onChange: (on: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-center gap-4 py-3">
      <div className="min-w-0 flex-1">
        <p id={id} className="text-[0.95rem] font-semibold">
          {label}
        </p>
        {note && <p className="mt-0.5 text-sm text-muted-foreground">{note}</p>}
      </div>
      <button type="button" role="switch" aria-checked={on} aria-labelledby={id} disabled={busy} onClick={() => onChange(!on)} className={cn("relative h-8 w-14 shrink-0 rounded-full transition", on ? "bg-foreground" : "bg-border")}>
        <span className={cn("absolute top-1 size-6 rounded-full bg-background shadow transition-all", on ? "left-7" : "left-1")} />
      </button>
    </div>
  );
}

/** Account → My AI: connect one's own AI account, choose what it runs and where it is used. */
export function OwnAiPanel({ lang, first, end, back }: { lang: Locale; first: OwnState; /** How a visit to OpenRouter ended. */ end?: string; /** Opened from a tool in a new tab. */ back?: boolean }) {
  const T = ownText(lang);
  const [s, setS] = useState(first);
  const [busy, setBusy] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [auto, setAuto] = useState(true);
  const [limit, setLimit] = useState(5);
  const [open, setOpen] = useState<OwnProvider | null>(null);
  const [confirm, dialog] = useConfirm(lang);
  const why = (code: string | null | undefined) => T.errors[code as keyof typeof T.errors] ?? T.ends[code ?? ""] ?? T.failed;
  const connected = (name: string, warn?: string | null): Said => (warn ? { bad: `${T.doneBut} ${why(warn)}` } : { good: `${T.done.replace("{p}", name)}${back ? ` ${T.back}` : ""}` });
  const [said, setSaid] = useState<Said>(() => (!end ? null : end === "ok" ? connected("OpenRouter", first.list.find((c) => c.provider === "openrouter")?.error) : { bad: why(end) }));

  if (!s.ready)
    return (
      <section className={card} data-own-ai="closed">
        <h2 className="text-lg font-semibold">{T.title}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {T.closed} {T.noSecret}
        </p>
      </section>
    );

  async function change(body: object, key: string) {
    setBusy(key);
    const r = await send("PATCH", body);
    setBusy(null);
    if (r?.ok && r.body.state) setS(r.body.state);
    toast(r?.ok ? T.saved : r?.status === 429 ? T.slow : T.failed);
  }
  const allowed = () => {
    if (consent) return true;
    setSaid({ bad: T.needConsent });
    return false;
  };
  async function oneTap() {
    if (!allowed()) return;
    setBusy("openrouter");
    setSaid(null);
    const r = await send("POST", { lang, limit, auto, consent: true, tab: back || undefined }, `${API}/openrouter/start`);
    if (r?.ok && r.body.url) return window.location.assign(r.body.url);
    setBusy(null);
    setSaid({ bad: r?.status === 429 ? T.slow : why(r?.body.error) });
  }
  async function byKey(provider: OwnProvider, key: string): Promise<boolean> {
    if (!allowed()) return false;
    setBusy(provider);
    setSaid(null);
    const r = await send("POST", { provider, key, consent: true, auto });
    setBusy(null);
    if (!r?.ok || !r.body.state) {
      setSaid({ bad: r?.status === 429 ? T.slow : why(r?.body.error) });
      return false;
    }
    setS(r.body.state);
    setOpen(null);
    setSaid(connected(OWN[provider].name, r.body.warn));
    return true;
  }
  async function remove(c: OwnView) {
    const p = OWN[c.provider].name;
    if (!(await confirm({ title: T.removeTitle.replace("{p}", p), text: T.removeText.replaceAll("{p}", p), mode: "forever", confirmLabel: T.remove }))) return;
    setBusy(c.provider);
    const r = await send("DELETE", { provider: c.provider });
    setBusy(null);
    if (r?.ok && r.body.state) setS(r.body.state);
    else toast(T.failed);
  }

  const has = s.list.length > 0;
  const add = (
    <div className="flex flex-col gap-4">
      <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-relaxed">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 size-4 shrink-0 accent-foreground" data-own-consent /> {T.consent}
      </label>
      {!has && (
        <label className="-mt-2 flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-relaxed">
          <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} className="mt-1 size-4 shrink-0 accent-foreground" />
          <span>
            {T.auto}
            <span className="block text-muted-foreground">{T.autoNote}</span>
          </span>
        </label>
      )}
      {!s.list.some((c) => c.provider === "openrouter" && c.status !== "invalid") && (
        <div className="rounded-2xl bg-muted/60 p-4">
          <button type="button" onClick={() => void oneTap()} disabled={busy !== null} className={cn(main, "w-full")} data-own-openrouter>
            {busy === "openrouter" ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />} {T.easy}
          </button>
          <p className="mt-2 text-sm text-muted-foreground">{T.easyNote}</p>
          <fieldset className="mt-3">
            <legend className="text-sm font-semibold">{T.budget}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {[1, 5, 10, 20].map((v) => (
                <button key={v} type="button" aria-pressed={limit === v} onClick={() => setLimit(v)} className={cn("min-h-11 min-w-14 rounded-full border px-4 text-sm font-semibold tabular-nums", limit === v ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted")}>
                  ${formatNumber(v, lang)}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{T.budgetNote}</p>
          </fieldset>
        </div>
      )}
      <div>
        <h3 className="text-sm font-semibold">{T.others}</h3>
        <ul className="mt-2 divide-y divide-border rounded-2xl border border-border">
          {OWN_IDS.filter((p) => !s.list.some((c) => c.provider === p && c.status !== "invalid")).map((p) => (
            <li key={p}>
              <button type="button" aria-expanded={open === p} onClick={() => setOpen(open === p ? null : p)} className="flex min-h-13 w-full items-center justify-between gap-3 px-4 py-3 text-left text-[0.95rem] font-semibold" data-own-provider={p}>
                {OWN[p].name} <ChevronDown className={cn("size-4 shrink-0 transition", open === p && "rotate-180")} />
              </button>
              {open === p && <KeyForm lang={lang} provider={p} busy={busy === p} onSend={(key) => byKey(p, key)} />}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-5" data-own-ai={has ? "on" : "empty"}>
      {dialog}
      {said && (
        <p role={said.bad ? "alert" : "status"} className={cn("rounded-2xl px-4 py-3 text-sm leading-relaxed", said.bad ? "bg-danger-soft text-danger" : "bg-success-soft font-semibold text-success")} data-own-said>
          {said.bad ?? said.good}
        </p>
      )}

      {has ? (
        <section className={card}>
          <h2 className="text-lg font-semibold">{T.list}</h2>
          <ul className="mt-3 flex flex-col gap-4">
            {s.list.map((c) => (
              <Connection key={c.provider} lang={lang} c={c} many={s.list.length > 1} busy={busy !== null} onChange={(v) => void change({ provider: c.provider, ...v }, c.provider)} onRemove={() => void remove(c)} />
            ))}
          </ul>
          {s.list.length > 1 && <p className="mt-3 text-sm text-muted-foreground">{T.backup}</p>}
          <div className="mt-3 divide-y divide-border border-t border-border">
            <Toggle on={s.auto} label={T.auto} note={T.autoNote} busy={busy !== null} onChange={(v) => void change({ auto: v }, "auto")} />
            <Toggle on={s.first} label={T.first} note={T.firstNote} busy={busy !== null} onChange={(v) => void change({ first: v }, "first")} />
          </div>
        </section>
      ) : (
        <section className={card}>
          <h2 className="text-lg font-semibold">{T.title}</h2>
          <p className="mb-4 mt-1 text-[0.95rem] leading-relaxed text-muted-foreground">{T.lead}</p>
          {add}
        </section>
      )}

      {has && (
        <Fold title={T.where}>
          <div className="divide-y divide-border">
            {OWN_TOOLS.map((k) => (
              <Toggle key={k} on={!s.off.includes(k)} label={T.tools[k]} busy={busy !== null} onChange={(v) => void change({ off: v ? s.off.filter((x) => x !== k) : [...s.off, k] }, "off")} />
            ))}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{T.never}</p>
        </Fold>
      )}
      {has && s.list.filter((c) => c.status !== "invalid").length < OWN_IDS.length && <Fold title={T.more}>{add}</Fold>}

      <section className={card}>
        <h2 className="text-lg font-semibold">{T.know}</h2>
        <ul className="mt-2 flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-muted-foreground">
          {T.facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className={cn(card, "group")}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">
        {title} <ChevronDown className="size-5 shrink-0 transition group-open:rotate-180" />
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

function KeyForm({ lang, provider, busy, onSend }: { lang: Locale; provider: OwnProvider; busy: boolean; onSend: (key: string) => Promise<boolean> }) {
  const T = ownText(lang);
  const [key, setKey] = useState("");
  const id = useId();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (key.trim() && (await onSend(key.trim()))) setKey("");
  };
  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-3 px-4 pb-4" autoComplete="off">
      <p className="text-sm leading-relaxed text-muted-foreground">{T.how[provider]}</p>
      <a href={OWN[provider].keys} target="_blank" rel="noopener noreferrer" className={cn(soft, "self-start")}>
        <ExternalLink className="size-4" /> {T.getKey.replace("{p}", OWN[provider].name)}
      </a>
      <label htmlFor={id} className="text-sm font-semibold">
        {T.key}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input id={id} type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder={T.paste} maxLength={400} autoComplete="new-password" spellCheck={false} className="h-12 min-w-0 flex-1 rounded-2xl border border-border bg-background px-4 text-base" data-own-key />
        <button type="submit" disabled={busy || key.trim().length < 8} className={main}>
          {busy && <LoaderCircle className="size-4 animate-spin" />} {busy ? T.checking : T.connect}
        </button>
      </div>
    </form>
  );
}

function Connection({ lang, c, many, busy, onChange, onRemove }: { lang: Locale; c: OwnView; many: boolean; busy: boolean; onChange: (v: { model?: string | null; paused?: boolean; primary?: true }) => void; onRemove: () => void }) {
  const T = ownText(lang);
  const kind = c.provider === "openrouter" ? (c.model === null ? "free" : KINDS.find((k) => `@${k}` === c.model)) : null;
  const own = !!c.model && !c.model.startsWith("@");
  const [pick, setPick] = useState(false);
  const pill = (on: boolean) => cn("min-h-11 rounded-full border px-4 text-sm font-semibold transition", on ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted");
  return (
    <li className="rounded-2xl border border-border p-4" data-own-connection={c.provider} data-status={c.status}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="font-semibold">{OWN[c.provider].name}</p>
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", c.status === "active" ? "bg-success-soft text-success" : c.status === "invalid" ? "bg-danger-soft text-danger" : "bg-muted text-muted-foreground")}>{T.status[c.status]}</span>
        {many && c.primary && <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold">{T.primary}</span>}
        <span className="ml-auto text-sm tabular-nums text-muted-foreground">•••• {c.last4}</span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{T.today.replace("{n}", formatNumber(c.today, lang))}</p>
      {c.error && <p className="mt-2 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{T.errors[c.error]}</p>}

      <p className="mt-4 text-sm font-semibold">{T.model}</p>
      <p className="break-all text-sm text-muted-foreground" data-own-model>
        {c.runs}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {c.provider === "openrouter" ? (
          KINDS.map((k) => (
            <button key={k} type="button" disabled={busy} aria-pressed={kind === k} onClick={() => kind !== k && onChange({ model: `@${k}` })} className={pill(kind === k)}>
              {T.kinds[k]}
            </button>
          ))
        ) : (
          <button type="button" disabled={busy} aria-pressed={!own} onClick={() => own && onChange({ model: null })} className={pill(!own)}>
            {T.suggested}
          </button>
        )}
        <button type="button" aria-expanded={pick} aria-pressed={own} onClick={() => setPick(!pick)} className={pill(own)}>
          {T.choose}
        </button>
      </div>
      {kind && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{T.kindNote[kind]}</p>}
      {pick && <Models lang={lang} provider={c.provider} now={c.runs} onPick={(m) => (setPick(false), onChange({ model: m }))} />}
      <ul className="mt-2 flex flex-col gap-1 text-sm text-muted-foreground">
        <li>{c.sees ? T.sees : T.blind}</li>
        <li>{c.marks ? T.marks : T.noMarks}</li>
      </ul>

      <div className="mt-4 flex flex-wrap gap-2">
        {many && !c.primary && (
          <button type="button" disabled={busy} onClick={() => onChange({ primary: true })} className={soft}>
            {T.makePrimary}
          </button>
        )}
        {c.status !== "invalid" && (
          <button type="button" disabled={busy} onClick={() => onChange({ paused: c.status === "active" })} className={soft}>
            {c.status === "active" ? T.pause : T.resume}
          </button>
        )}
        <button type="button" disabled={busy} onClick={onRemove} className={cn(soft, "text-danger")} data-own-remove>
          {T.remove}
        </button>
      </div>
    </li>
  );
}

/** The chat models of their own account, found by typing. */
function Models({ lang, provider, now, onPick }: { lang: Locale; provider: OwnProvider; now: string; onPick: (model: string) => void }) {
  const T = ownText(lang);
  const [list, setList] = useState<OwnModel[] | "wait" | "failed" | null>(null);
  const [q, setQ] = useState("");
  const load = () => {
    if (list && list !== "failed") return;
    setList("wait");
    fetch(`${API}/models?provider=${provider}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ models: OwnModel[] }>) : null))
      .then((r) => setList(r?.models ?? "failed"), () => setList("failed"));
  };
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const found = Array.isArray(list) ? list.filter((m) => words.every((w) => `${m.id} ${m.name}`.toLowerCase().includes(w))).slice(0, 60) : [];
  return (
    <div className="mt-3 rounded-2xl bg-muted/60 p-3" ref={(el) => void (el && !list && load())} data-own-models>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-muted-foreground" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.search} aria-label={T.search} className="h-11 w-full rounded-full border border-border bg-background pl-10 pr-12 text-base [&::-webkit-search-cancel-button]:hidden" />
        <VoiceButton english submit={false} className="absolute right-1 top-1" />
      </div>
      {list === "failed" ? (
        <button type="button" onClick={load} className={cn(soft, "mt-3")}>
          {T.again}
        </button>
      ) : !Array.isArray(list) ? (
        <p role="status" className="flex items-center gap-2 p-3 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" /> {T.loading}
        </p>
      ) : !found.length ? (
        <p className="p-3 text-sm text-muted-foreground">{T.noModels}</p>
      ) : (
        <ul className="mt-2 max-h-72 overflow-y-auto overscroll-contain">
          {found.map((m) => (
            <li key={m.id}>
              <button type="button" onClick={() => onPick(m.id)} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-card">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{m.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{[m.id, m.free ? T.kinds.free : "", m.sees ? T.sees : "", m.marks ? T.marks : ""].filter(Boolean).join(" · ")}</span>
                </span>
                {m.id === now && <Check className="size-4 shrink-0" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
