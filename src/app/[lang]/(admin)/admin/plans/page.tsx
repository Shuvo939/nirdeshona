import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { PlanForm } from "@/components/admin/forms/plan-form";
import { WindowAt } from "@/components/admin/admin-window";
import { AdminHeader, Badge, btnPrimary, Empty } from "@/components/admin/ui";
import { sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { FEATURES, isFeature } from "@/lib/plans/features";
import { listPlans } from "@/lib/plans";
import { planMonths } from "@/lib/plans/price";

export const metadata = { title: "Plans & limits" };

const PER = { day: "/day", month: "/month", total: "" };
const INTERVAL = { free: "free", month: "/month", year: "/year", lifetime: "once" };

export default async function PlansAdmin({ params, searchParams }: PageProps<"/[lang]/admin/plans">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const editId = sp(await searchParams, "edit");
  const plans = await listPlans();
  const editing = plans.find((p) => p.id === editId);
  const base = `/${lang}/admin/plans`;
  const paid = plans.filter((p) => p.active && p.priceBdt > 0);
  return (
    <>
      <AdminHeader
        title="Plans & limits" text="What each plan includes; AI credits have their own page. Give a plan or credits to a user from their page in Users. Payments come later; until then plans are granted by hand."
        action={
          <Link href={`${base}?edit=new`} scroll={false} className={btnPrimary}>
            + New plan
          </Link>
        }
      />
      {(editing || editId === "new") && (
        <WindowAt closeHref={base} title={editing ? `Edit “${editing.nameEn}”` : "New plan"}>
          <PlanForm key={editing?.id ?? "new"} plan={editing} base={base} others={paid.map((p) => ({ slug: p.slug, price: p.priceBdt, months: planMonths(p) ?? 0 }))} credits={paid[0]?.credits ?? 0} />
        </WindowAt>
      )}
      {plans.length === 0 ? (
        <Empty>No plans yet.</Empty>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {plans.map((p) => (
            <li key={p.id} className="flex flex-col gap-2 relative rounded-3xl bg-card p-4 text-sm shadow-soft transition hover:shadow-hover">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">
                    {p.nameEn} <span className="font-normal text-muted-foreground">· {p.nameBn}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {p.slug} · {p.priceBdt ? `৳${p.priceBdt} ${INTERVAL[p.interval]}` : "free"}
                    {p.trialDays ? ` · ${p.trialDays}-day trial` : ""} · {p.credits} AI credits a month · {p.members} active
                  </p>
                </div>
                <span className="flex shrink-0 items-center gap-2">
                  <Badge value={p.active ? "active" : "inactive"} />
                  <Link href={`${base}?edit=${p.id}`} scroll={false} className="font-semibold after:absolute after:inset-0">
                    Edit
                  </Link>
                </span>
              </div>
              {p.features.some((f) => isFeature(f.feature)) ? (
                <ul className="flex flex-wrap gap-1.5">
                  {p.features.filter((f) => isFeature(f.feature)).map((f) => (
                    <li key={f.feature} className="rounded-full bg-muted px-2.5 py-1 text-xs">
                      {isFeature(f.feature) ? FEATURES[f.feature].en : f.feature}: <b>{f.limit === null ? "unlimited" : f.limit === 0 ? "off" : `${f.limit}${isFeature(f.feature) ? PER[FEATURES[f.feature].period] : ""}`}</b>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">Built-in free limits.</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
