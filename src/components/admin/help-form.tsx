"use client";

import { useRouter } from "next/navigation";

import { deleteHelpArticle, saveHelpArticle } from "@/app/actions/help";

import { ActionForm } from "./action-form";
import { ConfirmButton } from "./confirm-button";
import { Label, input } from "./ui";

type Initial = { id: string; locale: string; slug: string; topic: string; title: string; summary: string; body: string; keywords: string; status: string; sort: number };

/** The help article editor (Markdown body; keywords are synonyms the search should match). */
export function HelpArticleForm({ lang, topics, initial, canDelete }: { lang: string; topics: string[]; initial: Initial; canDelete: boolean }) {
  const router = useRouter();
  return (
    <ActionForm
      action={saveHelpArticle}
      redirectTo={initial.id ? undefined : `/${lang}/admin/help/{id}`}
      extraButtons={
        canDelete && (
          <ConfirmButton
            onConfirm={async () => {
              await deleteHelpArticle(initial.id);
              router.push(`/${lang}/admin/help`);
            }}
          >
            Delete
          </ConfirmButton>
        )
      }
    >
      {(s) => (
        <>
          <input type="hidden" name="id" value={initial.id} />
          <div className="grid gap-4 sm:grid-cols-4">
            <Label text="Language" error={s?.fieldErrors?.locale}>
              <select name="locale" defaultValue={initial.locale} className={input}>
                <option value="bn">বাংলা</option>
                <option value="en">English</option>
              </select>
            </Label>
            <Label text="Topic" error={s?.fieldErrors?.topic}>
              <select name="topic" defaultValue={initial.topic} className={input}>
                {topics.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Label>
            <Label text="Status" error={s?.fieldErrors?.status}>
              <select name="status" defaultValue={initial.status} className={input}>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </Label>
            <Label text="Order" error={s?.fieldErrors?.sort}>
              <input name="sort" type="number" min={0} max={999} defaultValue={initial.sort} className={input} />
            </Label>
          </div>
          <Label text="Title" error={s?.fieldErrors?.title}>
            <input name="title" defaultValue={initial.title} required className={input} />
          </Label>
          <Label text="Slug (address)" hint="/help/<slug> — lowercase English words with hyphens" error={s?.fieldErrors?.slug}>
            <input name="slug" defaultValue={initial.slug} required className={input} />
          </Label>
          <Label text="Summary" hint="One sentence, shown in lists and search" error={s?.fieldErrors?.summary}>
            <input name="summary" defaultValue={initial.summary} className={input} />
          </Label>
          <Label text="Text (Markdown)" hint="Links to site pages can start with / — the reader's language is added" error={s?.fieldErrors?.body}>
            <textarea name="body" defaultValue={initial.body} rows={16} required className={`${input} font-mono`} />
          </Label>
          <Label text="Keywords and synonyms" hint="Comma separated: words people might type, in Bangla and English" error={s?.fieldErrors?.keywords}>
            <textarea name="keywords" defaultValue={initial.keywords} rows={2} className={input} />
          </Label>
        </>
      )}
    </ActionForm>
  );
}
