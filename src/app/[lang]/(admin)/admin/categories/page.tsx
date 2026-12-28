import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { WindowAt } from "@/components/admin/admin-window";
import { CategoryForm } from "@/components/admin/forms/category-form";
import { AdminHeader, Badge, btnPrimary, Card } from "@/components/admin/ui";
import { sectionsWithCategories } from "@/lib/admin/queries";
import { sp } from "@/lib/admin/params";
import { Pencil } from "@/components/icons";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Categories" };

export default async function CategoriesAdmin({ params, searchParams }: PageProps<"/[lang]/admin/categories">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireRole(lang, "editor");
  const editId = sp(await searchParams, "edit");
  const sections = await sectionsWithCategories();
  const editing = sections.flatMap((s) => s.categories).find((c) => c.id === editId);
  const base = `/${lang}/admin/categories`;

  return (
    <>
      <AdminHeader
        title="Categories"
        text="Topics inside each section (e.g. Education › SSC)."
        action={
          <Link href={`${base}?edit=new`} scroll={false} className={btnPrimary}>
            + New category
          </Link>
        }
      />
      {(editing || editId === "new") && (
        <WindowAt closeHref={base} title={editing ? `Edit “${editing.nameEn}”` : "New category"}>
          <CategoryForm key={editing?.id ?? "new"} sections={sections.filter((s) => s.isActive)} category={editing} base={base} canDelete={roleAtLeast(user.role, "admin")} />
        </WindowAt>
      )}
      <div className="gap-4 md:columns-2 [&>*]:mb-4 [&>*]:break-inside-avoid">
        {sections.filter((s) => s.isActive).map((s) => (
          <Card key={s.id}>
            <h3 className="mb-2 flex items-center gap-2 font-bold text-brand-deep">
              {s.nameEn} <span className="text-sm font-normal text-muted-foreground">/{s.slug}</span>
              {s.requiresExpertReview && <Badge value="review">expert review</Badge>}
            </h3>
            <ul className="divide-y divide-border text-sm">
              {s.categories.map((c) => (
                <li key={c.id} className="relative -mx-2 flex min-h-11 items-center justify-between gap-2 rounded-xl px-2 py-2 transition hover:bg-muted/60">
                  <span className="min-w-0">
                    {c.parentId && <span className="text-muted-foreground">↳ </span>}
                    {c.nameBn} · {c.nameEn} <span className="text-xs text-muted-foreground">/{c.slug}</span>
                    {c.expertReview && !c.parentId && <> <Badge value="review">{c.expertReview} · expert review</Badge></>}
                    {!c.isActive && <span className="ml-2"><Badge value="draft">hidden</Badge></span>}
                  </span>
                  <Link href={`${base}?edit=${c.id}`} scroll={false} aria-label={`Edit ${c.nameEn}`} className="shrink-0 text-muted-foreground after:absolute after:inset-0">
                    <Pencil className="size-4" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
