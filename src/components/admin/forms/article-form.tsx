"use client";

import Link from "@/components/ui/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { deleteArticle, saveArticle } from "@/app/actions/content";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { Card, input, Label } from "@/components/admin/ui";
import { UploadField } from "@/components/admin/upload-field";
import { cn } from "@/lib/utils";

type Section = { id: string; nameEn: string; slug: string; requiresExpertReview: boolean; isActive?: boolean; categories: { id: string; nameEn: string; nameBn: string; parentId?: string | null; expertReview?: string | null }[] };
type Article = {
  id: string;
  sectionId: string;
  categoryId: string | null;
  locale: string;
  translationOf: string | null;
  translationStatus: string;
  title: string;
  slug: string;
  excerpt: string | null;
  body: string;
  coverKey: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  status: string;
  reviewedAt: Date | null;
  publishedAt: Date | null;
  coAuthors: string;
  seriesTitle: string;
  seriesOrder: number | null;
};

const TRANSLATION_LABEL: Record<string, string> = {
  human: "Up to date",
  ai_draft: "AI draft — review before publishing",
  needs_review: "The original changed — review needed",
};

type Preset = Pick<Article, "sectionId" | "categoryId" | "coverKey" | "locale" | "translationOf">;

/** A Date as the value of <input type="datetime-local"> in the browser's own time zone. */
function localInput(d: Date | null) {
  if (!d) return "";
  const x = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
  return x.toISOString().slice(0, 16);
}

export function ArticleForm({ sections: allSections, article, base, viewHref, isAdmin, preset, seriesList = [] }: { sections: Section[]; article?: Article; base: string; viewHref?: string; isAdmin: boolean; preset?: Preset; seriesList?: string[] }) {
  const init = article ?? preset;
  // Sections whose writing moved into the blog are switched off; an old post still shows its own.
  const router = useRouter();
  // Every article is a blog post now: only the blog section is offered (plus an old post's own section, so it still saves).
  const sections = allSections.filter((s) => (s.slug === "blog" && s.isActive !== false) || s.id === init?.sectionId);
  const [sectionId, setSectionId] = useState(init?.sectionId ?? sections[0]?.id ?? "");
  const [categoryId, setCategoryId] = useState(init?.categoryId ?? "");
  const section = sections.find((s) => s.id === sectionId);
  const category = section?.categories.find((c) => c.id === categoryId);
  const needsReview = !!section?.requiresExpertReview || !!category?.expertReview;
  // Parents first, each followed by its sub-categories.
  const cats = section ? section.categories.filter((c) => !c.parentId).flatMap((p) => [p, ...section.categories.filter((c) => c.parentId === p.id)]) : [];
  const [status, setStatus] = useState(article?.status ?? "draft");
  const [when, setWhen] = useState(() => (article?.status === "scheduled" ? localInput(article.publishedAt ? new Date(article.publishedAt) : null) : ""));

  return (
    <ActionForm
      action={saveArticle}
      redirectTo={`${base}/{id}`}
      submitLabel={article ? "Save changes" : "Create post"}
      className="grid gap-5 lg:grid-cols-[1fr_300px]"
      extraButtons={
        <>
          {viewHref && article?.status === "published" && (
            <Link href={viewHref} target="_blank" className="text-sm font-semibold text-primary">View on site ↗</Link>
          )}
        </>
      }
    >
      {(state) => (
        <>
          <input type="hidden" name="id" value={article?.id ?? ""} />
          <div className="flex min-w-0 flex-col gap-4">
            <Card className="flex flex-col gap-4">
              <Label text="Title" error={state?.fieldErrors?.title}>
                <input name="title" required defaultValue={article?.title} className={cn(input, "text-base")} />
              </Label>
              <Label text="Slug (URL)" hint="Leave empty to build it from the title. Bangla letters are fine." error={state?.fieldErrors?.slug}>
                <input name="slug" defaultValue={article?.slug} className={input} />
              </Label>
              <Label text="Excerpt" hint="One or two sentences shown on cards and in search results.">
                <textarea name="excerpt" rows={2} defaultValue={article?.excerpt ?? ""} className={input} />
              </Label>
            </Card>
            <MarkdownEditor name="body" defaultValue={article?.body ?? ""} />
          </div>

          <div className="flex flex-col gap-4">
            <Card className="flex flex-col gap-3">
              <Label text="Status">
                <select name="status" value={status} onChange={(e) => setStatus(e.target.value)} className={input}>
                  <option value="draft">Draft</option>
                  <option value="review">Ready for review</option>
                  <option value="published">Published</option>
                  <option value="scheduled">Scheduled (goes live later)</option>
                  <option value="archived">Archived</option>
                </select>
              </Label>
              {status === "scheduled" && (
                <Label text="Goes live at" hint="Your local time. Published by itself within about 10 minutes of this time." error={state?.fieldErrors?.publishAt}>
                  <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} required className={input} />
                  <input type="hidden" name="publishAt" value={when ? new Date(when).toISOString() : ""} />
                </Label>
              )}
              {needsReview && (
                <p className="rounded-xl bg-accent-soft p-3 text-xs text-brand-deep">
                  {category?.expertReview ? (category.expertReview === "legal" ? "Legal posts need" : "Health posts need") : `${section?.nameEn} needs`} expert review. {isAdmin ? "Publishing records you as the reviewer." : "If you choose Published it goes to review; an admin publishes it."}
                  {article?.reviewedAt && <><br />Reviewed {new Date(article.reviewedAt).toLocaleDateString()}</>}
                </p>
              )}
              <Label text="Language">
                <select name="locale" defaultValue={init?.locale ?? "bn"} className={input}>
                  <option value="bn">বাংলা (bn)</option>
                  <option value="en">English (en)</option>
                </select>
              </Label>
              <Label text="Section">
                <select name="sectionId" value={sectionId} onChange={(e) => (setSectionId(e.target.value), setCategoryId(""))} className={input}>
                  {sections.map((s) => <option key={s.id} value={s.id}>{s.nameEn}</option>)}
                </select>
              </Label>
              <Label text="Category" error={state?.fieldErrors?.categoryId}>
                <select name="categoryId" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={input}>
                  <option value="">— none —</option>
                  {cats.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.parentId ? "\u2003› " : ""}
                      {c.nameEn} · {c.nameBn}
                    </option>
                  ))}
                </select>
              </Label>
              <Label text="Translation of (article id)" hint="Optional: the id of the original in the other language. Links the two as versions of one post." error={state?.fieldErrors?.translationOf}>
                <input name="translationOf" defaultValue={init?.translationOf ?? ""} className={input} />
              </Label>
              {article && article.translationStatus !== "original" && (
                <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/50 p-3 text-sm">
                  <p>
                    Translation status:{" "}
                    <span className={cn("font-semibold", article.translationStatus === "needs_review" && "text-accent")}>{TRANSLATION_LABEL[article.translationStatus] ?? article.translationStatus}</span>
                  </p>
                  {article.translationStatus !== "human" && (
                    <label className="flex items-start gap-2">
                      <input type="checkbox" name="translationReviewed" className="mt-1" />
                      <span>I checked this translation against the current original</span>
                    </label>
                  )}
                  {state?.fieldErrors?.translationReviewed && <p className="text-xs font-medium text-danger">{state.fieldErrors.translationReviewed}</p>}
                </div>
              )}
            </Card>
            <Card className="flex flex-col gap-3">
              <Label text="Co-authors" hint="Usernames or emails, separated by commas. Each is shown with the post and linked to their profile." error={state?.fieldErrors?.coAuthors}>
                <input name="coAuthors" defaultValue={article?.coAuthors ?? ""} placeholder="rahim, karim@example.com" className={input} />
              </Label>
              <Label text="Series" hint="Posts read in order. Type an existing name to add this post, or a new one to start a series.">
                <input name="seriesTitle" list="series-list" defaultValue={article?.seriesTitle ?? ""} className={input} />
                <datalist id="series-list">
                  {seriesList.map((s) => <option key={s} value={s} />)}
                </datalist>
              </Label>
              <Label text="Part number" error={state?.fieldErrors?.seriesOrder}>
                <input name="seriesOrder" type="number" min={1} max={999} defaultValue={article?.seriesOrder ?? ""} className={input} />
              </Label>
            </Card>
            <Card className="flex flex-col gap-2">
              <p className="text-sm font-medium">Cover image</p>
              <UploadField name="coverKey" folder="articles" defaultKey={init?.coverKey} />
            </Card>
            <Card className="flex flex-col gap-3">
              <Label text="SEO title"><input name="seoTitle" defaultValue={article?.seoTitle ?? ""} className={input} /></Label>
              <Label text="SEO description"><textarea name="seoDescription" rows={3} defaultValue={article?.seoDescription ?? ""} className={input} /></Label>
            </Card>
            {article && (
              <ConfirmButton onConfirm={async () => { await deleteArticle(article.id); router.push(base.replace(/\/articles$/, "/blog")); }}>Delete post</ConfirmButton>
            )}
          </div>
        </>
      )}
    </ActionForm>
  );
}
