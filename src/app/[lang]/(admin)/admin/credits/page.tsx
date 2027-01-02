import { notFound } from "next/navigation";

import { CreditsForm, GiftForm } from "@/components/admin/forms/credits-form";
import { PackForm } from "@/components/admin/forms/purchase-forms";
import { GiveBack } from "@/components/admin/give-back";
import { AdminHeader, btnGhost, Card, Empty, input, Pager, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { ACTIONS, creditBalance, creditHistory, isAction } from "@/lib/credits";
import { creditsAdmin, findPeople } from "@/lib/credits/admin";
import { allPacks, pendingPurchases } from "@/lib/purchases";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { creditText, whyText } from "@/lib/i18n/credits";

export const metadata = { title: "AI credits" };

/** The owner's page for AI credits: how many, what they buy, gifts, and any one person's whole ledger. */
export default async function CreditsAdmin({ params, searchParams }: PageProps<"/[lang]/admin/credits">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const q = await searchParams;
  const who = sp(q, "user")?.trim() ?? "";
  const page = Math.max(1, Number(sp(q, "page")) || 1);
  const [d, packs, waiting, person] = await Promise.all([creditsAdmin(), allPacks(), pendingPurchases(), who ? findPeople([who]).then((r) => r.found[0] ?? null) : null]);
  const ledger = person ? await Promise.all([creditBalance(person.id), creditHistory(person.id, { page })]) : null;
  const kinds = creditText("en").kinds;

  return (
    <>
      <AdminHeader title="AI credits" text="One credit covers at most ৳0.05 of AI cost. Members never see that figure, only their credits." action={<Link href={`/${lang}/admin/purchases`} className={btnGhost}>Purchase requests ({waiting})</Link>} />
      {d.wrong.length > 0 && (
        <div role="alert" className="mb-5 rounded-2xl bg-danger-soft p-4 text-sm text-danger">
          The balance of {d.wrong.length} member(s) doesn&apos;t match the ledger:{" "}
          {d.wrong.slice(0, 5).map((w) => (
            <Link key={w.userId} href={`/${lang}/admin/credits?user=${encodeURIComponent(w.userId)}`} className="mr-2 font-semibold underline">
              {w.userId} ({w.grants} against {w.ledger})
            </Link>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-5">
        <Card>
          <h2 className="mb-4 font-semibold">Credits and prices</h2>
          <CreditsForm free={d.free} pro={d.pro} trial={d.trial} plans={d.plans} prices={d.prices} />
        </Card>
        <Card>
          <h2 className="font-semibold">Credit packs</h2>
          <p className="mb-2 mt-1 text-sm text-muted-foreground">Sold beside the plans on the pricing page. What people already bought keeps its own numbers.</p>
          <div className="divide-y divide-border">
            {packs.map((p) => (
              <div key={p.id} className="py-4">
                <PackForm pack={p} />
              </div>
            ))}
            <details className="py-4">
              <summary className="cursor-pointer text-sm font-semibold">New pack</summary>
              <div className="mt-3">
                <PackForm />
              </div>
            </details>
          </div>
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">Gift credits</h2>
          <GiftForm />
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">One member&apos;s ledger</h2>
          <form className="flex flex-wrap gap-2">
            <input name="user" defaultValue={who} placeholder="Username or e-mail" aria-label="Username or e-mail" className={`${input} max-w-xs`} />
            <button className={btnGhost}>Show</button>
          </form>
          {who && !person && <p className="mt-3 text-sm text-danger">No member with that name.</p>}
          {person && ledger && (
            <p className="mt-3 text-sm">
              <Link href={`/${lang}/admin/users/${encodeURIComponent(person.id)}`} className="font-semibold underline">
                {person.name}
              </Link>{" "}
              has {ledger[0].total} credits: {ledger[0].plan} of {ledger[0].planAmount} from the plan, {ledger[0].bought} bought or gifted.
            </p>
          )}
        </Card>
        {person && ledger && (
          <>
            {ledger[1].rows.length === 0 ? (
              <Empty>No credits used or added yet.</Empty>
            ) : (
              <Table head={["When", "What", "For", "Change", "After", ""]}>
                {ledger[1].rows.map((r) => (
                  <tr key={r.id} className="tabular-nums">
                    <td className="px-4 py-2.5">{formatDate(r.at, "en", true)}</td>
                    <td className="px-4 py-2.5">{kinds[r.kind]}</td>
                    <td className="px-4 py-2.5">{r.action && isAction(r.action) ? ACTIONS[r.action].en : "—"}{r.why && <span className="block text-xs text-muted-foreground">{whyText(r.why, "en")}</span>}{r.ref && <span className="block text-xs text-muted-foreground">{r.ref}</span>}</td>
                    <td className="px-4 py-2.5 font-semibold">{r.delta > 0 ? `+${r.delta}` : r.delta}</td>
                    <td className="px-4 py-2.5">{r.balance}</td>
                    <td className="px-4 py-2.5 text-right">{r.kind === "use" && r.chargeId && !r.back && <GiveBack chargeId={r.chargeId} credits={-r.delta} />}</td>
                  </tr>
                ))}
              </Table>
            )}
            <Pager page={page} pages={ledger[1].pages} hrefFor={(p) => `/${lang}/admin/credits?user=${encodeURIComponent(who)}&page=${p}`} />
          </>
        )}
      </div>
    </>
  );
}
