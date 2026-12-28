import { AdminTabs } from "./ui";

/** The pages about AI: which model does what, and what it costs. */
export function AiTabs({ lang, on }: { lang: string; on: "tasks" | "costs" }) {
  return (
    <AdminTabs
      label="AI"
      items={[
        { href: `/${lang}/admin/ai`, label: "Tasks", active: on === "tasks" },
        { href: `/${lang}/admin/ai/costs`, label: "Costs", active: on === "costs" },
      ]}
    />
  );
}
