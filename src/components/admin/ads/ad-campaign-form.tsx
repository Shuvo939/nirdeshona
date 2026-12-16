"use client";

import { useState } from "react";

import { saveAdCampaign } from "@/app/actions/ads";
import { ActionForm } from "@/components/admin/action-form";
import { input, Label } from "@/components/admin/ui";
import { UploadField } from "@/components/admin/upload-field";
import type { AdCreative, AdTargeting } from "@/lib/db/schema/ads";

type Kind = "image" | "text" | "html" | "adsense" | "gam" | "video" | "rich";
type Campaign = {
  id: string;
  name: string;
  advertiser: string | null;
  status: "draft" | "active" | "paused" | "ended";
  kind: Kind;
  slots: string[];
  priority: number;
  weight: number;
  startsAt: string | null;
  endsAt: string | null;
  targeting: AdTargeting;
  creative: AdCreative;
  capPerDay: number;
  dailyLimit: number;
  totalLimit: number;
};

const KINDS: { v: Kind; label: string; hint: string }[] = [
  { v: "image", label: "Image banner", hint: "Your own picture with a link (a wide version for laptops is optional)." },
  { v: "video", label: "Video", hint: "A short video (MP4 or WebM, up to 30 MB, or a link to one). Plays muted; tap for sound." },
  { v: "rich", label: "Combined", hint: "Picture or video on top, then logo, headline, text and a button, on your colour." },
  { v: "text", label: "Text card", hint: "Headline, a line of text, a small logo and a button." },
  { v: "html", label: "Partner code", hint: "Banner code from a partner, run in a sealed box (no access to the site or accounts)." },
  { v: "adsense", label: "Google AdSense unit", hint: "An ad unit from your AdSense account." },
  { v: "gam", label: "Google Ad Manager unit", hint: "An ad unit path and sizes from Ad Manager." },
];

/** "2026-12-17T10:00:00.000Z" → "2026-12-17T16:00" (Bangladesh time, for datetime-local). */
const local = (iso: string | null) => (iso ? new Date(Date.parse(iso) + 6 * 3600_000).toISOString().slice(0, 16) : "");
const box = "flex items-center gap-2 rounded-xl bg-muted/60 px-3 py-2 text-sm";

export function AdCampaignForm({ campaign: c, slots, adsense, base }: { campaign: Campaign | null; slots: { key: string; label: string }[]; adsense: boolean; base: string }) {
  const [kind, setKind] = useState<Kind>(c?.kind ?? "image");
  const k = c?.creative ?? {};
  const [media, setMedia] = useState<"image" | "video">(k.media ?? "image");
  const [bg, setBg] = useState(k.bg ?? "");
  const t = c?.targeting ?? {};
  const has = (list: string[] | undefined, v: string) => !!list?.includes(v);
  return (
    <ActionForm action={saveAdCampaign} redirectTo={base} submitLabel={c ? "Save campaign" : "Create campaign"}>
      {(s) => (
        <>
          <input type="hidden" name="id" value={c?.id ?? ""} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Label text="Name" hint="For you; visitors never see it" error={s?.fieldErrors?.name}>
              <input name="name" defaultValue={c?.name} required className={input} />
            </Label>
            <Label text="Advertiser" hint="Optional">
              <input name="advertiser" defaultValue={c?.advertiser ?? ""} className={input} />
            </Label>
            <Label text="Status">
              <select name="status" defaultValue={c?.status ?? "draft"} className={input}>
                <option value="draft">Draft (not shown)</option>
                <option value="active">Running</option>
                <option value="paused">Paused</option>
                <option value="ended">Ended</option>
              </select>
            </Label>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Type</legend>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {KINDS.map((x) => (
                <label key={x.v} className={`flex cursor-pointer items-start gap-2.5 rounded-xl p-3 text-sm ring-1 ${kind === x.v ? "bg-card ring-2 ring-foreground" : "bg-muted/60 ring-transparent"}`}>
                  <input type="radio" name="kind" value={x.v} checked={kind === x.v} onChange={() => setKind(x.v)} className="mt-0.5 size-4" />
                  <span>
                    <b>{x.label}</b>
                    <span className="block text-xs text-muted-foreground">{x.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* What is shown */}
          {kind === "rich" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Label text="On top">
                <select name="media" value={media} onChange={(e) => setMedia(e.target.value as "image" | "video")} className={input}>
                  <option value="image">Picture</option>
                  <option value="video">Video</option>
                </select>
              </Label>
              <Label text="Background colour" hint="Optional, e.g. #0f172a">
                <span className="flex items-center gap-2">
                  <input type="color" value={bg || "#ffffff"} onChange={(e) => setBg(e.target.value)} className="h-10 w-12 shrink-0 rounded-lg border border-border" />
                  <input name="bg" value={bg} onChange={(e) => setBg(e.target.value)} placeholder="#ffffff" className={input} />
                </span>
              </Label>
              <Label text="Logo (optional)">
                <UploadField name="logoKey" folder="ads" defaultKey={k.logoKey} />
              </Label>
            </div>
          )}
          {(kind === "video" || (kind === "rich" && media === "video")) && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Label text="Video file" hint="MP4 or WebM, up to 30 MB. Short (6–30 s) works best." error={s?.fieldErrors?.videoKey}>
                <UploadField name="videoKey" folder="ads" kind="file" accept="video/mp4,video/webm" defaultKey={k.videoKey} />
              </Label>
              <Label text="…or a video address" hint="https:// link to an .mp4 or .webm file (not a YouTube page)" error={s?.fieldErrors?.videoUrl}>
                <input name="videoUrl" type="url" defaultValue={k.videoUrl ?? ""} placeholder="https://" className={input} />
              </Label>
              <Label text="Cover picture (shown before it plays)">
                <UploadField name="posterKey" folder="ads" defaultKey={k.posterKey} />
              </Label>
              <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium">
                <input type="checkbox" name="loop" defaultChecked={k.loop !== false} className="size-4" /> Play again at the end
              </label>
            </div>
          )}
          {(kind === "image" || kind === "text" || kind === "video" || kind === "rich") && (
            <div className="grid gap-3 sm:grid-cols-2">
              {(kind === "image" || kind === "text" || (kind === "rich" && media === "image")) && (
                <Label text={kind === "text" ? "Logo (optional)" : "Picture (phones and default)"} error={s?.fieldErrors?.imageKey}>
                  <UploadField name="imageKey" folder="ads" defaultKey={k.imageKey} />
                </Label>
              )}
              {kind === "image" && (
                <Label text="Wide image for laptops (optional)">
                  <UploadField name="imageWideKey" folder="ads" defaultKey={k.imageWideKey} />
                </Label>
              )}
              <Label text={kind === "image" ? "Alt text" : kind === "video" ? "Caption (optional)" : "Headline"} error={s?.fieldErrors?.title}>
                <input name="title" defaultValue={k.title ?? ""} className={input} />
              </Label>
              {(kind === "text" || kind === "rich") && (
                <Label text="Text">
                  <textarea name="body" rows={2} defaultValue={k.body ?? ""} className={input} />
                </Label>
              )}
              {kind !== "image" && (
                <Label text="Button">
                  <input name="cta" defaultValue={k.cta ?? ""} placeholder="Learn more" className={input} />
                </Label>
              )}
              <Label text="Link" hint="Full address. Clicks are counted, then the visitor goes here." error={s?.fieldErrors?.url}>
                <input name="url" type="url" defaultValue={k.url ?? ""} placeholder="https://" className={input} />
              </Label>
            </div>
          )}
          {kind === "html" && (
            <div className="grid gap-3">
              <Label text="Partner code" hint="HTML and scripts. It runs in a sandbox without access to this site's pages, cookies or accounts." error={s?.fieldErrors?.html}>
                <textarea name="html" rows={6} defaultValue={k.html ?? ""} className={`${input} font-mono text-xs`} />
              </Label>
              <Label text="Height (pixels)">
                <input name="htmlHeight" type="number" min={50} max={800} defaultValue={k.htmlHeight ?? 250} className={input} />
              </Label>
            </div>
          )}
          {kind === "adsense" && (
            <div className="grid gap-3 sm:grid-cols-2">
              {!adsense && <p className="rounded-xl bg-warning-soft p-3 text-sm sm:col-span-2">Add your AdSense publisher id in Ads → Settings first.</p>}
              <Label text="Ad unit id (data-ad-slot)" hint="AdSense → Ads → By ad unit → the digits in the code." error={s?.fieldErrors?.adsenseSlot}>
                <input name="adsenseSlot" inputMode="numeric" defaultValue={k.adsenseSlot ?? ""} className={input} />
              </Label>
              <Label text="Format">
                <select name="adsenseFormat" defaultValue={k.adsenseFormat ?? "auto"} className={input}>
                  <option value="auto">Responsive (auto)</option>
                  <option value="fluid">In-feed / in-article (fluid)</option>
                  <option value="rectangle">Rectangle</option>
                  <option value="horizontal">Horizontal</option>
                  <option value="vertical">Vertical</option>
                </select>
              </Label>
            </div>
          )}
          {kind === "gam" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Label text="Ad unit path" hint="e.g. /1234567/nirdeshona_home" error={s?.fieldErrors?.gamPath}>
                <input name="gamPath" defaultValue={k.gamPath ?? ""} className={input} />
              </Label>
              <Label text="Sizes" hint="e.g. 320x100, 728x90">
                <input name="gamSizes" defaultValue={k.gamSizes ?? ""} className={input} />
              </Label>
            </div>
          )}

          {/* Where */}
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Places {s?.fieldErrors?.slots && <span className="text-danger">— {s.fieldErrors.slots}</span>}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {slots.map((x) => (
                <label key={x.key} className={box}>
                  <input type="checkbox" name="slots" value={x.key} defaultChecked={c?.slots.includes(x.key) ?? false} className="size-4" /> {x.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-2">
            <Label text="Only under these pages" hint="Optional, one per line or comma: /blog, /exams, /health">
              <textarea name="include" rows={2} defaultValue={(t.include ?? []).join("\n")} className={input} />
            </Label>
            <Label text="Never under these pages" hint="Optional">
              <textarea name="exclude" rows={2} defaultValue={(t.exclude ?? []).join("\n")} className={input} />
            </Label>
          </div>

          {/* Who */}
          <fieldset className="grid gap-3">
            <legend className="mb-1 text-sm font-semibold">Who sees it</legend>
            <Label text="Audience">
              <select name="audience" defaultValue={t.audience ?? "all"} className={input}>
                <option value="all">Everyone</option>
                <option value="guests">Visitors who are not signed in</option>
                <option value="members">Signed-in members</option>
              </select>
            </Label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["locales", "bn", "Bangla pages"],
                  ["locales", "en", "English pages"],
                  ["devices", "mobile", "Phones"],
                  ["devices", "desktop", "Laptops"],
                  ["kinds", "student", "Students"],
                  ["kinds", "teacher", "Teachers"],
                  ["kinds", "general", "General readers"],
                  ["groups", "science", "Science group"],
                  ["groups", "commerce", "Business studies"],
                  ["groups", "humanities", "Humanities"],
                ] as const
              ).map(([name, v, label]) => (
                <label key={`${name}-${v}`} className={box}>
                  <input type="checkbox" name={name} value={v} defaultChecked={has(t[name], v)} className="size-4" /> {label}
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">Nothing ticked in a row = everyone. Member kinds, levels and groups only match signed-in members (from their own setup answers).</p>
            <Label text="Levels" hint="Optional level slugs: ssc, hsc, admission, class-8 …">
              <input name="levels" defaultValue={(t.levels ?? []).join(", ")} className={input} />
            </Label>
          </fieldset>

          {/* When and how much */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Label text="Starts (Bangladesh time)" hint="Empty = now">
              <input type="datetime-local" name="startsAt" defaultValue={local(c?.startsAt ?? null)} className={input} />
            </Label>
            <Label text="Ends (Bangladesh time)" hint="Empty = no end" error={s?.fieldErrors?.endsAt}>
              <input type="datetime-local" name="endsAt" defaultValue={local(c?.endsAt ?? null)} className={input} />
            </Label>
            <Label text="Priority" hint="0–100; higher wins a place">
              <input name="priority" type="number" min={0} max={100} defaultValue={c?.priority ?? 0} className={input} />
            </Label>
            <Label text="Weight" hint="1–100; share among equal priority">
              <input name="weight" type="number" min={1} max={100} defaultValue={c?.weight ?? 1} className={input} />
            </Label>
            <Label text="Per visitor a day" hint="0 = no cap (counted in their browser)">
              <input name="capPerDay" type="number" min={0} max={100} defaultValue={c?.capPerDay ?? 0} className={input} />
            </Label>
            <Label text="Impressions a day" hint="0 = no cap (approximate)">
              <input name="dailyLimit" type="number" min={0} defaultValue={c?.dailyLimit ?? 0} className={input} />
            </Label>
            <Label text="Impressions in total" hint="0 = no cap (approximate)">
              <input name="totalLimit" type="number" min={0} defaultValue={c?.totalLimit ?? 0} className={input} />
            </Label>
          </div>
        </>
      )}
    </ActionForm>
  );
}
