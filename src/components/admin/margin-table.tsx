import { Table } from "@/components/admin/ui";
import { margins } from "@/lib/credits/rules";
import { cn } from "@/lib/utils";

const taka = (v: number) => `৳${v.toLocaleString("en-US", { maximumFractionDigits: 1 })}`;

/** What each Pro plan leaves a month if every credit is used. Warns, never blocks. Owner pages only. */
export function MarginTable({ plans, credits, discount = 0 }: { plans: { slug: string; price: number; months: number }[]; credits: number; discount?: number }) {
  const rows = margins(plans, credits, discount);
  return (
    <div>
      <Table className="rounded-none bg-transparent tabular-nums shadow-none" head={["Plan", "Price", "A month", "Off", "AI at most", "Left a month"]}>
          {rows.map((r) => (
            <tr key={r.slug} className="align-top">
              <td className="px-4 py-2.5 font-medium">{r.slug}</td>
              <td className="px-4 py-2.5">{taka(r.price)}</td>
              <td className="px-4 py-2.5">{taka(r.perMonth)}</td>
              <td className="px-4 py-2.5">{r.discount}%</td>
              <td className={cn("px-4 py-2.5", r.warn.includes("cost") && "font-semibold text-danger")}>{taka(r.aiCost)}</td>
              <td className={cn("px-4 py-2.5 font-semibold", r.warn.length > 0 && "text-danger")}>{taka(r.keeps)}</td>
            </tr>
          ))}
      </Table>
      {rows.some((r) => r.warn.includes("cost")) && <p className="mt-2 text-sm text-danger">AI could take more than 45% of what a plan brings in a month.</p>}
      {rows.some((r) => r.warn.includes("thin")) && <p className="mt-2 text-sm text-danger">A longer plan leaves less than 70% of what the monthly plan leaves.</p>}
    </div>
  );
}
