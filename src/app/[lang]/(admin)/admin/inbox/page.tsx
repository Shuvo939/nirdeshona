import { ExternalLink, Mail } from "@/components/icons";
import { notFound } from "next/navigation";

import { InboxActions } from "@/components/admin/inbox-actions";
import { AdminHeader, AdminTabs, Badge, Empty, Pager } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { listMessages } from "@/lib/admin/queries";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Inbox" };

function safeDecode(s: string) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

const TABS = [
  { v: "new", label: "New" },
  { v: "read", label: "Read" },
  { v: "archived", label: "Archived" },
  { v: "all", label: "All" },
];

export default async function InboxAdmin({ params, searchParams }: PageProps<"/[lang]/admin/inbox">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const me = await requireRole(lang, "editor");
  const s = await searchParams;
  const status = sp(s, "status") ?? "new";
  const page = pageOf(s);
  const { rows, pages } = await listMessages(status, page);
  const base = `/${lang}/admin/inbox`;

  return (
    <>
      <AdminHeader
        title="Inbox"
        text="Messages from the contact form and “report a mistake” links."
        tabs={<AdminTabs label="Status" items={TABS.map((t) => ({ href: qs(base, { status: t.v }), label: t.label, active: status === t.v }))} />}
      />
      {rows.length === 0 ? (
        <Empty>No messages here.</Empty>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((m) => (
            <li key={m.id} className={"rounded-3xl bg-card p-4 shadow-soft sm:p-5"}>
              <div className="flex flex-wrap items-center gap-2">
                <Badge value={m.topic} />
                {m.status === "new" && <Badge value="new">new</Badge>}
                <span className="font-semibold">{m.name}</span>
                <a href={`mailto:${m.email}?subject=${encodeURIComponent("Re: Nirdeshona")}`} className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                  <Mail className="size-3.5" /> {m.email}
                </a>
                <span className="ml-auto text-xs text-muted-foreground">{formatDate(m.createdAt, "en", true)}</span>
              </div>
              {m.pageUrl && (
                <a href={m.pageUrl} target="_blank" rel="noopener" className="mt-2 inline-flex items-center gap-1 break-all text-sm text-muted-foreground hover:text-primary">
                  <ExternalLink className="size-3.5 shrink-0" /> {safeDecode(m.pageUrl)}
                </a>
              )}
              <p className="mt-3 whitespace-pre-wrap rounded-2xl bg-muted p-4 text-sm leading-relaxed">{m.message}</p>
              <div className="mt-3">
                <InboxActions id={m.id} status={m.status} canDelete={roleAtLeast(me.role, "admin")} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} pages={pages} hrefFor={(p) => qs(base, { status, page: p })} />
    </>
  );
}
