import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { PlanForm } from "@/components/admin/forms/plan-form";
import { AdminHeader, Badge, Card, Empty } from "@/components/admin/ui";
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
      <AdminHeader title="Plans & limits" text="What each plan includes; AI credits have their own page. Give a plan or credits to a user from their page in Users. Payments come later; until then plans are granted by hand." />
      <Card className="mb-6">
        <h2 className="mb-3 font-semibold">{editing ? `Edit “${editing.nameEn}”` : "New plan"}</h2>
        <PlanForm key={editing?.id ?? "new"} plan={editing} base={base} others={paid.map((p) => ({ slug: p.slug, price: p.priceBdt, months: planMonths(p) ?? 0 }))} credits={paid[0]?.credits ?? 0} />
      </Card>
      {plans.length === 0 ? (
        <Empty>No plans yet.</Empty>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {plans.map((p) => (
            <li key={p.id} className="flex flex-col gap-2 rounded-2xl bg-card p-4 text-sm shadow-soft">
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
                  <Link href={`${base}?edit=${p.id}`} className="text-primary">
                    Edit
                  </Link>
                </span>
              </div>
              {p.features.length > 0 ? (
                <ul className="flex flex-wrap gap-1.5">
                  {p.features.map((f) => (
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
