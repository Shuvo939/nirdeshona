import { notFound } from "next/navigation";

import { DecidePurchase, PaymentHowForm } from "@/components/admin/forms/purchase-forms";
import { AdminHeader, AdminTabs, Badge, Card, Empty, Pager } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { paymentHow, pendingPurchases, purchaseList } from "@/lib/purchases";

export const metadata = { title: "Purchases" };

const termText = (i: { days: number | null; until?: string | null }) => (i.until ? `until ${formatDate(new Date(i.until), "en")}` : i.days ? `${i.days} days` : "for good");

/** Requests to buy plans, packages, courses and credit packs: approved here once the money has come. */
export default async function PurchasesPage({ params, searchParams }: PageProps<"/[lang]/admin/purchases">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const q = await searchParams;
  const view = sp(q, "view") === "decided" ? "decided" : "pending";
  const page = Math.max(1, Number(sp(q, "page")) || 1);
  const base = `/${lang}/admin/purchases`;
  const [{ rows, hasNext }, waiting, how] = await Promise.all([purchaseList(view, page), pendingPurchases(), paymentHow()]);
  const money = (v: number) => `৳${v.toLocaleString("en-US")}`;

  return (
    <>
      <AdminHeader
        title="Purchases"
        text="Approving starts the plan, opens the courses and adds the credits at once, and tells the buyer."
        tabs={<AdminTabs label="Purchases" items={[{ href: base, label: `Waiting (${waiting})`, active: view === "pending" }, { href: `${base}?view=decided`, label: "Decided", active: view === "decided" }]} />}
      />
      <div className="flex flex-col gap-4">
        {!how.bn && !how.en && <p className="rounded-2xl bg-warning-soft p-4 text-sm text-warning">Buyers don&apos;t see how to pay yet: write it below. Until then they are sent to the contact page.</p>}
        {rows.length === 0 && <Empty>{view === "pending" ? "No requests waiting." : "Nothing decided yet."}</Empty>}
        {rows.map(({ p, name, username, email }) => (
          <Card key={p.id}>
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
                <p className="font-semibold">
                  <Link href={`/${lang}/admin/users/${encodeURIComponent(p.userId)}`} className="underline-offset-2 hover:underline">
                    {name}
                  </Link>{" "}
                  <span className="font-normal text-muted-foreground">{username ? `@${username}` : email}</span>
                </p>
                <ul className="mt-2 text-sm">
                  {p.items.map((i) => (
                    <li key={`${i.kind}${i.id}`} className="tabular-nums">
                      {i.kind === "pack" ? `${i.nameEn} × ${i.qty}` : `${i.nameEn} (${termText(i)}${i.kind === "package" ? `; ${[...i.courses.map((c) => c.title), i.pro && `Pro ${i.pro.days} days`, i.credits && `${i.credits} credits`].filter(Boolean).join(", ")}` : ""})`}: {money(i.price * (i.kind === "pack" ? i.qty : 1))}
                    </li>
                  ))}
                </ul>
                {p.note && <p className="mt-2 break-words text-sm">Buyer&apos;s note: {p.note}</p>}
                {p.reason && <p className="mt-2 text-sm text-muted-foreground">Reason: {p.reason}</p>}
                <p className="mt-2 text-xs text-muted-foreground">
                  Asked {formatDate(p.createdAt, "en", true)}
                  {p.decidedAt && `, decided ${formatDate(p.decidedAt, "en", true)}`}
                </p>
              </div>
              <div className="flex flex-col items-start gap-3">
                <p className="text-2xl font-bold tabular-nums">{money(p.totalBdt)}</p>
                {p.status === "pending" ? <DecidePurchase id={p.id} total={money(p.totalBdt)} /> : <Badge value={p.status} />}
              </div>
            </div>
          </Card>
        ))}
        <Pager page={page} hasNext={hasNext} hrefFor={(n) => `${base}?view=${view}&page=${n}`} />
        <Card>
          <h2 className="font-semibold">How to pay</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">Shown to buyers before they send a request.</p>
          <PaymentHowForm bn={how.bn} en={how.en} />
        </Card>
      </div>
    </>
  );
}
