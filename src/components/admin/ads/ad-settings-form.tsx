"use client";

import { saveAdSettingsAction } from "@/app/actions/ads";
import { ActionForm } from "@/components/admin/action-form";
import { input, Label } from "@/components/admin/ui";
import type { AdSettings } from "@/lib/db/schema/ads";

const check = "flex items-start gap-2.5 rounded-xl bg-muted/60 p-3 text-sm";

export function AdSettingsForm({ settings: s, slots }: { settings: AdSettings; slots: { key: string; label: string; hint: string }[] }) {
  return (
    <ActionForm action={saveAdSettingsAction} submitLabel="Save settings">
      {(st) => (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className={check}>
              <input type="checkbox" name="enabled" defaultChecked={s.enabled} className="mt-0.5 size-4" />
              <span>
                <b>Show ads on the site</b>
                <span className="block text-xs text-muted-foreground">Off = no ad anywhere (campaigns stay ready).</span>
              </span>
            </label>
            <label className={check}>
              <input type="checkbox" name="members" defaultChecked={s.members} className="mt-0.5 size-4" />
              <span>
                <b>Members see ads too</b>
                <span className="block text-xs text-muted-foreground">Guests always do. A plan with “Ad-free” (Plans &amp; limits) hides them for its members.</span>
              </span>
            </label>
          </div>
          <Label text="Most ads on one page" hint="1–10. Extra places on the page stay empty.">
            <input name="perPage" type="number" min={1} max={10} defaultValue={s.perPage} className={input} />
          </Label>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-semibold">Places that may show ads</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {slots.map((x) => (
                <label key={x.key} className={check}>
                  <input type="checkbox" name="slotsOn" value={x.key} defaultChecked={!s.offSlots.includes(x.key)} className="mt-0.5 size-4" />
                  <span>
                    <b>{x.label}</b>
                    <span className="block text-xs text-muted-foreground">{x.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-2">
            <Label text="Label above ads (Bangla)">
              <input name="labelBn" defaultValue={s.labelBn} className={input} />
            </Label>
            <Label text="Label above ads (English)">
              <input name="labelEn" defaultValue={s.labelEn} className={input} />
            </Label>
          </div>
          <h3 className="mt-2 font-semibold">Google AdSense</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Label text="Publisher id" hint="From AdSense → Account → Account information." error={st?.fieldErrors?.adsenseClient}>
              <input name="adsenseClient" defaultValue={s.adsenseClient} placeholder="ca-pub-1234567890123456" className={input} />
            </Label>
            <label className={check}>
              <input type="checkbox" name="autoAds" defaultChecked={s.autoAds} className="mt-0.5 size-4" />
              <span>
                <b>Allow Auto ads</b>
                <span className="block text-xs text-muted-foreground">Google may place extra ads by itself on pages where ads are allowed. Choose formats in AdSense. Off = only the places above.</span>
              </span>
            </label>
          </div>
          <h3 className="mt-2 font-semibold">Google Ad Manager</h3>
          <Label text="Network code" hint="Digits from Ad Manager → Admin → Global settings (optional)." error={st?.fieldErrors?.gamNetwork}>
            <input name="gamNetwork" defaultValue={s.gamNetwork} className={input} />
          </Label>
          <Label text="More ads.txt lines" hint="One per line, as your partners give them. The AdSense line is added from the publisher id.">
            <textarea name="adsTxt" rows={4} defaultValue={s.adsTxt} className={`${input} font-mono text-xs`} />
          </Label>
        </>
      )}
    </ActionForm>
  );
}
