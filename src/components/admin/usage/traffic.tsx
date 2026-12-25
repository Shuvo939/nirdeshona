import { Activity, Globe2, Timer, Zap } from "@/components/icons";

import { trafficInsights } from "@/lib/admin/usage";
import { cn } from "@/lib/utils";

import { Kpi, nf, Panel } from "./parts";

const KIND: Record<string, string> = { page: "Page loads", nav: "In-app navigations", api: "API calls" };
const ms = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)} s` : `${Math.round(v)} ms`);

/** Request analytics from Workers Analytics Engine: last 24 hours. */
export async function TrafficPanel() {
  const res = await trafficInsights();
  if (!res.ok) {
    const empty = res.error && /nirdeshona_events|unknown table|does not exist/i.test(res.error);
    return (
      <Panel title="Traffic · last 24 hours" icon={<Activity className="size-4" />} className="lg:col-span-2">
        <p className="rounded-2xl bg-muted px-3 py-3 text-sm text-muted-foreground">
          {res.missing ? `Not connected (${res.missing.join(", ")}).` : empty ? "No requests recorded yet — data appears a few minutes after the first deploy with analytics." : `Couldn't load: ${res.error}`}
        </p>
      </Panel>
    );
  }
  const t = res.data;
  const page = t.kinds.find((k) => k.kind === "page");
  const api = t.kinds.find((k) => k.kind === "api");
  const errors = t.kinds.reduce((s, k) => s + k.errors, 0);
  const maxHour = Math.max(1, ...t.hours.map((h) => h.n));
  return (
    <Panel title="Traffic · last 24 hours" icon={<Activity className="size-4" />} className="lg:col-span-2" action={<span className="text-xs text-muted-foreground">Workers Analytics Engine</span>}>
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <Kpi icon={<Zap className="size-3.5" />} label="Requests" value={nf.format(t.total)} sub={`${Math.round(t.signedIn * 100)}% of page loads signed in`} />
        <Kpi icon={<Activity className="size-3.5" />} label="Pages from edge cache" value={page?.n ? `${Math.round((page.hits / page.n) * 100)}%` : "—"} sub="served without rendering" tone={page?.n && page.hits / page.n > 0.5 ? "ok" : undefined} />
        <Kpi icon={<Timer className="size-3.5" />} label="Page p95" value={page ? ms(page.p95Ms) : "—"} sub={api ? `API p95 ${ms(api.p95Ms)}` : undefined} />
        <Kpi icon={<Globe2 className="size-3.5" />} label="Server errors" value={nf.format(errors)} tone={errors ? "danger" : "ok"} sub="status 500 and above" />
      </div>
      {t.hours.length > 0 && (
        <figure>
          <figcaption className="mb-1 text-xs text-muted-foreground">Requests per hour (red: errors)</figcaption>
          <div className="flex h-24 items-end gap-0.5">
            {t.hours.map((h) => (
              <span key={h.at} title={`${h.at}: ${nf.format(h.n)} requests, ${nf.format(h.errors)} errors`} className="flex h-full flex-1 flex-col justify-end">
                {h.errors > 0 && <span className="block bg-danger/70" style={{ height: `${Math.max(2, (h.errors / maxHour) * 100)}%` }} />}
                <span className={cn("block rounded-t-sm bg-foreground/75")} style={{ height: `${Math.max(2, ((h.n - h.errors) / maxHour) * 100)}%` }} />
              </span>
            ))}
          </div>
        </figure>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <p className="mb-1.5 text-sm font-semibold">Most visited pages</p>
          <ul className="flex flex-col gap-1 text-sm">
            {t.pages.map((p) => (
              <li key={p.path} className="flex items-center justify-between gap-2 rounded-xl bg-muted px-3 py-1.5">
                <span className="min-w-0 truncate font-mono text-xs" title={p.path}>
                  {p.path}
                </span>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  {nf.format(p.n)} · {Math.round(p.hitRate * 100)}% cached · {ms(p.avgMs)}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-4">
          <div>
            <p className="mb-1.5 text-sm font-semibold">By kind</p>
            <ul className="flex flex-col gap-1 text-sm">
              {t.kinds.map((k) => (
                <li key={k.kind} className="flex justify-between gap-2">
                  <span>{KIND[k.kind] ?? k.kind}</span>
                  <span className="tabular-nums text-muted-foreground">{nf.format(k.n)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Countries</p>
            <ul className="flex flex-wrap gap-1.5 text-xs">
              {t.countries.map((c) => (
                <li key={c.country} className="rounded-full bg-muted px-2.5 py-1">
                  {c.country} · {nf.format(c.n)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      {t.slowApi.length > 0 && (
        <div>
          <p className="mb-1.5 text-sm font-semibold">Slowest API routes (p95)</p>
          <ul className="grid gap-1 text-sm md:grid-cols-2">
            {t.slowApi.map((a) => (
              <li key={a.path} className="flex items-center justify-between gap-2 rounded-xl bg-muted px-3 py-1.5">
                <span className="min-w-0 truncate font-mono text-xs">{a.path}</span>
                <span className={cn("shrink-0 text-xs tabular-nums", a.errors ? "text-danger" : "text-muted-foreground")}>
                  {ms(a.p95Ms)} · {nf.format(a.n)}
                  {a.errors ? ` · ${nf.format(a.errors)} errors` : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-muted-foreground">Wall time per request, measured in the Worker. Paths have ids replaced; no IP address or account is recorded.</p>
    </Panel>
  );
}
