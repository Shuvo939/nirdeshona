"use client";

import { createPortal } from "react-dom";

import { ArrowLeft, Check, CheckCircle2, Circle, CloudOff, Eye, Keyboard, ListTree, Loader2, Maximize2, Minimize2, Save, Search, Send, X } from "@/components/icons";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { deleteBlogDraft, saveBlogPost, withdrawBlogPost } from "@/app/actions/blog";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { fieldClass } from "@/components/auth/auth-form";
import { TextHint } from "@/components/moderation/text-hint";
import Link from "@/components/ui/link";
import { flushPictures, pendingIn, withoutPending } from "@/lib/upload-pending";
import type { ActionState } from "@/lib/auth/action";
import type { Dict } from "@/lib/i18n/dict";
import { readingMinutes } from "@/lib/slug";
import { publicUrl } from "@/lib/storage/url";
import { cn } from "@/lib/utils";

import { CoverField } from "./cover-field";

// The article renderer is only needed when the writer opens the preview.
const Markdown = dynamic(() => import("@/components/content/markdown").then((m) => m.Markdown), {
  ssr: false,
  loading: () => <div className="h-40 animate-pulse rounded-2xl bg-muted/60" aria-busy />,
});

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
const MIN_BODY = 200; // the server's rule for sending a post for review
// In the write popup on a phone the cards go flat, so everything lines up with the popup title.
const card = "rounded-3xl bg-card p-5 shadow-soft max-sm:[[role=dialog]_&]:rounded-none max-sm:[[role=dialog]_&]:bg-transparent max-sm:[[role=dialog]_&]:px-0 max-sm:[[role=dialog]_&]:shadow-none";
const label = "flex flex-col gap-1.5 text-sm font-medium";
const hint = "text-xs font-normal text-muted-foreground";
const area = cn(fieldClass, "h-auto py-3");

/** `## Heading` / `### Heading` lines, for the outline. */
function outlineOf(md: string) {
  const out: { level: 2 | 3; text: string }[] = [];
  let fence = false;
  for (const line of md.split("\n")) {
    if (/^\s*```/.test(line)) fence = !fence;
    if (fence) continue;
    const m = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(line);
    if (m) out.push({ level: m[1].length as 2 | 3, text: m[2].replace(/[*_`~]/g, "") });
  }
  return out;
}

/** A textarea that grows with its text (title and summary on the writing canvas). */
function AutoGrow(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [props.value]);
  return <textarea ref={ref} rows={1} {...props} />;
}

/**
 * The writer's editor: a writing canvas (big title, summary, the rich editor) with a sticky bar for
 * saving, preview and focus mode, and a side column with a publish checklist, details, cover, outline,
 * source and search settings. Changes are mirrored to localStorage at once and saved to the server
 * every 20 seconds (and when the tab is hidden) as long as there is a title; Ctrl/Cmd + S saves a draft.
 * "Send for review" (or "Publish" for staff) checks category and length on the server.
 */
export function PostEditor({
  post,
  categories,
  uiLocale,
  base,
  canPublish,
  t,
  bar,
}: {
  /** In a popup: its header takes the actions (preview, save, publish) and there is no back arrow. */
  bar?: HTMLElement | null;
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
  const excerptRef = useRef<HTMLTextAreaElement>(null);
  const [id, setId] = useState(post?.id ?? null);
  const [title, setTitle] = useState(post?.title ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [body, setBody] = useState(post?.body ?? "");
  const [category, setCategory] = useState(post?.categoryId ?? "");
  const [cover, setCover] = useState(post?.coverKey ?? "");
  const [seoTitle, setSeoTitle] = useState(post?.seoTitle ?? "");
  const [seoDesc, setSeoDesc] = useState(post?.seoDescription ?? "");
  const [bodyKey, setBodyKey] = useState(0); // remounts the editor after a restore
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(post ? new Date(post.updatedAt) : null);
  const [state, setState] = useState<ActionState>(null);
  const [done, setDone] = useState<"submitted" | "published" | null>(null);
  const [local, setLocal] = useState<Draft | null>(null);
  const [preview, setPreview] = useState(false);
  const [focus, setFocus] = useState(false);
  const status = post?.status ?? "draft";
  const storeKey = `nd.blog.${id ?? "new"}`;
  const num = (v: number) => v.toLocaleString(uiLocale === "en" ? "en" : "bn-BD");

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
        localStorage.setItem(storeKey, JSON.stringify({ title, excerpt, body: withoutPending(body), ts: Date.now() } satisfies Draft));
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
      // Pictures go up only on a real save; autosave keeps the draft without the ones not yet sent.
      if (intent !== "autosave") {
        try {
          await flushPictures(form.current);
        } catch {
          setState({ error: uiLocale === "en" ? "The pictures didn't upload. Check your connection and try again." : "ছবি আপলোড হয়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।" });
          return;
        }
      }
      const fd = new FormData(form.current);
      if (intent === "autosave") {
        const b = fd.get("body");
        if (typeof b === "string" && pendingIn(b).length) fd.set("body", withoutPending(b));
      }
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
    [saving, title, id, storeKey, base, canPublish, router, uiLocale],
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

  // Ctrl/Cmd + S saves a draft; Escape leaves the preview.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveRef.current("draft");
      } else if (e.key === "Escape") setPreview(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  // The preview covers the page: keep the page behind it from scrolling.
  useEffect(() => {
    if (!preview) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [preview]);

  const words = body.split(/\s+/).filter(Boolean).length;
  const minutes = readingMinutes(body);
  const outline = useMemo(() => outlineOf(body), [body]);
  const fe = state?.fieldErrors ?? {};
  const time = savedAt?.toLocaleTimeString(uiLocale === "en" ? "en-GB" : "bn-BD", { hour: "2-digit", minute: "2-digit" });

  const checks = [
    { key: "title", ok: title.trim().length > 10, need: false },
    { key: "excerpt", ok: excerpt.trim().length >= 30, need: false },
    { key: "category", ok: !!category, need: true },
    { key: "cover", ok: !!cover, need: false },
    { key: "length", ok: body.trim().length >= MIN_BODY, need: true },
    { key: "headings", ok: outline.length > 0, need: false },
  ] as const;
  const passed = checks.filter((c) => c.ok).length;
  const pct = Math.round((passed / checks.length) * 100);

  if (done) {
    return (
      <div className={cn(card, "mx-auto flex max-w-xl flex-col items-center gap-4 py-10 text-center")}>
        <span className="tint-green grid size-14 place-items-center rounded-full">
          <Check className="size-7" />
        </span>
        <p className="text-lg font-semibold">{done === "published" ? E.published : E.submitted}</p>
        <Link href={base} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">
          <ArrowLeft className="size-4" /> {E.back}
        </Link>
      </div>
    );
  }

  const saveState = saving ? (
    <>
      <Loader2 className="size-3.5 shrink-0 animate-spin" /> {E.saving}
    </>
  ) : dirty ? (
    <>
      <CloudOff className="size-3.5 shrink-0" /> {E.unsaved}
    </>
  ) : savedAt ? (
    <>
      <Check className="size-3.5 shrink-0 text-success" /> {E.savedAt} {time}
    </>
  ) : null;

  const barBtn = "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold transition disabled:opacity-60";

  const barActions = (
    <>
        <button type="button" onClick={() => setPreview(true)} className={cn(barBtn, "text-foreground/80 hover:bg-muted")} title={E.preview}>
          <Eye className="size-4" /> <span className="hidden sm:inline">{E.preview}</span>
        </button>
        <button type="button" onClick={() => setFocus((v) => !v)} aria-pressed={focus} className={cn(barBtn, "hidden text-foreground/80 hover:bg-muted lg:inline-flex")} title={focus ? E.exitFocus : E.focus}>
          {focus ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />} {focus ? E.exitFocus : E.focus}
        </button>
        <button type="button" onClick={() => void save("draft")} disabled={saving} className={cn(barBtn, "border border-border bg-card hover:bg-muted")} title={E.saveDraft}>
          <Save className="size-4" /> <span className="hidden sm:inline">{E.saveDraft}</span>
        </button>
        <button type="button" onClick={() => void save("submit")} disabled={saving} className={cn(barBtn, "bg-primary px-4 text-primary-foreground hover:opacity-90")}>
          <Send className="size-4" /> {canPublish ? E.publish : E.submit}
        </button>
    </>
  );

  return (
    <form ref={form} onSubmit={(e) => e.preventDefault()} onChange={touch} className="flex flex-col gap-5">
      {/* The writing bar: always in reach while scrolling a long post (in a popup, its header holds it). */}
      {bar ? (
        createPortal(<div className="flex items-center gap-1.5">{barActions}</div>, bar)
      ) : (
        <div className="sticky top-[4.5rem] z-30 flex [[role=dialog]_&]:top-0 items-center gap-1.5 rounded-2xl bg-card/95 px-2 py-1.5 shadow-soft backdrop-blur-md lg:top-[5rem]">
        <Link href={base} aria-label={E.back} title={E.back} className={cn(barBtn, "w-9 px-0 text-muted-foreground hover:bg-muted hover:text-foreground")}>
          <ArrowLeft className="size-4" />
        </Link>
        <span className={cn("hidden shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold sm:inline-flex", status === "review" ? "bg-secondary text-primary" : "bg-muted text-muted-foreground")}>
          {t.status[(status === "draft" && post?.reviewNote ? "returned" : status) as keyof typeof t.status] ?? status}
        </span>
        <p className="flex min-w-0 flex-1 items-center gap-1.5 truncate px-1 text-xs text-muted-foreground" aria-live="polite">
          {saveState}
          <span className="hidden truncate md:inline">
            {saveState && " · "}
            {num(words)} {E.words} · {num(minutes)} {E.minRead}
          </span>
        </p>
        {barActions}
      </div>
      )}
      {(state?.error || (Object.values(fe).some(Boolean) && !fe.title && !fe.body)) && (
        <p className="rounded-2xl bg-danger-soft p-3 text-sm text-danger" role="alert">
          {state?.error ? err(state.error) : fe.categoryId === "required" ? E.needCategory : Object.values(fe).filter(Boolean).map(err).join(" ")}
        </p>
      )}

      <div className={cn("grid gap-5", focus ? "mx-auto w-full max-w-3xl" : "lg:grid-cols-[minmax(0,1fr)_20rem]")}>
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

          {/* The writing canvas: title and summary read like the published page. */}
          <div className="rounded-3xl bg-card px-5 pb-5 pt-6 shadow-soft sm:px-8 sm:pt-8 max-sm:[[role=dialog]_&]:rounded-none max-sm:[[role=dialog]_&]:bg-transparent max-sm:[[role=dialog]_&]:px-0 max-sm:[[role=dialog]_&]:shadow-none max-sm:[[role=dialog]_&]:pt-2">
            <label className="sr-only" htmlFor="post-title">
              {E.title}
            </label>
            <AutoGrow
              id="post-title"
              name="title"
              value={title}
              onChange={(e) => setTitle(e.target.value.replace(/\n/g, " "))}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  excerptRef.current?.focus();
                }
              }}
              required
              maxLength={200}
              placeholder={E.titlePh}
              className="w-full resize-none overflow-hidden bg-transparent font-display text-[1.75rem] leading-tight outline-none placeholder:text-muted-foreground/60 sm:text-4xl"
            />
            {fe.title && <p className="mt-1 text-xs text-danger">{err(fe.title)}</p>}
            <label className="sr-only" htmlFor="post-excerpt">
              {E.excerpt}
            </label>
            <textarea
              ref={excerptRef}
              id="post-excerpt"
              name="excerpt"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              rows={2}
              maxLength={400}
              placeholder={E.subtitlePh}
              className="mt-3 w-full resize-none bg-transparent text-lg leading-relaxed text-muted-foreground outline-none placeholder:text-muted-foreground/50"
            />
            <div className="mb-4 mt-2 flex items-center justify-between gap-3 border-b border-border pb-3 text-xs text-muted-foreground">
              <span>
                {num(title.length)}/{num(200)} · {num(excerpt.length)}/{num(400)} {E.chars}
              </span>
              <span className="md:hidden">
                {num(words)} {E.words} · {num(minutes)} {E.minRead}
              </span>
            </div>
            <MarkdownEditor
              key={bodyKey}
              name="body"
              defaultValue={body}
              folder="blog"
              exercises={canPublish}
              locale={uiLocale === "en" ? "en" : "bn"}
              onChange={(v) => {
                setBody(v);
                touch();
              }}
              rows={10}
            />
            {fe.body && <p className="mt-2 text-xs text-danger">{fe.body === "too_short" ? E.needBody : err(fe.body)}</p>}
            <TextHint text={`${title}\n${excerpt}\n${body}`} surface="post" />
            <p className="mt-3 hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
              <Keyboard className="size-3.5" /> {E.shortcut}
            </p>
          </div>
        </div>

        {/* Hidden (not removed) in focus mode: its fields still belong to the form. */}
        <aside className={cn("flex flex-col gap-5", focus && "hidden")}>
          <section className={card}>
            <div className="flex items-center gap-3">
              <span className="relative grid size-14 shrink-0 place-items-center">
                <svg viewBox="0 0 36 36" className="absolute inset-0 size-full -rotate-90" aria-hidden>
                  <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--muted)" strokeWidth="3.5" />
                  {pct > 0 && <circle cx="18" cy="18" r="15.5" fill="none" stroke={pct === 100 ? "var(--success)" : "var(--foreground)"} strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${(pct / 100) * 97.4} 97.4`} />}
                </svg>
                <span className="text-sm font-bold tabular-nums">{num(pct)}%</span>
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold">{E.ready}</h2>
                <p className="text-xs text-muted-foreground">{pct === 100 ? E.readyAll : `${num(passed)}/${num(checks.length)}`}</p>
              </div>
            </div>
            <ul className="mt-4 flex flex-col gap-2 text-sm">
              {checks.map((c) => (
                <li key={c.key} className={cn("flex items-start gap-2", c.ok ? "text-foreground" : "text-muted-foreground")}>
                  {c.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <Circle className="mt-0.5 size-4 shrink-0" />}
                  <span className="flex-1">{E.checks[c.key]}</span>
                  {c.need && !c.ok && <span className="shrink-0 rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-semibold text-danger">{E.required}</span>}
                </li>
              ))}
            </ul>
          </section>

          <section className={cn(card, "flex flex-col gap-4")}>
            <h2 className="text-[15px] font-semibold">{E.details}</h2>
            <label className={label}>
              {E.category}
              <select
                name="categoryId"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  if (fe.categoryId) setState((st) => (st?.fieldErrors ? { ...st, fieldErrors: { ...st.fieldErrors, categoryId: "" } } : st));
                }}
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
          </section>

          <section className={card}>
            <h2 className="mb-3 text-[15px] font-semibold">{E.cover}</h2>
            <CoverField
              name="coverKey"
              defaultKey={post?.coverKey}
              onChange={() => {
                touch();
                // The field updates its hidden input on the next render.
                setTimeout(() => setCover(((form.current?.elements.namedItem("coverKey") as HTMLInputElement | null)?.value ?? "").trim()), 0);
              }}
              labels={{ cover: E.cover, coverHint: E.coverHint, chooseUpload: E.chooseUpload, noUploads: E.noUploads, upload: E.upload, replace: E.replace, remove: E.remove, failed: E.uploadFailed }}
            />
            {fe.coverKey && <p className="mt-2 text-xs text-danger">{err(fe.coverKey)}</p>}
          </section>

          <section className={card}>
            <h2 className="mb-2 flex items-center gap-2 text-[15px] font-semibold">
              <ListTree className="size-4 text-muted-foreground" /> {E.outline}
            </h2>
            {outline.length === 0 ? (
              <p className="text-xs text-muted-foreground">{E.outlineEmpty}</p>
            ) : (
              <ol className="flex flex-col gap-1 text-sm">
                {outline.map((h, i) => (
                  <li key={i} className={cn("truncate", h.level === 3 ? "pl-4 text-muted-foreground" : "font-medium")}>
                    {h.text}
                  </li>
                ))}
              </ol>
            )}
          </section>

          <details className={card} open={!!(post?.sourceUrl || post?.sourceName)}>
            <summary className="cursor-pointer list-none text-[15px] font-semibold">{E.source}</summary>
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
            <summary className="cursor-pointer list-none text-[15px] font-semibold">{E.seo}</summary>
            <div className="mt-3 flex flex-col gap-3">
              <p className={hint}>{E.seoHint}</p>
              <label className={label}>
                <span className="flex justify-between gap-2">
                  {E.seoTitle}
                  <span className={cn(hint, seoTitle.length > 60 && "text-warning")}>{num(seoTitle.length)}/{num(60)}</span>
                </span>
                <input name="seoTitle" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} maxLength={200} className={fieldClass} />
              </label>
              <label className={label}>
                <span className="flex justify-between gap-2">
                  {E.seoDescription}
                  <span className={cn(hint, seoDesc.length > 160 && "text-warning")}>{num(seoDesc.length)}/{num(160)}</span>
                </span>
                <textarea name="seoDescription" value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} rows={3} maxLength={300} className={area} />
              </label>
              <div className="rounded-2xl bg-muted/60 p-3">
                <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <Search className="size-3" /> {E.searchPreview}
                </p>
                <p className="truncate text-xs text-muted-foreground">nirdeshona.com › blog</p>
                <p className="line-clamp-1 text-[15px] font-medium text-[#1a0dab] dark:text-[#8ab4f8]">{seoTitle || title || E.untitled}</p>
                <p className="line-clamp-2 text-xs text-muted-foreground">{seoDesc || excerpt || "…"}</p>
              </div>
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
      </div>

      {preview && (
        <div role="dialog" aria-modal="true" aria-label={E.preview} className="fixed inset-0 z-[80] flex flex-col bg-background">
          <div className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-3 sm:px-5">
            <span className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold">
              <Eye className="size-4 shrink-0" /> <span className="truncate">{E.preview}</span>
              <span className="hidden truncate font-normal text-muted-foreground sm:inline">— {E.previewNote}</span>
            </span>
            <button type="button" onClick={() => setPreview(false)} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background">
              <X className="size-4" /> {E.closePreview}
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <article className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
              <p className="text-sm text-muted-foreground">
                {categories.find((c) => c.id === category)?.name ?? ""}
                {category ? " · " : ""}
                {num(minutes)} {E.minRead}
              </p>
              <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">{title || E.untitled}</h1>
              {excerpt && <p className="mt-3 text-lg leading-relaxed text-muted-foreground">{excerpt}</p>}
              {cover && (
                // eslint-disable-next-line @next/next/no-img-element -- an uploaded R2 file, shown as is
                <img src={publicUrl(cover) ?? ""} alt="" className="mt-6 aspect-video w-full rounded-3xl object-cover" />
              )}
              <div className="mt-8">
                <Markdown className="prose-nd">{body}</Markdown>
              </div>
            </article>
          </div>
        </div>
      )}
    </form>
  );
}
