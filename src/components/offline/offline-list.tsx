"use client";

import { useConfirm } from "@/components/ui/confirm";
import { DELETE_UI } from "@/lib/i18n/delete-strings";
import { CloudOff, Trash2, WifiOff } from "@/components/icons";
import { useEffect, useState } from "react";

import { listOffline, offlineSupported, removeOffline, type OfflinePage } from "@/lib/offline";

export type OfflineListLabels = { listTitle: string; listText: string; empty: string; remove: string };

/** Pages this device keeps for offline reading (they live in the browser, not on the server). */
export function OfflineList({ labels, locale }: { labels: OfflineListLabels; locale: string }) {
  const [confirm, dialog] = useConfirm((locale === "en" ? "en" : "bn"));
  const D = DELETE_UI[(locale === "en" ? "en" : "bn") === "en" ? "en" : "bn"];
  const [pages, setPages] = useState<OfflinePage[] | null>(null);
  useEffect(() => {
    if (!offlineSupported()) return;
    listOffline().then(setPages, () => setPages([]));
  }, []);
  if (pages === null) return null;

  return (
    <section className="rounded-3xl bg-card p-5 shadow-soft">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <WifiOff className="size-5" /> {labels.listTitle}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{labels.listText}</p>
      {pages.length === 0 ? (
        <p className="mt-4 flex items-center gap-2 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
          <CloudOff className="size-4 shrink-0" /> {labels.empty}
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {pages.map((p) => (
            <li key={p.path} className="flex items-center gap-2 rounded-2xl bg-muted/60 p-2 pl-4">
              {/* A plain link: offline, a full page load is what the service worker can answer. */}
              <a href={p.path} className="min-w-0 flex-1 py-1.5">
                <span className="block truncate font-medium">{p.title}</span>
                <span className="block text-xs text-muted-foreground">{new Date(p.savedAt).toLocaleDateString(locale === "en" ? "en-GB" : "bn-BD", { day: "numeric", month: "short", year: "numeric" })}</span>
              </a>
              <button
                type="button"
                aria-label={`${labels.remove}: ${p.title}`}
                title={labels.remove}
                onClick={async () => {
                  if (!(await confirm({ title: D.offlineTitle, text: D.offlineText, confirmLabel: D.delete }))) return;
                  await removeOffline(p.path);
                  setPages(await listOffline());
                }}
                className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-background hover:text-danger"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {dialog}
    </section>
  );
}
