import Form from "next/form";
import { notFound } from "next/navigation";

import { AdminHeader, AdminTabs, btnGhost, btnPrimary, Card, Empty, input, Pager, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { VoiceButton } from "@/components/ui/voice-button";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { learnedCounts, listLearned, unansweredQuestions } from "@/lib/help/learned";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export const metadata = { title: "Sathi answers" };

/**
 * Sathi's learned answers: every question its knowledge and help articles didn't cover. The first
 * time, AI writes a few versions; after that Sathi answers from here without AI. Editors correct
 * them, write their own, and answer what Sathi couldn't.
 */
export default async function SathiAnswers({ params, searchParams }: PageProps<"/[lang]/admin/sathi">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const status = sp(s, "status") === "hidden" ? "hidden" : "live";
  const f = { status, q: sp(s, "q"), locale: sp(s, "locale"), page: pageOf(s) } as const;
  const [{ rows, hasNext }, counts, open] = await Promise.all([listLearned(f), learnedCounts(), f.page === 1 && status === "live" && !f.q ? unansweredQuestions() : Promise.resolve([])]);
  const base = `/${lang}/admin/sathi`;
  const n = (v: number) => formatNumber(v, "en");

  return (
    <>
      <AdminHeader
        title="Sathi answers"
        text="What Sathi has learned. A question its knowledge doesn't cover is answered once by AI (in a few versions) and from here after that — no AI again. Correct, add or hide answers."
        action={
          <Link href={`${base}/new`} className={btnPrimary}>
            + New answer
          </Link>
        }
        tabs={
          <AdminTabs
            label="Status"
            items={[
              { href: qs(base, { q: f.q, locale: f.locale }), label: `Live · ${n(counts.live)}`, active: status === "live" },
              { href: qs(base, { status: "hidden", q: f.q, locale: f.locale }), label: `Hidden · ${n(counts.hidden)}`, active: status === "hidden" },
            ]}
          />
        }
      />

      {open.length > 0 && (
        <Card className="mb-4">
          <h2 className="font-bold">Sathi couldn&apos;t answer these</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Asked in the last 30 days, with no answer anywhere. Write one and Sathi uses it next time.</p>
          <ul className="mt-3 flex flex-col divide-y divide-border">
            {open.map((u) => (
              <li key={u.locale + u.query} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                <span className="min-w-0 flex-1 font-medium">{u.query}</span>
                <span className="text-xs text-muted-foreground">
                  {u.locale.toUpperCase()} · asked {n(u.n)}× · {formatDate(u.last, "en")}
                </span>
                <Link href={qs(`${base}/new`, { q: u.query, locale: u.locale })} className="rounded-full bg-muted px-3 py-1 text-xs font-semibold hover:bg-muted/70">
                  Write answer
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Form action={base} className="mb-4 flex flex-col gap-2 sm:flex-row">
        {status === "hidden" && <input type="hidden" name="status" value="hidden" />}
        <div className="flex min-w-0 flex-1 items-center gap-1 rounded-xl border border-border bg-background pr-1">
          <input name="q" defaultValue={f.q} placeholder="Search questions and answers" className="h-10 min-w-0 flex-1 bg-transparent px-3 text-sm outline-none" />
          <VoiceButton label="Search by voice" />
        </div>
        <div className="flex gap-2">
          <select name="locale" defaultValue={f.locale ?? ""} className={cn(input, "sm:w-36")} aria-label="Language">
            <option value="">Both languages</option>
            <option value="bn">Bangla</option>
            <option value="en">English</option>
          </select>
          <button className={btnGhost}>Search</button>
        </div>
      </Form>

      {rows.length === 0 ? (
        <Empty>{f.q ? "No answers match." : status === "live" ? "Sathi hasn't learned anything yet. Answers appear here after the first AI answer, or add one yourself." : "Nothing hidden."}</Empty>
      ) : (
        <Table head={["Question", "Versions", "Used", "From", "Updated"]}>
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-muted/40">
              <td className="px-4 py-3">
                <Link href={`${base}/${r.id}`} className="font-semibold hover:text-primary">
                  {r.question}
                </Link>
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  {r.locale.toUpperCase()} · {r.kind === "study" ? "Study" : "About Nirdeshona"} · {r.answers[0]}
                </p>
              </td>
              <td className="px-4 py-3 tabular-nums">{n(r.answers.length)}</td>
              <td className="px-4 py-3 tabular-nums">{n(r.uses)}</td>
              <td className="px-4 py-3">{r.source === "admin" ? "Editor" : `AI${r.provider ? ` · ${r.provider}` : ""}`}</td>
              <td className="whitespace-nowrap px-4 py-3">{formatDate(r.updatedAt, "en")}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={f.page} hasNext={hasNext} hrefFor={(p) => qs(base, { status: status === "hidden" ? "hidden" : undefined, q: f.q, locale: f.locale, page: p })} />
    </>
  );
}
