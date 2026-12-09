import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AddTermForm, MarkReviewedButton, ModerationTester, RemoveTermButton } from "@/components/admin/moderation-tools";
import { AdminHeader, Card, Empty, Pager, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { moderationEventList, moderationStats, moderationTermList } from "@/lib/admin/moderation";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false }, title: "Content filter" };

const TABS = [
  ["open", "Needs a look"],
  ["all", "All"],
  ["block", "Blocked"],
  ["warn", "Warned"],
  ["warn_ack", "Posted after warning"],
  ["care", "Self-harm signals"],
  ["image_block", "Images blocked"],
  ["image_review", "Images to review"],
  ["cooldown", "Paused writers"],
] as const;

const ACTION_TONE: Record<string, string> = {
  block: "bg-danger-soft text-danger",
  image_block: "bg-danger-soft text-danger",
  cooldown: "bg-danger-soft text-danger",
  warn: "bg-warning-soft text-warning",
  warn_ack: "bg-warning-soft text-warning",
  image_review: "bg-warning-soft text-warning",
  care: "bg-muted text-verified",
};

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });

export default async function ModerationAdmin({ params, searchParams }: PageProps<"/[lang]/admin/moderation">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const filter = sp(s, "f") ?? "open";
  const page = pageOf(s);
  const [stats, events, terms] = await Promise.all([moderationStats(7), moderationEventList(filter, page), moderationTermList()]);
  const base = `/${lang}/admin/moderation`;
  const total = (a: string) => stats.byAction.find((r) => r.action === a)?.n ?? 0;
  const unseen = events.rows.filter((r) => !r.e.reviewed).map((r) => r.e.id);

  return (
    <>
      <AdminHeader
        title="Content filter"
        text="Every comment, answer, post, message, review, profile and member image passes this filter. Extreme content is blocked; harmful content gets a warning the writer may accept (then it is posted and, for hate, sexual or threats, sent to Reports); self-harm signals show help instead. Rules are free and instant; Workers AI only gives a second opinion on borderline public posts and checks member images."
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Blocked (7 days)", total("block") + total("image_block")],
          ["Warned", total("warn")],
          ["Posted after warning", total("warn_ack")],
          ["Needs a look", stats.open],
        ].map(([label, n]) => (
          <Card key={label} className="p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-bold">{n}</p>
          </Card>
        ))}
      </div>

      {(stats.byCategory.length > 0 || stats.bySurface.length > 0) && (
        <div className="mb-6 flex flex-wrap gap-1.5 text-xs">
          {stats.byCategory.map((c) => (
            <span key={c.category} className="rounded-full bg-card px-2.5 py-1 shadow-sm">
              {c.category}: {c.n}
            </span>
          ))}
          {stats.bySurface.map((c) => (
            <span key={c.surface} className="rounded-full bg-muted px-2.5 py-1">
              on {c.surface}: {c.n}
            </span>
          ))}
        </div>
      )}

      <section className="mb-10">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {TABS.map(([key, label]) => (
            <Link key={key} href={qs(base, { f: key })} className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium", filter === key ? "bg-primary text-primary-foreground" : "border border-border bg-card")}>
              {label}
            </Link>
          ))}
          <span className="ml-auto">
            <MarkReviewedButton ids={unseen} />
          </span>
        </div>
        {events.rows.length === 0 ? (
          <Empty>Nothing here. Private messages keep no excerpt; self-harm signals keep none either.</Empty>
        ) : (
          <Table head={["When", "Who", "Where", "What", "Excerpt"]}>
            {events.rows.map(({ e, name, username, image }) => (
              <tr key={e.id} className={cn(!e.reviewed && (e.action === "warn_ack" || e.action === "image_review" || e.action === "care") && "bg-warning-soft/40")}>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">{fmt.format(e.createdAt)}</td>
                <td className="px-4 py-3">
                  {e.userId ? (
                    <Link href={`/${lang}/admin/users/${e.userId}`} className="font-medium hover:underline">
                      {name ?? e.userId.slice(0, 8)}
                    </Link>
                  ) : (
                    "—"
                  )}
                  {username && <span className="block text-xs text-muted-foreground">@{username}</span>}
                </td>
                <td className="px-4 py-3 text-xs">{e.surface}</td>
                <td className="px-4 py-3">
                  <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", ACTION_TONE[e.action] ?? "bg-muted")}>{e.action.replace("_", " ")}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {e.categories.join(", ")}
                    {e.source !== "rules" && ` · ${e.source}`}
                  </span>
                </td>
                <td className="max-w-md px-4 py-3 text-xs leading-relaxed">
                  {image ? (
                    <a href={image} target="_blank" rel="noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail */}
                      <img src={image} alt="" className="size-20 rounded-xl object-cover" />
                    </a>
                  ) : (
                    (e.excerpt ?? <span className="text-muted-foreground">—</span>)
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}
        <div className="mt-4">
          <Pager page={page} hasNext={events.hasNext} hrefFor={(p) => qs(base, { f: filter, page: String(p) })} />
        </div>
      </section>

      <section className="mb-10 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-1 text-lg font-bold">Try a text</h2>
          <p className="mb-4 text-sm text-muted-foreground">See how each part of the site would treat it, and which words matched.</p>
          <ModerationTester />
        </Card>
        <Card>
          <h2 className="mb-1 text-lg font-bold">Add a word</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Added to the built-in Bangla, Banglish and English list within 5 minutes. <b>Stem</b> catches every word starting with it, <b>word</b> only the whole word,{" "}
            <b>phrase</b> words in a row, <b>safe word</b> exempts an innocent word that a stem catches.
          </p>
          <AddTermForm />
          {terms.length > 0 && (
            <ul className="mt-5 divide-y divide-border text-sm">
              {terms.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2">
                  <span>
                    <b>{t.term}</b>{" "}
                    <span className="text-xs text-muted-foreground">
                      {t.kind === "allow" ? "safe word" : `${t.kind} · ${t.category} · ${t.severity}`}
                      {t.note && ` · ${t.note}`}
                    </span>
                  </span>
                  <RemoveTermButton id={t.id} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </>
  );
}
