import { AdminTabs } from "@/components/admin/ui";

const TABS = [
  ["", "Quotes"],
  ["/sources", "Check sources"],
  ["/authors", "Authors"],
  ["/tags", "Tags"],
  ["/daily", "Quote of the day"],
  ["/import", "Import"],
  ["/repeats", "Repeats"],
  ["/numbers", "Numbers"],
] as const;

export function QuoteTabs({ lang, on }: { lang: string; on: (typeof TABS)[number][0] }) {
  return <AdminTabs label="Quotes" items={TABS.map(([to, label]) => ({ href: `/${lang}/admin/quotes${to}`, label, active: on === to }))} />;
}
