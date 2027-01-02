import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ExplainForms, ExplanationList } from "@/components/admin/explanations";
import { AdminHeader, AdminTabs, Card, Empty, Numbers, Pager } from "@/components/admin/ui";
import { Markdown } from "@/components/content/markdown";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { requireStaff, roleAtLeast } from "@/lib/auth/session";
import { EXPLAIN_TABS, explainCounts, explainList, type ExplainTab } from "@/lib/exam/explain";
import { isLocale } from "@/lib/i18n/config";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { robots: { index: false }, title: "Explanations" };

const PER = 20;
const LABEL: Record<ExplainTab, string> = { draft: "To read", key: "Answer needs checking", approved: "Approved", rejected: "Rejected", failed: "Didn't work" };
const TEXT: Record<ExplainTab, string> = {
  draft: "Students see an explanation only after you approve it, and then only with their result.",
  key: "Solving the question without seeing our answer, the AI came to another one. Either may be wrong: look at the question first.",
  approved: "Shown to students with their result. Change one in the question itself.",
  rejected: "Not made again by itself.",
  failed: "No fit explanation after three tries.",
};

/** Explanations written by AI for questions that had none: read, change, approve, many at once. */
export default async function ExplanationsPage({ params, searchParams }: PageProps<"/[lang]/admin/questions/explanations">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireStaff(lang);
  const owner = roleAtLeast(user.role, "super_admin");
  const s = await searchParams;
  const tab = EXPLAIN_TABS.find((x) => x === sp(s, "tab")) ?? "draft";
  const page = pageOf(s);
  const [c, list, settings] = await Promise.all([explainCounts(), explainList({ tab, page, per: PER }), getSettings()]);
  const here = `/${lang}/admin/questions/explanations`;
  const target = settings["questions.explainTo"];
  return (
    <>
      <AdminHeader
        title="Explanations"
        text="Why an answer is right, for questions that say nothing about it yet. Written by AI, read by you."
        tabs={<AdminTabs label="Explanations" items={EXPLAIN_TABS.map((t) => ({ href: qs(here, { tab: t === "draft" ? undefined : t }), label: LABEL[t], count: c.n(t), active: t === tab }))} />}
      />
      <Numbers
        items={[
          { label: "Questions without one", value: c.left, sub: "Not tried yet; pictures and written ones aside" },
          { label: "On the way", value: c.working },
          { label: "Approved", value: c.n("approved") },
          ...(owner ? [{ label: "Cost so far", value: `$${c.usd.toFixed(3)}`, sub: c.tried ? `${c.tried} tried, our estimate` : undefined }] : []),
        ]}
      />
      {owner && (
        <Card className="mb-4">
          <h2 className="font-bold">How far to go</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {target === 0 ? "Stopped." : c.tried >= target ? "This many were tried; raise the number to go on." : "Goes on every three hours until this many were tried."} 0 stops it.
            {c.refused ? " Google took no batch (that needs billing), so it goes by ordinary calls: 8 questions a run, and none while answers wait to be marked." : ""}
          </p>
          <ExplainForms to={target} />
        </Card>
      )}
      <p className="mb-3 text-sm text-muted-foreground">{TEXT[tab]}</p>
      {list.rows.length === 0 ? (
        <Empty>{tab === "draft" ? "Nothing to read now." : "Nothing here."}</Empty>
      ) : (
        <ExplanationList
          key={`${tab}-${page}`}
          tab={tab}
          base={`/${lang}/admin/questions`}
          rows={list.rows.map((r) => ({
            id: r.id,
            stem: <Markdown math>{r.stem}</Markdown>,
            options: r.options.map((o) => ({ text: <Markdown math>{o.text}</Markdown>, right: o.right })),
            right: r.right,
            text: r.text,
            shown: r.text ? <Markdown math>{r.text}</Markdown> : null,
            solved: r.solved,
            sure: r.sure,
            note: r.note,
            place: [r.level, r.subject].filter(Boolean).join(", "),
          }))}
        />
      )}
      <Pager page={page} total={list.total} per={PER} hrefFor={(p) => qs(here, { tab: tab === "draft" ? undefined : tab, page: p })} />
    </>
  );
}
