/*
 * Browser storage that belongs to one account. Two people can share a browser (a family phone, a
 * school lab): anything personal kept in localStorage must carry the account id in its key, and is
 * wiped when that person signs out, so the next account never sees it.
 */

/** Key prefixes of per-account data (plus the old unscoped keys, cleared once). */
const ACCOUNT_PREFIXES = ["nd.prefs.", "nd.ui", "nd.chat.", "nd.study.", "nd.blog.", "nd.feed.", "nd-recent-searches", "nd.sathi.", "nd.push.", "nd.help.chat", "nd.mine."];

/** `nd.chat.heads.v2:<userId>` — a key that only this account reads. */
export function accountKey(base: string, userId: string): string {
  return `${base}:${userId}`;
}

/** Remove every per-account key from this browser (sign-out, or a different account signed in). */
export function forgetAccountStorage(): void {
  try {
    // The person's own PDFs (lib/browser/pdf-shelf).
    globalThis.indexedDB?.deleteDatabase("nd-pdf");
    // The photo last worked on (lib/browser/photo-desk).
    globalThis.indexedDB?.deleteDatabase("nd-photo");
    // Photos of their written pages (lib/browser/page-photos).
    globalThis.indexedDB?.deleteDatabase("nd-page-photos");
    // The files of their applications (lib/browser/pack-files).
    globalThis.indexedDB?.deleteDatabase("nd-pack");
    // The files Disha loaded for this class and these subjects (lib/browser/disha-worker).
    void globalThis.caches?.delete("nd-disha").catch(() => {});
  } catch {
    /* private mode */
  }
  for (const store of [safe(() => localStorage), safe(() => sessionStorage)]) {
    if (!store) continue;
    try {
      const keys: string[] = [];
      for (let i = 0; i < store.length; i++) {
        const k = store.key(i);
        if (k && ACCOUNT_PREFIXES.some((p) => k.startsWith(p))) keys.push(k);
      }
      for (const k of keys) store.removeItem(k);
    } catch {
      /* private mode */
    }
  }
}

const LAST = "nd.account.last";

/**
 * Call once a page knows who is signed in. When the account differs from the last one seen in this
 * browser (signed in as someone else without signing out first), the previous account's data goes.
 */
export function noteAccount(userId: string | null): void {
  if (!userId) return;
  try {
    const last = localStorage.getItem(LAST);
    if (last && last !== userId) forgetAccountStorage();
    if (last !== userId) localStorage.setItem(LAST, userId);
  } catch {
    /* private mode */
  }
}

function safe<T>(get: () => T): T | null {
  try {
    return get();
  } catch {
    return null;
  }
}
