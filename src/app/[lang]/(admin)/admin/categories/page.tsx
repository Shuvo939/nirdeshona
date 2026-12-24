import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { CategoryForm } from "@/components/admin/forms/category-form";
import { AdminHeader, Badge, Card } from "@/components/admin/ui";
import { sectionsWithCategories } from "@/lib/admin/queries";
import { sp } from "@/lib/admin/params";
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
      <AdminHeader title="Categories" text="Topics inside each section (e.g. Education › SSC)." />
      <Card className="mb-6">
        <h2 className="mb-3 font-semibold">{editing ? `Edit “${editing.nameEn}”` : "Add a category"}</h2>
        <CategoryForm key={editing?.id ?? "new"} sections={sections.filter((s) => s.isActive)} category={editing} base={base} canDelete={roleAtLeast(user.role, "admin")} />
        {editing && <Link href={base} className="mt-3 inline-block text-sm text-primary">+ Add a new one instead</Link>}
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        {sections.filter((s) => s.isActive).map((s) => (
          <Card key={s.id}>
            <h3 className="mb-2 flex items-center gap-2 font-bold text-brand-deep">
              {s.nameEn} <span className="text-sm font-normal text-muted-foreground">/{s.slug}</span>
              {s.requiresExpertReview && <Badge value="review">expert review</Badge>}
            </h3>
            <ul className="divide-y divide-border text-sm">
              {s.categories.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                  <span>
                    {c.parentId && <span className="text-muted-foreground">↳ </span>}
                    {c.nameBn} · {c.nameEn} <span className="text-xs text-muted-foreground">/{c.slug}</span>
                    {c.expertReview && !c.parentId && <> <Badge value="review">{c.expertReview} · expert review</Badge></>}
                    {!c.isActive && <span className="ml-2"><Badge value="draft">hidden</Badge></span>}
                  </span>
                  <Link href={`${base}?edit=${c.id}`} className="text-primary">Edit</Link>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
