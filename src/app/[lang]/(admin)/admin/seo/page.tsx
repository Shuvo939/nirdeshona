import { ExternalLink } from "@/components/icons";
import { notFound } from "next/navigation";

import { SeoEditor } from "@/components/admin/seo-editor";
import { AdminHeader, Card, Empty, Pager } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { site } from "@/config/site";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { SEO_ISSUE_LABEL, SEO_ISSUES, type SeoIssue } from "@/lib/seo/audit";
import { seoReport } from "@/lib/seo/report";
import { cn } from "@/lib/utils";

export const metadata = { title: "SEO" };

const PER = 30;
const nf = new Intl.NumberFormat("en");

export default async function SeoAdmin({ params, searchParams }: PageProps<"/[lang]/admin/seo">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const issue = (SEO_ISSUES as readonly string[]).includes(sp(s, "issue") ?? "") ? (sp(s, "issue") as SeoIssue) : undefined;
  const editId = sp(s, "edit");
  const page = pageOf(s);
  const base = `/${lang}/admin/seo`;

  const all = await seoReport();
  const withIssues = all.filter((r) => r.issues.length);
  const counts = Object.fromEntries(SEO_ISSUES.map((i) => [i, all.filter((r) => r.issues.includes(i)).length])) as Record<SeoIssue, number>;
  const list = issue ? all.filter((r) => r.issues.includes(issue)) : withIssues;
  const shown = list.slice((page - 1) * PER, page * PER);
  const editing = editId ? all.find((r) => r.id === editId) : undefined;
  const healthy = all.length ? Math.round(((all.length - withIssues.length) / all.length) * 100) : 100;

  const chip = (active: boolean) => cn("rounded-full px-3 py-1.5 text-xs font-medium", active ? "bg-foreground text-background" : "bg-muted text-foreground hover:bg-muted/70");

  return (
    <>
      <AdminHeader
        title="SEO"
        text={`How published posts look to search engines. ${nf.format(all.length)} posts · ${healthy}% with no issues. Most-read posts are listed first: fixing those helps most.`}
      />

      {editing && (
        <Card className="mb-5">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <h2 className="min-w-0 font-semibold">{editing.title}</h2>
            <Link href={qs(base, { issue, page: page > 1 ? page : undefined })} className="text-sm text-primary">
              Close
            </Link>
          </div>
          <SeoEditor key={editing.id} id={editing.id} title={editing.title} excerpt={editing.excerpt} seoTitle={editing.seoTitle} seoDescription={editing.seoDescription} url={`${site.url.replace(/^https?:\/\//, "")}${decodeURIComponent(editing.path)}`} />
        </Card>
      )}

      <nav className="mb-4 flex flex-wrap gap-2" aria-label="Filter by issue">
        <Link href={base} className={chip(!issue)}>
          All issues · {nf.format(withIssues.length)}
        </Link>
        {SEO_ISSUES.filter((i) => counts[i] > 0).map((i) => (
          <Link key={i} href={qs(base, { issue: i })} className={chip(issue === i)}>
            {SEO_ISSUE_LABEL[i]} · {nf.format(counts[i])}
          </Link>
        ))}
      </nav>

      {shown.length === 0 ? (
        <Empty>{all.length ? "Nothing to fix here." : "No published posts yet."}</Empty>
      ) : (
        <ul className="flex flex-col gap-2">
          {shown.map((r) => (
            <li key={r.id} className="flex flex-col gap-2 rounded-2xl bg-card p-4 text-sm shadow-soft sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="font-semibold">
                  {r.title} <span className="font-normal text-muted-foreground">· {r.locale}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {nf.format(r.views)} views · {nf.format(r.words)} words
                </p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {r.issues.map((i) => (
                    <li key={i} className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs text-warning">
                      {SEO_ISSUE_LABEL[i]}
                    </li>
                  ))}
                </ul>
              </div>
              <span className="flex shrink-0 items-center gap-3">
                <Link href={qs(base, { issue, page: page > 1 ? page : undefined, edit: r.id })} className="font-medium text-primary">
                  Fix search text
                </Link>
                <Link href={`/${lang}/admin/blog/${r.id}/edit`} className="text-muted-foreground hover:text-foreground">
                  Edit post
                </Link>
                <a href={r.path} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground" aria-label="Open the post">
                  <ExternalLink className="size-4" />
                </a>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4">
        <Pager page={page} hasNext={page * PER < list.length} total={list.length} per={PER} hrefFor={(p) => qs(base, { issue, page: p > 1 ? p : undefined })} />
      </div>
      <p className="mt-6 text-xs text-muted-foreground">
        Search engines find posts through <a className="underline" href="/sitemap.xml">/sitemap.xml</a> (rebuilt hourly). Cover images and “No description” fixes also improve link previews on Facebook and messengers.
      </p>
    </>
  );
}
