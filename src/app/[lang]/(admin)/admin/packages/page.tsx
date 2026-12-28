import { asc, desc, ne } from "drizzle-orm";
import { notFound } from "next/navigation";

import { CoursePriceForm, PackageForm, type SellCourse, type SellPackage } from "@/components/admin/forms/package-forms";
import { WindowAt } from "@/components/admin/admin-window";
import { AdminHeader, Badge, btnPrimary, Card, Empty } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { courses } from "@/lib/db/schema";
import { isLocale } from "@/lib/i18n/config";
import { termText } from "@/lib/i18n/shop";
import { listPlans } from "@/lib/plans";
import { planDays } from "@/lib/plans/price";
import { allPackages, onSale, proPlan, termOf } from "@/lib/purchases";

export const metadata = { title: "Packages & course prices" };

const AUDIENCE = { ssc: "SSC", hsc: "HSC", admission: "Admission", job: "Jobs", all: "Everyone" };
/** The date in Dhaka as a date field wants it: 2027-06-30. */
const day = (d: Date | null) => (d ? new Date(d.getTime() + 6 * 3600_000).toISOString().slice(0, 10) : null);

/** Everything sold besides Pro itself: packages for each kind of reader, and single courses. */
export default async function PackagesPage({ params, searchParams }: PageProps<"/[lang]/admin/packages">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const editId = sp(await searchParams, "edit");
  const base = `/${lang}/admin/packages`;
  const [rows, list, plans] = await Promise.all([
    db.select({ id: courses.id, slug: courses.slug, title: courses.title, access: courses.access, status: courses.status, priceBdt: courses.priceBdt, compareBdt: courses.compareBdt, accessDays: courses.accessDays, accessUntil: courses.accessUntil }).from(courses).where(ne(courses.status, "archived")).orderBy(desc(courses.access), asc(courses.title)),
    allPackages(),
    listPlans(true),
  ]);
  const all: SellCourse[] = rows.map((c) => ({ ...c, accessUntil: day(c.accessUntil) }));
  const sold = all.filter((c) => c.access !== "free" && c.status === "published");
  const packs: SellPackage[] = list.map((p) => ({ ...p, accessUntil: day(p.accessUntil) }));
  const editing = packs.find((p) => p.id === editId);
  const pro = proPlan(plans);
  const proPerDay = pro ? pro.priceBdt / planDays(pro)! : 0;
  const money = (v: number) => `৳${v.toLocaleString("en-US")}`;
  const live = new Set(list.filter((p) => p.active && onSale(p)).flatMap((p) => p.courseIds));
  const stuck = sold.filter((c) => !onSale(rows.find((r) => r.id === c.id)!) && !live.has(c.id));

  return (
    <>
      <AdminHeader
        title="Packages & course prices"
        text="A course is paid for once and has its own length. A package brings courses, some Pro and credits together for one kind of reader."
        action={
          <Link href={`${base}?edit=new`} scroll={false} className={btnPrimary}>
            + New package
          </Link>
        }
      />
      <div className="flex flex-col gap-6">
        {stuck.length > 0 && (
          <p className="rounded-2xl bg-warning-soft p-4 text-sm text-warning">
            <b>Locked, but nobody can buy:</b> {stuck.map((c) => c.title).join(", ")}. Give a price below, or put it in a package on sale.
          </p>
        )}
        {(editing || editId === "new") && (
          <WindowAt closeHref={base} title={editing ? `Edit “${editing.nameEn}”` : "New package"}>
            <PackageForm key={editing?.id ?? `new${packs.length}`} pack={editing} courses={sold} proPerDay={proPerDay} base={base} />
          </WindowAt>
        )}
        {packs.length === 0 ? (
          <Empty>No packages yet. Buyers see the section once one is on sale.</Empty>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {list.map((p) => {
              const missing = p.courseIds.filter((id) => !sold.some((c) => c.id === id)).length;
              return (
                <li key={p.id} className="relative flex flex-col gap-1.5 rounded-3xl bg-card p-4 text-sm shadow-soft transition hover:shadow-hover">
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 font-semibold">
                      {p.nameEn} <span className="font-normal text-muted-foreground">· {p.nameBn}</span>
                    </p>
                    <span className="flex shrink-0 items-center gap-2">
                      <Badge value={p.active && onSale(p) && !missing ? "active" : "inactive"} />
                      <Link href={`${base}?edit=${p.id}`} scroll={false} className="font-semibold after:absolute after:inset-0">
                        Edit
                      </Link>
                    </span>
                  </div>
                  <p className="text-muted-foreground">
                    {AUDIENCE[p.audience]} · {p.priceBdt ? money(p.priceBdt) : "no price"} · {termText(termOf(p), "en")}
                  </p>
                  <p>{[...p.courseIds.map((id) => all.find((c) => c.id === id)?.title ?? "a course that is gone"), p.proDays && `${p.proDays} days of Pro`, p.credits && `${p.credits} credits`].filter(Boolean).join(", ")}</p>
                  {missing > 0 && <p className="text-danger">Not shown: {missing} of its courses is free, unpublished or gone.</p>}
                </li>
              );
            })}
          </ul>
        )}
        <Card>
          <h2 className="font-semibold">Course prices</h2>
          <p className="mb-2 mt-1 text-sm text-muted-foreground">
            In a mixed course, tick the lessons to sell on the course&apos;s own page. Pro and credit prices are in{" "}
            <Link href={`/${lang}/admin/plans`} className="underline underline-offset-2">Plans</Link> and{" "}
            <Link href={`/${lang}/admin/credits`} className="underline underline-offset-2">AI credits</Link>.
          </p>
          <div className="divide-y divide-border">
            {all.map((c) => (
              <details key={c.id} className="group py-1" data-course-price={c.slug}>
                <summary className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                  <span className="min-w-0 flex-1 truncate font-medium">{c.title}</span>
                  {c.status !== "published" && <Badge value={c.status} />}
                  <span className="shrink-0 text-muted-foreground">{c.access === "free" ? "Free" : `${c.access === "mixed" ? "Mixed" : "Sold"}, ${c.priceBdt ? `${money(c.priceBdt)}, ${termText(termOf(rows.find((r) => r.id === c.id)!), "en").toLowerCase()}` : "no price"}`}</span>
                </summary>
                <div className="pb-4 pt-2">
                  <CoursePriceForm course={c} />
                </div>
              </details>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
