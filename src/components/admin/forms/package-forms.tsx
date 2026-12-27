"use client";

import { useState } from "react";

import { saveCoursePrice, savePackage } from "@/app/actions/packages";
import { ActionForm } from "@/components/admin/action-form";
import { input, Label } from "@/components/admin/ui";
import type { Audience } from "@/lib/db/schema";

const taka = (v: number) => `৳${v.toLocaleString("en-US")}`;
type Length = { accessDays: number | null; accessUntil: string | null };
export type SellCourse = Length & { id: string; slug: string; title: string; access: "free" | "mixed" | "pro"; status: string; priceBdt: number | null; compareBdt: number | null };
export type SellPackage = Length & { id: string; slug: string; audience: Audience; nameBn: string; nameEn: string; textBn: string | null; textEn: string | null; courseIds: string[]; proDays: number; credits: number; priceBdt: number | null; active: boolean; sort: number };

/** How long bought courses stay open: some days, until a date such as the exam, or for good. */
function LengthFields({ value, errors }: { value?: Length; errors?: Record<string, string> }) {
  const [kind, setKind] = useState(value?.accessUntil ? "until" : value?.accessDays ? "days" : value ? "forever" : "days");
  return (
    <>
      <Label text="Courses stay open">
        <select name="length" value={kind} onChange={(e) => setKind(e.target.value)} className={input}>
          <option value="days">For some days</option>
          <option value="until">Until a date (the exam)</option>
          <option value="forever">For good</option>
        </select>
      </Label>
      {kind === "days" && (
        <Label text="Days" hint="365 = a year" error={errors?.accessDays}>
          <input name="accessDays" type="number" min={1} max={3650} defaultValue={value?.accessDays ?? 365} className={input} />
        </Label>
      )}
      {kind === "until" && (
        <Label text="Last day" error={errors?.accessUntil}>
          <input name="accessUntil" type="date" defaultValue={value?.accessUntil ?? ""} className={input} />
        </Label>
      )}
    </>
  );
}

const AUDIENCE: Record<Audience, string> = { ssc: "SSC", hsc: "HSC", admission: "Admission", job: "Jobs", all: "Everyone" };

/** A package: whom it is for, what is in it, how long, and its price beside what the parts cost apart. */
export function PackageForm({ pack, courses, proPerDay, base }: { pack?: SellPackage; courses: SellCourse[]; proPerDay: number; base: string }) {
  const [inside, setInside] = useState<string[]>(pack?.courseIds ?? []);
  const [price, setPrice] = useState(pack?.priceBdt ?? 0);
  const [days, setDays] = useState(pack?.proDays ?? 0);
  const parts = courses.filter((c) => inside.includes(c.id));
  const unpriced = parts.filter((c) => !c.priceBdt);
  const apart = parts.reduce((n, c) => n + (c.priceBdt ?? 0), 0) + Math.round(proPerDay * days);
  return (
    <ActionForm action={savePackage} redirectTo={base} submitLabel={pack ? "Save package" : "Create package"}>
      {(s) => (
        <>
          <input type="hidden" name="id" value={pack?.id ?? ""} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Label text="For" hint="Shown first to this class">
              <select name="audience" defaultValue={pack?.audience ?? "hsc"} className={input}>
                {(Object.keys(AUDIENCE) as Audience[]).map((a) => (
                  <option key={a} value={a}>
                    {AUDIENCE[a]}
                  </option>
                ))}
              </select>
            </Label>
            <Label text="Name (Bangla)" error={s?.fieldErrors?.nameBn}>
              <input name="nameBn" required defaultValue={pack?.nameBn} className={input} />
            </Label>
            <Label text="Name (English)" error={s?.fieldErrors?.nameEn}>
              <input name="nameEn" required defaultValue={pack?.nameEn} className={input} />
            </Label>
            <Label text="Address" hint="hsc-2027" error={s?.fieldErrors?.slug}>
              <input name="slug" required defaultValue={pack?.slug} className={input} />
            </Label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Label text="One line about it (Bangla)">
              <input name="textBn" maxLength={300} defaultValue={pack?.textBn ?? ""} className={input} />
            </Label>
            <Label text="One line about it (English)">
              <input name="textEn" maxLength={300} defaultValue={pack?.textEn ?? ""} className={input} />
            </Label>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Courses in it</legend>
            {courses.length === 0 && <p className="text-sm text-muted-foreground">No course is Pro or mixed yet. Change a course below first.</p>}
            <div className="grid gap-1.5 sm:grid-cols-2">
              {courses.map((c) => (
                <label key={c.id} className="flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm">
                  <input type="checkbox" name="courseIds" value={c.id} checked={inside.includes(c.id)} onChange={(e) => setInside((x) => (e.target.checked ? [...x, c.id] : x.filter((i) => i !== c.id)))} className="size-4" />
                  <span className="min-w-0 flex-1 truncate">{c.title}</span>
                  <span className="text-xs text-muted-foreground">{c.priceBdt ? taka(c.priceBdt) : "no price"}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <LengthFields value={pack} errors={s?.fieldErrors} />
            <Label text="Days of Pro" hint="0 = none, 30 = a month" error={s?.fieldErrors?.proDays}>
              <input name="proDays" type="number" min={0} max={366} value={days} onChange={(e) => setDays(Number(e.target.value))} className={input} />
            </Label>
            <Label text="Extra AI credits" hint="On top of Pro's, for a year" error={s?.fieldErrors?.credits}>
              <input name="credits" type="number" min={0} defaultValue={pack?.credits ?? 0} className={input} />
            </Label>
            <Label text="Price (৳)" hint="Empty = not on sale" error={s?.fieldErrors?.priceBdt}>
              <input name="priceBdt" type="number" min={1} value={price || ""} onChange={(e) => setPrice(Number(e.target.value))} className={input} />
            </Label>
            <Label text="Order">
              <input name="sort" type="number" min={0} defaultValue={pack?.sort ?? 0} className={input} />
            </Label>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="active" defaultChecked={pack?.active ?? false} className="size-4" /> On sale
            </label>
            {(apart > 0 || unpriced.length > 0) && (
              <span className={price > 0 && !unpriced.length && price >= apart ? "font-semibold text-danger" : "text-muted-foreground"}>
                {unpriced.length > 0 ? `${unpriced.length} course${unpriced.length > 1 ? "s have" : " has"} no price of its own, so buyers see no saving.` : `Bought apart: ${taka(apart)}. ${price > 0 ? (price >= apart ? "The package costs as much or more." : `Buyers save ${taka(apart - price)} (${Math.round((1 - price / apart) * 100)}%).`) : ""}`}
              </span>
            )}
          </div>
        </>
      )}
    </ActionForm>
  );
}

/** One course: free or sold, its price and how long it stays open. */
export function CoursePriceForm({ course }: { course: SellCourse }) {
  const [access, setAccess] = useState(course.access);
  return (
    <ActionForm action={saveCoursePrice} submitLabel="Save">
      {(s) => (
        <>
          <input type="hidden" name="id" value={course.id} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Label text="Who can open it">
              <select name="access" value={access} onChange={(e) => setAccess(e.target.value as SellCourse["access"])} className={input}>
                <option value="free">Free: everyone</option>
                <option value="mixed">Mixed: some lessons sold</option>
                <option value="pro">The whole course sold</option>
              </select>
            </Label>
            <Label text="Price (৳)" hint="Empty = not sold alone" error={s?.fieldErrors?.priceBdt}>
              <input name="priceBdt" type="number" min={1} defaultValue={course.priceBdt || ""} className={input} />
            </Label>
            <Label text="Was (৳)" hint="Struck through" error={s?.fieldErrors?.compareBdt}>
              <input name="compareBdt" type="number" min={1} defaultValue={course.compareBdt || ""} className={input} />
            </Label>
            <LengthFields value={course.priceBdt ? course : undefined} errors={s?.fieldErrors} />
          </div>
        </>
      )}
    </ActionForm>
  );
}
