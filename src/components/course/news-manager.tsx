"use client";

import { Megaphone, Pencil, Pin, Trash2 } from "@/components/icons";
import { useState, useTransition } from "react";

import { deleteAnnouncement, saveAnnouncement } from "@/app/actions/course-admin";
import { useConfirm } from "@/components/ui/confirm";
import type { Announcement } from "@/lib/courses/news";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const WORDS = {
  bn: {
    title: "ঘোষণা", help: "শিক্ষার্থীরা কোর্সের ভেতরে এটি দেখবেন। নতুন অধ্যায়, পরীক্ষার তারিখ বা সংশোধন জানাতে ব্যবহার করুন।",
    subject: "শিরোনাম", body: "বিস্তারিত (Markdown, লিংক ও $সূত্র$ চলবে)", pin: "সবার উপরে পিন করুন", bell: "এনরোল করা শিক্ষার্থীদের বেলে জানান (একবারই, ই-মেইল যাবে না)",
    post: "ঘোষণা দিন", save: "সংরক্ষণ করুন", cancel: "বাতিল", edit: "সম্পাদনা", del: "মুছুন", confirm: "ঘোষণাটি মুছবেন?", none: "এখনো কোনো ঘোষণা দেওয়া হয়নি।",
    posted: "ঘোষণা দেওয়া হয়েছে", saved: "সংরক্ষণ হয়েছে", rung: "{n} জনের বেলে গেছে", failed: "কাজটি হয়নি। আবার চেষ্টা করুন।", short: "শিরোনাম অন্তত ৩ অক্ষরের হতে হবে।", pinned: "পিন করা",
  },
  en: {
    title: "Announcements", help: "Learners see these inside the course. Use them for new chapters, exam dates or corrections.",
    subject: "Title", body: "Details (Markdown, links and $maths$ work)", pin: "Pin to the top", bell: "Ring enrolled learners' bells (once only, no e-mail)",
    post: "Post announcement", save: "Save", cancel: "Cancel", edit: "Edit", del: "Delete", confirm: "Delete this announcement?", none: "No announcements yet.",
    posted: "Announcement posted", saved: "Saved", rung: "sent to {n} bells", failed: "That did not work. Try again.", short: "The title needs at least 3 characters.", pinned: "Pinned",
  },
};

/** Write, change and remove a course's announcements (Studio and the admin course page). */
export function NewsManager({ courseId, initial, locale }: { courseId: string; initial: Announcement[]; locale: Locale }) {
  const W = WORDS[locale];
  const empty = { id: null as string | null, title: "", body: "", pinned: false, notify: true };
  const [items, setItems] = useState(initial);
  const [form, setForm] = useState(empty);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  const [confirm, dialog] = useConfirm(locale);

  const save = () => {
    if (form.title.trim().length < 3) return setMsg({ ok: false, text: W.short });
    start(async () => {
      const r = await saveAnnouncement(courseId, form).catch(() => null);
      if (!r?.ok) return setMsg({ ok: false, text: W.failed });
      setItems(r.items);
      setMsg({ ok: true, text: [form.id ? W.saved : W.posted, r.rung ? W.rung.replace("{n}", formatNumber(r.rung, locale)) : ""].filter(Boolean).join(", ") });
      setForm(empty);
    });
  };
  const field = "w-full rounded-2xl border border-border bg-background px-4 text-[15px] outline-none focus:border-foreground/40";

  return (
    <section className="sheet flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft sm:p-5">
      {dialog}
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Megaphone className="size-5" /> {W.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{W.help}</p>
      </div>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label className="flex flex-col gap-1 text-sm font-semibold">
          {W.subject}
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={160} className={cn(field, "h-11 font-normal")} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          {W.body}
          <textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} rows={5} maxLength={8000} className={cn(field, "py-3 font-normal leading-relaxed")} />
        </label>
        <label className="flex items-center gap-2.5 text-sm">
          <input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })} className="size-4 accent-[var(--foreground)]" /> {W.pin}
        </label>
        {!form.id && (
          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" checked={form.notify} onChange={(e) => setForm({ ...form, notify: e.target.checked })} className="size-4 accent-[var(--foreground)]" /> {W.bell}
          </label>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" disabled={busy} className="inline-flex h-11 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background disabled:opacity-50">
            {form.id ? W.save : W.post}
          </button>
          {form.id && (
            <button type="button" onClick={() => setForm(empty)} className="h-11 rounded-full bg-muted px-5 text-sm font-semibold">
              {W.cancel}
            </button>
          )}
          {msg && (
            <span role="status" className={cn("text-sm", msg.ok ? "text-success" : "text-danger")}>
              {msg.text}
            </span>
          )}
        </div>
      </form>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{W.none}</p>
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {items.map((i) => (
            <li key={i.id} className="flex items-start gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 font-semibold">
                  {i.pinned && <Pin className="size-4 shrink-0" aria-label={W.pinned} />} <span className="min-w-0 break-words">{i.title}</span>
                </p>
                {i.body && <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{i.body}</p>}
                <p className="mt-1 text-xs text-muted-foreground">{formatDate(i.createdAt, locale)}</p>
              </div>
              <button type="button" aria-label={W.edit} title={W.edit} onClick={() => (setMsg(null), setForm({ id: i.id, title: i.title, body: i.body, pinned: i.pinned, notify: false }))} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted">
                <Pencil className="size-4" />
              </button>
              <button
                type="button"
                aria-label={W.del}
                title={W.del}
                onClick={async () => {
                  if (!(await confirm({ title: W.confirm, mode: "forever" }))) return;
                  start(async () => {
                    const r = await deleteAnnouncement(courseId, i.id).catch(() => null);
                    if (!r?.ok) return setMsg({ ok: false, text: W.failed });
                    setItems(r.items);
                    if (form.id === i.id) setForm(empty);
                  });
                }}
                className="grid size-10 shrink-0 place-items-center rounded-full text-danger hover:bg-danger-soft"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
