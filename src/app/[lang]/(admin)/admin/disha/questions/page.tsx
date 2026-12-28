import { notFound } from "next/navigation";

import { FilterBar } from "@/components/admin/filter-bar";
import { FilterSearch, FilterSelect } from "@/components/admin/filter-fields";
import { AdminHeader, Empty, Pager, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { dishaQuestions, isSource, SOURCES, type SourceKey } from "@/lib/help/disha-admin";
import { TOPICS } from "@/lib/help/topics";
import { formatDate, isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Questions to Disha" };

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** What people asked, without who: the list behind every number on the overview. */
export default async function DishaQuestions({ params, searchParams }: PageProps<"/[lang]/admin/disha/questions">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const days = [1, 7, 30, 180].find((d) => d === Number(sp(s, "days"))) ?? 7;
  const src = sp(s, "source");
  const rating = (["up", "down"] as const).find((v) => v === sp(s, "rating"));
  const topic = TOPICS.find((t) => t === sp(s, "topic"));
  const f = { days, source: isSource(src) ? src : undefined, topic, rating, locale: sp(s, "locale"), q: sp(s, "q")?.slice(0, 100), page: pageOf(s) };
  const { rows, pages } = await dishaQuestions(f);
  const base = `/${lang}/admin/disha`;
  const from = (v: string) => (Object.keys(SOURCES) as SourceKey[]).find((k) => (SOURCES[k].from as readonly string[]).includes(v));
  return (
    <>
      <AdminHeader title="Questions asked" text="What was asked and where the answer came from. Who asked is not kept, personal details are removed, and small talk is only counted." />
      <FilterBar>
        <FilterSearch value={f.q} placeholder="Search" />
        <FilterSelect name="days" value={String(days)} label="When">
          <option value="7">Last 7 days</option>
          <option value="1">Last day</option>
          <option value="30">Last 30 days</option>
          <option value="180">Last 180 days</option>
        </FilterSelect>
        <FilterSelect name="source" value={f.source} label="Answer from">
          <option value="">Any source</option>
          {Object.entries(SOURCES).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect name="topic" value={topic} label="Topic">
          <option value="">Any topic</option>
          {TOPICS.map((t) => (
            <option key={t} value={t}>
              {cap(t)}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect name="rating" value={rating} label="Rating">
          <option value="">Any rating</option>
          <option value="up">Helpful</option>
          <option value="down">Not helpful</option>
        </FilterSelect>
        <FilterSelect name="locale" value={f.locale} label="Language">
          <option value="">Both languages</option>
          <option value="bn">Bangla</option>
          <option value="en">English</option>
        </FilterSelect>
      </FilterBar>
      {!rows.length ? (
        <Empty>Nothing was asked like this.</Empty>
      ) : (
        <Table head={["Question", "Topic", "Answer from", "Helpful", "Time", "Asked"]}>
          {rows.map((r) => {
            const k = from(r.source);
            const learned = r.sourceId?.startsWith("learned:") ? r.sourceId.slice(8) : null;
            return (
              <tr key={r.id} className="hover:bg-muted/40">
                <td className="max-w-md px-4 py-3">
                  {r.query ?? <span className="text-muted-foreground">(not kept)</span>}
                  <p className="text-xs text-muted-foreground">
                    {r.locale.toUpperCase()}
                    {r.page ? `, on ${r.page}` : ""}
                    {k === "none" && r.query && (
                      <>
                        {" "}
                        <Link href={qs(`${base}/knowledge/new`, { q: r.query, locale: r.locale })} className="font-semibold text-foreground underline">
                          Write an answer
                        </Link>
                      </>
                    )}
                  </p>
                </td>
                <td className="px-4 py-3">{cap(r.topic)}</td>
                <td className="px-4 py-3">
                  {learned ? (
                    <Link href={`${base}/knowledge/${learned}`} className="underline">
                      {SOURCES.learned.label}
                    </Link>
                  ) : (
                    <>
                      {k ? SOURCES[k].label : r.source}
                      {r.error ? ` (${r.error})` : ""}
                    </>
                  )}
                </td>
                <td className="px-4 py-3">{r.rating === 1 ? "Yes" : r.rating === -1 ? "No" : ""}</td>
                <td className="whitespace-nowrap px-4 py-3 tabular-nums">{(r.ms / 1000).toFixed(1)} s</td>
                <td className="whitespace-nowrap px-4 py-3">{formatDate(r.createdAt, "en", true)}</td>
              </tr>
            );
          })}
        </Table>
      )}
      <Pager page={f.page} pages={pages} hrefFor={(p) => qs(`${base}/questions`, { days: String(days), source: f.source, topic, rating, locale: f.locale, q: f.q, page: p })} />
    </>
  );
}
