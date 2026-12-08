"use client";

import Link from "@/components/ui/link";
import { useState } from "react";

import { deleteArticle, saveArticle } from "@/app/actions/content";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { Card, input, Label } from "@/components/admin/ui";
import { UploadField } from "@/components/admin/upload-field";
import { cn } from "@/lib/utils";

type Section = { id: string; nameEn: string; slug: string; requiresExpertReview: boolean; categories: { id: string; nameEn: string; nameBn: string }[] };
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
};

const TRANSLATION_LABEL: Record<string, string> = {
  human: "Up to date",
  ai_draft: "AI draft — review before publishing",
  needs_review: "The original changed — review needed",
};

type Preset = Pick<Article, "sectionId" | "categoryId" | "coverKey" | "locale" | "translationOf">;

export function ArticleForm({ sections, article, base, viewHref, isAdmin, preset }: { sections: Section[]; article?: Article; base: string; viewHref?: string; isAdmin: boolean; preset?: Preset }) {
  const init = article ?? preset;
  const [sectionId, setSectionId] = useState(init?.sectionId ?? sections[0]?.id ?? "");
  const section = sections.find((s) => s.id === sectionId);
  const needsReview = !!section?.requiresExpertReview;

  return (
    <ActionForm
      action={saveArticle}
      redirectTo={`${base}/{id}`}
      submitLabel={article ? "Save changes" : "Create article"}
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
                <select name="status" defaultValue={article?.status ?? "draft"} className={input}>
                  <option value="draft">Draft</option>
                  <option value="review">Ready for review</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </Label>
              {needsReview && (
                <p className="rounded-xl bg-accent-soft p-3 text-xs text-brand-deep">
                  {section?.nameEn} needs expert review. {isAdmin ? "Publishing records you as the reviewer." : "If you choose Published it goes to review; an admin publishes it."}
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
                <select name="sectionId" value={sectionId} onChange={(e) => setSectionId(e.target.value)} className={input}>
                  {sections.map((s) => <option key={s.id} value={s.id}>{s.nameEn}</option>)}
                </select>
              </Label>
              <Label text="Category" error={state?.fieldErrors?.categoryId}>
                <select name="categoryId" defaultValue={init?.categoryId ?? ""} key={sectionId} className={input}>
                  <option value="">— none —</option>
                  {section?.categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn} · {c.nameBn}</option>)}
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
            <Card className="flex flex-col gap-2">
              <p className="text-sm font-medium">Cover image</p>
              <UploadField name="coverKey" folder="articles" defaultKey={init?.coverKey} />
            </Card>
            <Card className="flex flex-col gap-3">
              <Label text="SEO title"><input name="seoTitle" defaultValue={article?.seoTitle ?? ""} className={input} /></Label>
              <Label text="SEO description"><textarea name="seoDescription" rows={3} defaultValue={article?.seoDescription ?? ""} className={input} /></Label>
            </Card>
            {article && (
              <ConfirmButton onConfirm={async () => { await deleteArticle(article.id); window.location.assign(base); }}>Delete article</ConfirmButton>
            )}
          </div>
        </>
      )}
    </ActionForm>
  );
}
