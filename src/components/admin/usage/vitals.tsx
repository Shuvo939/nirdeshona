import { Gauge } from "@/components/icons";

import { webVitals, type VitalName } from "@/lib/admin/usage";
import { cn } from "@/lib/utils";

import { Kpi, nf, Panel } from "./parts";

/* Google's thresholds (p75): good ≤ first, poor > second. */
const LIMITS: Record<VitalName, [number, number]> = { LCP: [2500, 4000], INP: [200, 500], CLS: [0.1, 0.25], FCP: [1800, 3000], TTFB: [800, 1800] };
const LABEL: Record<VitalName, string> = { LCP: "Largest paint", INP: "Response to taps", CLS: "Layout shift", FCP: "First paint", TTFB: "First byte" };
const show = (name: VitalName, v: number) => (name === "CLS" ? v.toFixed(2) : v >= 1000 ? `${(v / 1000).toFixed(1)} s` : `${Math.round(v)} ms`);
const tone = (name: VitalName, v: number) => (v <= LIMITS[name][0] ? "ok" : v <= LIMITS[name][1] ? "warn" : "danger") as "ok" | "warn" | "danger";

/** Real-user Core Web Vitals (the visitors' own phones and computers), last 7 days, p75. */
export async function VitalsPanel() {
  const res = await webVitals();
  const title = "Real-user speed · last 7 days";
  if (!res.ok || res.data.metrics.length === 0) {
    return (
      <Panel title={title} icon={<Gauge className="size-4" />} className="lg:col-span-2">
        <p className="rounded-2xl bg-muted px-3 py-3 text-sm text-muted-foreground">
          {!res.ok && res.missing ? `Not connected (${res.missing.join(", ")}).` : !res.ok ? `Couldn't load: ${res.error}` : "No visits measured yet — numbers appear after the first visitors leave a page."}
        </p>
      </Panel>
    );
  }
  const v = res.data;
  const pick = (name: VitalName, device: string) => v.metrics.find((m) => m.name === name && m.device === device);
  return (
    <Panel title={title} icon={<Gauge className="size-4" />} className="lg:col-span-2" action={<span className="text-xs text-muted-foreground">p75 · Google: good / needs work / poor</span>}>
      {(["phone", "desktop"] as const).map((device) => {
        const any = v.metrics.some((m) => m.device === device);
        if (!any) return null;
        return (
          <div key={device}>
            <p className="mb-1.5 text-sm font-semibold">{device === "phone" ? "Phones" : "Computers"}</p>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
              {(["LCP", "INP", "CLS", "FCP", "TTFB"] as const).map((name) => {
                const m = pick(name, device);
                return (
                  <Kpi
                    key={name}
                    label={`${LABEL[name]} (${name})`}
                    value={m ? show(name, m.p75) : "—"}
                    tone={m ? tone(name, m.p75) : undefined}
                    sub={m ? `${Math.round(m.good * 100)}% good · ${nf.format(m.n)} visits` : "no data"}
                  />
                );
              })}
            </div>
          </div>
        );
      })}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <p className="mb-1.5 text-sm font-semibold">Slowest pages on phones (LCP p75, 5+ visits)</p>
          {v.pages.length === 0 ? (
            <p className="text-sm text-muted-foreground">Not enough visits per page yet.</p>
          ) : (
            <ul className="flex flex-col gap-1 text-sm">
              {v.pages.map((p) => (
                <li key={p.path} className="flex items-center justify-between gap-2 rounded-xl bg-muted px-3 py-1.5">
                  <span className="min-w-0 truncate font-mono text-xs" title={p.path}>
                    {p.path}
                  </span>
                  <span className={cn("shrink-0 text-xs tabular-nums", tone("LCP", p.p75) === "danger" ? "text-danger" : "text-muted-foreground")}>
                    {show("LCP", p.p75)} · {nf.format(p.n)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <p className="mb-1.5 text-sm font-semibold">Phones by connection (LCP p75)</p>
          <ul className="flex flex-col gap-1 text-sm">
            {v.connections.map((c) => (
              <li key={c.conn} className="flex justify-between gap-2">
                <span>{c.conn === "-" ? "unknown" : c.conn}</span>
                <span className="tabular-nums text-muted-foreground">
                  {show("LCP", c.p75)} · {nf.format(c.n)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Panel>
  );
}
