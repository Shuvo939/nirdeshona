import { margins } from "@/lib/credits/rules";
import { cn } from "@/lib/utils";

const taka = (v: number) => `৳${v.toLocaleString("en-US", { maximumFractionDigits: 1 })}`;

/** What each Pro plan leaves a month if every credit is used. Warns, never blocks. Owner pages only. */
export function MarginTable({ plans, credits, discount = 0 }: { plans: { slug: string; price: number; months: number }[]; credits: number; discount?: number }) {
  const rows = margins(plans, credits, discount);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] text-left text-sm tabular-nums">
        <thead className="text-xs text-muted-foreground">
          <tr>
            {["Plan", "Price", "A month", "Off", "AI at most", "Left a month"].map((h) => (
              <th key={h} className="py-2 pr-3 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r) => (
            <tr key={r.slug} className="align-top">
              <td className="py-2 pr-3 font-medium">{r.slug}</td>
              <td className="py-2 pr-3">{taka(r.price)}</td>
              <td className="py-2 pr-3">{taka(r.perMonth)}</td>
              <td className="py-2 pr-3">{r.discount}%</td>
              <td className={cn("py-2 pr-3", r.warn.includes("cost") && "font-semibold text-danger")}>{taka(r.aiCost)}</td>
              <td className={cn("py-2 pr-3 font-semibold", r.warn.length > 0 && "text-danger")}>{taka(r.keeps)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.some((r) => r.warn.includes("cost")) && <p className="mt-2 text-sm text-danger">AI could take more than 45% of what a plan brings in a month.</p>}
      {rows.some((r) => r.warn.includes("thin")) && <p className="mt-2 text-sm text-danger">A longer plan leaves less than 70% of what the monthly plan leaves.</p>}
    </div>
  );
}
