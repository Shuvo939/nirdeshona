import { AlertTriangle, Bot, CircleDollarSign, Gauge, Layers, Link2, ShieldCheck, Timer, Zap } from "@/components/icons";

import { aiUsage } from "@/lib/admin/ai-usage";
import { aiCost, AI_PRICES } from "@/lib/admin/pricing";
import { providerChain } from "@/lib/ai";
import { TASKS } from "@/lib/ai/tasks";
import { neuronCost } from "@/lib/ai/prices";
import { cn } from "@/lib/utils";

import { ago, Badge, Kpi, nf, nowMs, Panel, usd, when } from "./parts";

const FEATURE: Record<string, string> = { ...Object.fromEntries(Object.entries(TASKS).map(([k, t]) => [k, t.label])), "ai-test": "Trying a model", other: "Other" };
/** Workers AI is billed by neurons, the others by tokens. */
const costOf = (p: { provider: string; inputTokens: number; outputTokens: number; neurons: number }) => (p.neurons ? neuronCost(p.neurons) : aiCost(p.provider, p.inputTokens, p.outputTokens));
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");
const ms = (v: number | null) => (v == null ? "—" : v >= 1000 ? `${(v / 1000).toFixed(1)} s` : `${v} ms`);

/** AI: the provider chain, health, speed, volume, cost and recent errors (last 30 days). */
export async function AiTab() {
  const [res, chain] = await Promise.all([aiUsage(30), Promise.resolve(providerChain())]);
  if (!res.ok) return <p className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">Couldn&apos;t load the AI log: {res.error}</p>;
  const a = res.data;
  const calls = a.providers.reduce((s, p) => s + p.calls, 0);
  const ok = a.providers.reduce((s, p) => s + p.ok, 0);
  const rescued = a.providers.reduce((s, p) => s + p.rescued, 0);
  const limited = a.providers.reduce((s, p) => s + p.rateLimited, 0);
  const tokens = a.providers.reduce((s, p) => s + p.inputTokens + p.outputTokens, 0);
  const cost = a.providers.reduce((s, p) => s + costOf(p), 0);
  const byName = new Map(a.providers.map((p) => [p.provider, p]));
  const now = nowMs();
  const maxDay = Math.max(1, ...a.days.map((d) => d.ok + d.failed));

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
        <Kpi icon={<Zap className="size-3.5" />} label="Calls · 30 days" value={nf.format(calls)} sub={`${nf.format(tokens)} tokens`} />
        <Kpi icon={<ShieldCheck className="size-3.5" />} label="Success" value={pct(ok, calls)} tone={calls && ok / calls < 0.9 ? "warn" : "ok"} sub={`${nf.format(calls - ok)} failed attempts`} />
        <Kpi icon={<Layers className="size-3.5" />} label="Saved by a backup" value={nf.format(rescued)} sub="answered after another provider failed" />
        <Kpi icon={<Timer className="size-3.5" />} label="Rate limited" value={nf.format(limited)} tone={limited ? "warn" : undefined} sub="429 answers (quota)" />
        <Kpi icon={<CircleDollarSign className="size-3.5" />} label="At paid rates" value={usd(cost)} sub="free tiers cost $0 until their limits" />
      </div>

      <Panel title="Provider chain" icon={<Link2 className="size-4" />} action={<span className="text-xs text-muted-foreground">Tried in this order; the next one answers when one fails</span>}>
        <ol className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
          {chain.map((c, i) => {
            const p = byName.get(c.name);
            const resting = p?.restUntil && new Date(p.restUntil).getTime() > now;
            const health = !c.configured ? "off" : resting ? "resting" : p && p.calls >= 5 && p.ok / p.calls < 0.8 ? "shaky" : "ready";
            return (
              <li key={c.name} className={cn("flex flex-col gap-2 rounded-2xl border p-3", c.configured ? "border-border" : "border-dashed border-border opacity-70")}>
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-2 font-semibold capitalize">
                    <span className="grid size-6 place-items-center rounded-full bg-muted text-xs">{i + 1}</span>
                    {c.name === "workers-ai" ? "Workers AI" : c.name}
                  </p>
                  <Badge tone={health === "ready" ? "ok" : health === "resting" ? "warn" : health === "shaky" ? "danger" : "muted"}>
                    {health === "ready" ? "Ready" : health === "resting" ? "Resting" : health === "shaky" ? "Failing often" : "No key"}
                  </Badge>
                </div>
                <p className="truncate font-mono text-xs text-muted-foreground" title={c.model}>
                  {c.model}
                </p>
                {c.name === "workers-ai" && <p className="text-xs text-muted-foreground">Help, comment translation and safety.</p>}
                {resting && <p className="text-xs text-warning">Quota hit · rests until {when(p!.restUntil)}</p>}
                <dl className="grid grid-cols-3 gap-1 text-center text-xs">
                  <div className="rounded-xl bg-muted py-1.5">
                    <dd className="font-semibold tabular-nums">{nf.format(p?.calls ?? 0)}</dd>
                    <dt className="text-muted-foreground">calls</dt>
                  </div>
                  <div className="rounded-xl bg-muted py-1.5">
                    <dd className="font-semibold tabular-nums">{p ? pct(p.ok, p.calls) : "—"}</dd>
                    <dt className="text-muted-foreground">success</dt>
                  </div>
                  <div className="rounded-xl bg-muted py-1.5">
                    <dd className="font-semibold tabular-nums">{ms(p?.avgMs ?? null)}</dd>
                    <dt className="text-muted-foreground">avg</dt>
                  </div>
                </dl>
                <p className="text-[11px] text-muted-foreground">{AI_PRICES[c.name]?.free}</p>
              </li>
            );
          })}
        </ol>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Calls per day" icon={<Bot className="size-4" />} action={<span className="text-xs text-muted-foreground">Dark: answered · red: failed</span>}>
          {a.days.length === 0 ? (
            <p className="text-sm text-muted-foreground">No AI calls logged in the last 30 days.</p>
          ) : (
            <figure>
              <div className="flex h-32 items-end gap-1">
                {a.days.map((d) => (
                  <span key={d.date} title={`${d.date}: ${d.ok} answered, ${d.failed} failed`} className="flex h-full max-w-10 flex-1 flex-col justify-end">
                    {d.failed > 0 && <span className="block rounded-t-md bg-danger/70" style={{ height: `${(d.failed / maxDay) * 100}%` }} />}
                    <span className={cn("block bg-foreground/75", d.failed ? "" : "rounded-t-md")} style={{ height: `${Math.max(2, (d.ok / maxDay) * 100)}%` }} />
                  </span>
                ))}
              </div>
              <div className="mt-1 flex gap-1 text-[10px] text-muted-foreground">
                {a.days.map((d, n) => (
                  <span key={d.date} className="max-w-10 flex-1 text-center">
                    {a.days.length <= 10 || n % Math.ceil(a.days.length / 8) === 0 ? d.date.slice(8) : ""}
                  </span>
                ))}
              </div>
            </figure>
          )}
        </Panel>
        <Panel title="What it's used for" icon={<Layers className="size-4" />}>
          {a.features.length === 0 && <p className="text-sm text-muted-foreground">Nothing yet.</p>}
          <ul className="flex flex-col gap-2.5">
            {a.features.map((f) => (
              <li key={f.feature}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium">{FEATURE[f.feature] ?? f.feature}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {nf.format(f.calls)} · {pct(f.ok, f.calls)} ok
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-foreground/75" style={{ width: `${(f.calls / Math.max(1, calls)) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-1 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-2xl bg-muted p-2.5">
              <p className="font-semibold">Graded answers</p>
              {a.graded.length ? a.graded.map((g) => <p key={g.provider} className="text-muted-foreground">{g.provider}: {nf.format(g.n)}</p>) : <p className="text-muted-foreground">none</p>}
            </div>
            <div className="rounded-2xl bg-muted p-2.5">
              <p className="font-semibold">Translated comments</p>
              {a.translations.length ? (
                a.translations.map((t) => (
                  <p key={t.provider} className="text-muted-foreground">
                    {t.provider === "none" ? "kept as is (no AI)" : t.provider}: {nf.format(t.n)}
                  </p>
                ))
              ) : (
                <p className="text-muted-foreground">none</p>
              )}
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Speed and cost by provider" icon={<Gauge className="size-4" />}>
          {a.providers.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing logged yet.</p>
          ) : (
            <div className="-mx-1 overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-1 py-1.5 font-medium">Provider</th>
                    <th className="px-1 py-1.5 text-right font-medium">Avg</th>
                    <th className="px-1 py-1.5 text-right font-medium">p95</th>
                    <th className="px-1 py-1.5 text-right font-medium">Tokens in / out</th>
                    <th className="px-1 py-1.5 text-right font-medium">At paid rates</th>
                  </tr>
                </thead>
                <tbody>
                  {a.providers.map((p) => (
                    <tr key={p.provider} className="border-t border-border">
                      <td className="px-1 py-1.5 font-medium capitalize">{p.provider}</td>
                      <td className="px-1 py-1.5 text-right tabular-nums">{ms(p.avgMs)}</td>
                      <td className="px-1 py-1.5 text-right tabular-nums">{ms(p.p95Ms)}</td>
                      <td className="px-1 py-1.5 text-right tabular-nums">
                        {nf.format(p.inputTokens)} / {nf.format(p.outputTokens)}
                        {p.neurons > 0 && <span className="block text-xs text-muted-foreground">{nf.format(Math.round(p.neurons))} neurons</span>}
                      </td>
                      <td className="px-1 py-1.5 text-right tabular-nums">{usd(costOf(p))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {a.models.length > 0 && (
            <ul className="flex flex-wrap gap-1.5 text-xs">
              {a.models.map((m) => (
                <li key={`${m.provider}-${m.model}`} className="rounded-full bg-muted px-2.5 py-1 font-mono">
                  {m.model} · {nf.format(m.calls)}
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Recent errors" icon={<AlertTriangle className="size-4" />}>
          {a.errors.length === 0 ? (
            <p className="rounded-2xl bg-success-soft px-3 py-2.5 text-sm">No failed calls in the last 30 days.</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {a.errors.map((e, i) => (
                <li key={i} className="rounded-2xl bg-muted px-3 py-2 text-xs">
                  <p className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold capitalize">
                      {e.provider} · {FEATURE[e.feature] ?? e.feature}
                      {e.n > 1 && <span className="ml-1.5 rounded-full bg-card px-1.5 py-0.5 text-[10px]">×{nf.format(e.n)}</span>}
                    </span>
                    <span className="text-muted-foreground">
                      {e.status ? `HTTP ${e.status} · ` : ""}
                      last {ago(e.at)}
                    </span>
                  </p>
                  {e.error && <p className="mt-0.5 line-clamp-2 break-all font-mono text-[11px] text-muted-foreground">{e.error}</p>}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      <p className="text-xs text-muted-foreground">
        Logged since this page gained the AI log; earlier grading and translation counts come from their own tables. Prompts and answers are never stored here — only the provider, speed,
        token counts and errors. Students&apos; personal data is never sent to AI providers.
      </p>
    </div>
  );
}
