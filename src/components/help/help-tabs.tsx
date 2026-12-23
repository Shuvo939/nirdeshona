"use client";

import { useEffect, useState, type ReactNode } from "react";


export const HELP_TAB_EVENT = "nd:help-tab";
export const HELP_TAB_KEY = "nd.helpTab";

/** Open a help-centre tab: switches in place on /help, or remembers it for /help to open. */
export function openHelpTab(key: string) {
  try {
    sessionStorage.setItem(HELP_TAB_KEY, key);
  } catch {}
  window.dispatchEvent(new CustomEvent(HELP_TAB_EVENT, { detail: key }));
}

/**
 * The help centre's tabs (home, topics, FAQ, ask, contact): separate panels switched in place,
 * like the blog's sections — the address stays /help. The header's links switch them too.
 */
export function HelpTabs({ tabs }: { tabs: { key: string; label?: string; icon?: ReactNode; body: ReactNode }[] }) {
  const [on, setOn] = useState(tabs[0]?.key);
  useEffect(() => {
    const pick = (k: string | null) => k && tabs.some((t) => t.key === k) && setOn(k);
    try {
      const saved = sessionStorage.getItem(HELP_TAB_KEY);
      sessionStorage.removeItem(HELP_TAB_KEY);
      queueMicrotask(() => pick(saved));
    } catch {}
    const onEvent = (e: Event) => {
      pick((e as CustomEvent<string>).detail);
      try {
        sessionStorage.removeItem(HELP_TAB_KEY);
      } catch {}
    };
    window.addEventListener(HELP_TAB_EVENT, onEvent);
    return () => window.removeEventListener(HELP_TAB_EVENT, onEvent);
  }, [tabs]);
  return (
    <div className="flex flex-col gap-4">
      {/* The tab row is the help centre's own nav (header on computers, the chip row on phones). */}
      {tabs.map((t) => (
        <div key={t.key} role="tabpanel" hidden={t.key !== on}>
          {t.body}
        </div>
      ))}
    </div>
  );
}
