"use client";

import { ArrowLeft, Check, CloudOff, Loader2, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { deleteBlogDraft, saveBlogPost, withdrawBlogPost } from "@/app/actions/blog";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { fieldClass } from "@/components/auth/auth-form";
import Link from "@/components/ui/link";
import type { ActionState } from "@/lib/auth/action";
import type { Dict } from "@/lib/i18n/dict";
import { readingMinutes } from "@/lib/slug";
import { cn } from "@/lib/utils";

import { CoverField } from "./cover-field";
import { TextHint } from "@/components/moderation/text-hint";

export type EditablePost = {
  id: string;
  title: string;
  excerpt: string | null;
  body: string;
  categoryId: string | null;
  locale: string;
  coverKey: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  status: string;
  reviewNote: string | null;
  updatedAt: string;
};

type Category = { id: string; name: string };
type Draft = { title: string; excerpt: string; body: string; ts: number };

const AUTOSAVE_MS = 20_000;
const card = "rounded-3xl border border-border bg-card p-5 shadow-soft";
const label = "flex flex-col gap-1.5 text-sm font-medium";
const hint = "text-xs font-normal text-muted-foreground";
const area = cn(fieldClass, "h-auto py-3");

/**
 * The writer's editor. Changes are mirrored to localStorage at once and saved to the server every
 * 20 seconds (and when the tab is hidden) as long as there is a title. "Send for review" (or
 * "Publish" for staff) checks category and length on the server.
 */
export function PostEditor({
  post,
  categories,
  uiLocale,
  base,
  canPublish,
  t,
}: {
  post: EditablePost | null;
  categories: Category[];
  uiLocale: string;
  base: string;
  canPublish: boolean;
  t: Dict["blog"];
}) {
  const E = t.editor;
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [id, setId] = useState(post?.id ?? null);
  const [title, setTitle] = useState(post?.title ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [body, setBody] = useState(post?.body ?? "");
  const [bodyKey, setBodyKey] = useState(0); // remounts the editor after a restore
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(post ? new Date(post.updatedAt) : null);
  const [state, setState] = useState<ActionState>(null);
  const [done, setDone] = useState<"submitted" | "published" | null>(null);
  const [local, setLocal] = useState<Draft | null>(null);
  const status = post?.status ?? "draft";
  const storeKey = `nd.blog.${id ?? "new"}`;

  const err = (k?: string) => (k ? (t.errors[k as keyof typeof t.errors] ?? k) : null);
  // Every change bumps the revision; a save only clears "dirty" if nothing changed meanwhile.
  const rev = useRef(0);
  const [tick, setTick] = useState(0);
  const touch = useCallback(() => {
    rev.current++;
    setDirty(true);
  }, []);

  // An unsaved copy from an earlier visit (crash, lost connection) — offer to restore it.
  // (Read after mount: localStorage doesn't exist during server rendering.)
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = localStorage.getItem(`nd.blog.${post?.id ?? "new"}`);
        if (!raw) return;
        const d = JSON.parse(raw) as Draft;
        const serverTs = post ? new Date(post.updatedAt).getTime() : 0;
        if (d.ts > serverTs && (d.body !== (post?.body ?? "") || d.title !== (post?.title ?? ""))) setLocal(d);
      } catch {
        /* ignore */
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [post]);

  // Mirror every change to this device.
  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(storeKey, JSON.stringify({ title, excerpt, body, ts: Date.now() } satisfies Draft));
      } catch {
        /* storage full or blocked */
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [dirty, title, excerpt, body, storeKey]);

  const save = useCallback(
    async (intent: "autosave" | "draft" | "submit") => {
      if (!form.current || saving) return;
      if (intent === "autosave" && title.trim().length < 3) return;
      const fd = new FormData(form.current);
      fd.set("intent", intent);
      fd.set("id", id ?? "");
      const at = rev.current;
      setSaving(true);
      const r: ActionState = await saveBlogPost(null, fd).catch(() => ({ error: "generic" }));
      setSaving(false);
      if (intent !== "autosave" || !r?.ok) setState(r);
      if (!r?.ok) return;
      if (rev.current === at) setDirty(false);
      else setTick((n) => n + 1); // typed while saving: schedule the next autosave
      setSavedAt(new Date());
      try {
        localStorage.removeItem(storeKey);
        localStorage.removeItem("nd.blog.new");
      } catch {
        /* ignore */
      }
      if (!id && r.id) {
        setId(r.id);
        // Keep the editor mounted; just give the page its real address.
        window.history.replaceState(null, "", `${base}/${r.id}`);
      }
      if (intent === "submit") {
        setDone(canPublish ? "published" : "submitted");
        router.refresh();
      }
    },
    [saving, title, id, storeKey, base, canPublish, router],
  );

  // Autosave 20 s after the first unsaved change (not after the last keystroke), and when the tab is hidden.
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);
  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(() => void saveRef.current("autosave"), AUTOSAVE_MS);
    const onHide = () => document.visibilityState === "hidden" && void saveRef.current("autosave");
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [dirty, tick]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  const words = body.split(/\s+/).filter(Boolean).length;
  const fe = state?.fieldErrors ?? {};
  const time = savedAt?.toLocaleTimeString(uiLocale === "en" ? "en-GB" : "bn-BD", { hour: "2-digit", minute: "2-digit" });

  if (done) {
    return (
      <div className={cn(card, "flex flex-col items-start gap-4")}>
        <p className="flex items-center gap-2 font-semibold text-success">
          <Check className="size-5" /> {done === "published" ? E.published : E.submitted}
        </p>
        <Link href={base} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">
          <ArrowLeft className="size-4" /> {E.back}
        </Link>
      </div>
    );
  }

  return (
    <form ref={form} onSubmit={(e) => e.preventDefault()} onChange={touch} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-5">
        {local && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-warning/30 bg-warning-soft p-4 text-sm">
            <span className="flex-1">{E.offlineCopy}</span>
            <button
              type="button"
              className="rounded-full bg-foreground px-4 py-1.5 font-semibold text-background"
              onClick={() => {
                setTitle(local.title);
                setExcerpt(local.excerpt);
                setBody(local.body);
                setBodyKey((k) => k + 1);
                touch();
                setLocal(null);
              }}
            >
              {E.restore}
            </button>
            <button
              type="button"
              className="rounded-full border border-border px-4 py-1.5"
              onClick={() => {
                localStorage.removeItem(storeKey);
                setLocal(null);
              }}
            >
              {E.discard}
            </button>
          </div>
        )}
        {status === "draft" && post?.reviewNote && (
          <div className="rounded-2xl border border-warning/30 bg-warning-soft p-4 text-sm">
            <p className="font-semibold">{E.returnedNote}</p>
            <p className="mt-1 whitespace-pre-wrap">{post.reviewNote}</p>
          </div>
        )}
        {status === "review" && <p className="rounded-2xl bg-secondary p-4 text-sm">{E.inReview}</p>}

        <div className={cn(card, "flex flex-col gap-4")}>
          <label className={label}>
            {E.title}
            <input name="title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} placeholder={E.titlePh} className={cn(fieldClass, "text-lg font-semibold")} />
            {fe.title && <span className="text-xs text-danger">{err(fe.title)}</span>}
          </label>
          <label className={label}>
            {E.excerpt}
            <textarea name="excerpt" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={2} maxLength={400} placeholder={E.excerptHint} className={area} />
          </label>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span className="font-medium">{E.body}</span>
            <span className="text-xs text-muted-foreground">
              {words.toLocaleString(uiLocale === "en" ? "en" : "bn-BD")} {E.words} · {readingMinutes(body).toLocaleString(uiLocale === "en" ? "en" : "bn-BD")} {E.minRead}
            </span>
          </div>
          <MarkdownEditor key={bodyKey} name="body" defaultValue={body} folder="blog" exercises={canPublish} locale={uiLocale === "en" ? "en" : "bn"} onChange={(v) => {
              setBody(v);
              touch();
            }} rows={22} />
          <TextHint text={`${title}
${excerpt}
${body}`} surface="post" />
          {fe.body && <span className="text-xs text-danger">{fe.body === "too_short" ? E.needBody : err(fe.body)}</span>}
        </div>
      </div>

      <aside className="flex flex-col gap-5">
        <div className={cn(card, "flex flex-col gap-3")}>
          <p className="flex items-center gap-2 text-xs text-muted-foreground" aria-live="polite">
            {saving ? (
              <>
                <Loader2 className="size-3.5 animate-spin" /> {E.saving}
              </>
            ) : dirty ? (
              <>
                <CloudOff className="size-3.5" /> {E.unsaved}
              </>
            ) : savedAt ? (
              <>
                <Check className="size-3.5 text-success" /> {E.savedAt} {time}
              </>
            ) : null}
          </p>
          <button type="button" onClick={() => void save("submit")} disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground disabled:opacity-60">
            <Send className="size-4" /> {canPublish ? E.publish : E.submit}
          </button>
          <button type="button" onClick={() => void save("draft")} disabled={saving} className="rounded-full border border-border bg-card px-5 py-2.5 font-semibold disabled:opacity-60">
            {E.saveDraft}
          </button>
          {state?.error && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{err(state.error)}</p>}
          {Object.values(fe).some(Boolean) && !fe.title && !fe.body && (
            <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{fe.categoryId === "required" ? E.needCategory : Object.values(fe).filter(Boolean).map(err).join(" ")}</p>
          )}
        </div>

        <div className={cn(card, "flex flex-col gap-4")}>
          <label className={label}>
            {E.category}
            <select
              name="categoryId"
              defaultValue={post?.categoryId ?? ""}
              onChange={() => fe.categoryId && setState((st) => (st?.fieldErrors ? { ...st, fieldErrors: { ...st.fieldErrors, categoryId: "" } } : st))}
              className={fieldClass}
            >
              <option value="">{E.chooseCategory}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {fe.categoryId && <span className="text-xs text-danger">{fe.categoryId === "required" ? E.needCategory : err(fe.categoryId)}</span>}
          </label>
          <label className={label}>
            {E.language}
            <select name="locale" defaultValue={post?.locale ?? uiLocale} className={fieldClass}>
              <option value="bn">বাংলা</option>
              <option value="en">English</option>
            </select>
          </label>
        </div>

        <div className={card}>
          <p className="mb-3 text-sm font-medium">{E.cover}</p>
          <CoverField
            name="coverKey"
            defaultKey={post?.coverKey}
            onChange={touch}
            labels={{ cover: E.cover, coverHint: E.coverHint, chooseUpload: E.chooseUpload, noUploads: E.noUploads, upload: E.upload, replace: E.replace, remove: E.remove, failed: E.uploadFailed }}
          />
          {fe.coverKey && <p className="mt-2 text-xs text-danger">{err(fe.coverKey)}</p>}
        </div>

        <details className={cn(card, "group")} open={!!(post?.sourceUrl || post?.sourceName)}>
          <summary className="cursor-pointer list-none text-sm font-medium">{E.source}</summary>
          <div className="mt-3 flex flex-col gap-3">
            <p className={hint}>{E.sourceHint}</p>
            <label className={label}>
              {E.sourceName}
              <input name="sourceName" defaultValue={post?.sourceName ?? ""} maxLength={120} placeholder={E.sourceNamePh} className={fieldClass} />
            </label>
            <label className={label}>
              {E.sourceUrl}
              <input name="sourceUrl" type="url" inputMode="url" defaultValue={post?.sourceUrl ?? ""} placeholder="https://" className={fieldClass} />
              {fe.sourceUrl && <span className="text-xs text-danger">{err(fe.sourceUrl)}</span>}
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="sourcePermission" defaultChecked={!!(post?.sourceUrl || post?.sourceName)} className="mt-1 size-4 accent-[var(--primary)]" />
              {E.sourcePermission}
            </label>
            {fe.sourcePermission && <span className="text-xs text-danger">{err(fe.sourcePermission)}</span>}
          </div>
        </details>

        <details className={card}>
          <summary className="cursor-pointer list-none text-sm font-medium">{E.seo}</summary>
          <div className="mt-3 flex flex-col gap-3">
            <p className={hint}>{E.seoHint}</p>
            <label className={label}>
              {E.seoTitle}
              <input name="seoTitle" defaultValue={post?.seoTitle ?? ""} maxLength={200} className={fieldClass} />
            </label>
            <label className={label}>
              {E.seoDescription}
              <textarea name="seoDescription" defaultValue={post?.seoDescription ?? ""} rows={3} maxLength={300} className={area} />
            </label>
          </div>
        </details>

        {id && (status === "draft" || status === "review") && (
          <div className="flex flex-wrap gap-2">
            {status === "review" && !canPublish && (
              <button
                type="button"
                className="rounded-full border border-border px-4 py-2 text-sm font-semibold"
                onClick={async () => {
                  await withdrawBlogPost(id);
                  router.refresh();
                }}
              >
                {E.withdraw}
              </button>
            )}
            {!canPublish && (
              <ConfirmButton
                confirmLabel={E.delete}
                cancelLabel={E.cancel}
                className="rounded-full border border-danger/30 px-4 py-2 text-sm font-semibold text-danger"
                onConfirm={async () => {
                  const r = await deleteBlogDraft(id);
                  if (r?.ok) {
                    localStorage.removeItem(storeKey);
                    setDirty(false);
                    window.location.assign(base);
                  }
                }}
              >
                {E.delete}
              </ConfirmButton>
            )}
          </div>
        )}
      </aside>
    </form>
  );
}
