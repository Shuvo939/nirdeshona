"use client";

import { useRouter } from "next/navigation";
import { removeOpening, saveOpening } from "@/app/actions/work";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Card, input, Label } from "@/components/admin/ui";
import { AREA_LABEL_EN, AREAS, KINDS } from "@/lib/work/rules";

export type OpeningDraft = {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string;
  area: string;
  kind: string;
  location: string;
  summaryBn: string;
  summaryEn: string;
  applyUntil: string | null;
  status: string;
  sort: number;
};

export function OpeningForm({ o, base, applications }: { o?: OpeningDraft; base: string; applications?: number }) {
  const router = useRouter();
  return (
    <ActionForm
      action={saveOpening}
      redirectTo={`${base}/{id}`}
      submitLabel={o ? "Save opening" : "Create opening"}
      className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]"
      extraButtons={
        o ? (
          <ConfirmButton
            onConfirm={async () => {
              await removeOpening(o.id);
              router.push(base);
            }}
          >
            {applications ? "Close" : "Delete"}
          </ConfirmButton>
        ) : undefined
      }
    >
      {(s) => {
        const e = s?.fieldErrors ?? {};
        return (
          <>
            <input type="hidden" name="id" value={o?.id ?? ""} />
            <Card className="flex flex-col gap-3">
              <Label text="Title (বাংলা)" error={e.titleBn}>
                <input name="titleBn" required defaultValue={o?.titleBn} placeholder="প্রশ্ন প্রণেতা — এইচএসসি পদার্থবিজ্ঞান" className={input} />
              </Label>
              <Label text="Title (English)" hint="Also used for the address" error={e.titleEn}>
                <input name="titleEn" defaultValue={o?.titleEn} placeholder="Question setter — HSC Physics" className={input} />
              </Label>
              <Label text="Description (বাংলা, Markdown)" hint="What the work is, who you look for, time needed, paid or volunteer" error={e.summaryBn}>
                <textarea name="summaryBn" rows={12} defaultValue={o?.summaryBn} className={input} />
              </Label>
              <Label text="Description (English, Markdown)" hint="Empty = the Bangla text is shown" error={e.summaryEn}>
                <textarea name="summaryEn" rows={6} defaultValue={o?.summaryEn} className={input} />
              </Label>
            </Card>
            <Card className="flex h-fit flex-col gap-3">
              <Label text="Status" hint="Only open roles take applications">
                <select name="status" defaultValue={o?.status ?? "draft"} className={input}>
                  {["draft", "open", "closed"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Label>
              <Label text="Area">
                <select name="area" defaultValue={o?.area ?? "content"} className={input}>
                  {AREAS.map((x) => (
                    <option key={x} value={x}>
                      {AREA_LABEL_EN[x]}
                    </option>
                  ))}
                </select>
              </Label>
              <Label text="Kind">
                <select name="kind" defaultValue={o?.kind ?? "volunteer"} className={input}>
                  {KINDS.map((x) => (
                    <option key={x} value={x}>
                      {x.replace("_", "-")}
                    </option>
                  ))}
                </select>
              </Label>
              <Label text="Location" hint="Empty = remote" error={e.location}>
                <input name="location" defaultValue={o?.location} placeholder="Dhaka" className={input} />
              </Label>
              <Label text="Apply by (last day)" hint="Empty = until you close it" error={e.applyUntil}>
                <input name="applyUntil" type="date" defaultValue={o?.applyUntil ?? ""} className={input} />
              </Label>
              <Label text="Order" hint="Lower comes first" error={e.sort}>
                <input name="sort" type="number" min={0} max={999} defaultValue={o?.sort ?? 0} className={input} />
              </Label>
              <Label text="Address" hint="Empty = from the English title" error={e.slug}>
                <input name="slug" defaultValue={o?.slug} className={input} />
              </Label>
            </Card>
          </>
        );
      }}
    </ActionForm>
  );
}
