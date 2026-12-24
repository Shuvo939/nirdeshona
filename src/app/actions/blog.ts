"use server";

import { and, eq, like, ne, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { clearShared, SHARED } from "@/lib/shared-cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { roleAtLeast } from "@/lib/auth/session";
import { blogSection, getBlogPost, getWriter } from "@/lib/blog/queries";
import { canEditPost, canWrite, cleanSourceUrl, freeSlug, statusOnSubmit } from "@/lib/blog/rules";
import { notify } from "@/lib/community/notify";
import { localeTaken, markTranslationsStale, newOriginal } from "@/lib/content/posts";
import { db } from "@/lib/db";
import { joinFields, screenFor } from "@/lib/moderation";
import { trashItem } from "@/lib/trash";
import { articles, media, userRoles, users, writerApplications } from "@/lib/db/schema";
import { postCapacity } from "@/lib/auth/capacity";
import { rateLimited } from "@/lib/edge";
import { readingMinutes, slugify } from "@/lib/slug";

/*
 * Blog writing (Step 8). Errors are short codes; the pages turn them into Bangla or English
 * (dict `blog.errors`). Staff actions (reviewing applications and posts) are logged.
 */

function refresh() {
  revalidatePath("/[lang]", "layout");
  clearShared(SHARED.content);
}

const opt = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

async function authorLocale(userId: string): Promise<"bn" | "en"> {
  const [u] = await db.select({ locale: users.locale }).from(users).where(eq(users.id, userId));
  return u?.locale === "en" ? "en" : "bn";
}

/* ------------------------------------------------------------------ applying */


/** Applications to write for the blog are closed: the team writes it; members post in the feed. */
/**
 * What the blog's "Write" popup needs: whether this member may write (the team and members an
 * admin made writers), the blog's topics, and whether their posts go out without review.
 * Staff who must confirm a sign-in code are sent to the page, which asks for it.
 */
export async function writeAccess(lang: "bn" | "en"): Promise<{ state: "guest" | "closed" | "code" | "ok"; categories?: { id: string; name: string }[]; canPublish?: boolean }> {
  const { getSessionUser } = await import("@/lib/auth/session");
  const { pick } = await import("@/lib/i18n/config");
  const { publishesDirectly } = await import("@/lib/blog/rules");
  const user = await getSessionUser().catch(() => null);
  if (!user) return { state: "guest" };
  if (user.needsCode && roleAtLeast(user.actualRole, "editor")) return { state: "code" };
  const writer = { id: user.id, role: user.role, writerSince: (await getWriter(user.id))?.writerSince ?? null };
  if (!canWrite(writer)) return { state: "closed" };
  const blog = await blogSection();
  if (!blog) return { state: "closed" };
  const byId = new Map(blog.categories.map((c) => [c.id, c]));
  const categories = blog.categories.map((c) => {
    const parent = c.parentId ? byId.get(c.parentId) : null;
    return { id: c.id, name: parent ? `${pick(parent, "name", lang)} › ${pick(c, "name", lang)}` : pick(c, "name", lang) };
  });
  return { state: "ok", categories, canPublish: publishesDirectly(writer) };
}

export async function applyToWrite(_p: ActionState, _form: FormData): Promise<ActionState> {
  void _p;
  void _form;
  return { error: "closed" };
}

/* ------------------------------------------------------------------ writing */

const PostInput = z.object({
  id: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .pipe(z.uuid().nullable()),
  intent: z.enum(["autosave", "draft", "submit"]),
  locale: z.enum(["bn", "en"]),
  categoryId: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .pipe(z.uuid().nullable()),
  title: z.string().trim().min(3, "too_short").max(200, "too_long"),
  excerpt: opt(400),
  body: z.string().max(200_000, "too_long").default(""),
  coverKey: opt(300),
  seoTitle: opt(200),
  seoDescription: opt(300),
  sourceName: opt(120),
  sourceUrl: opt(500),
  sourcePermission: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
});

/**
 * Create or update a blog post. `intent`: autosave / draft keep the status (a post in review stays
 * in review); submit sends it to an editor, or publishes it for staff.
 */
export async function saveBlogPost(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser();
  const writer = { id: user.id, role: user.role, writerSince: (await getWriter(user.id))?.writerSince ?? null };
  if (!canWrite(writer)) return { error: "not_writer" };
  if (await rateLimited("normal", `blog-save:${user.id}`)) return { error: "slow_down" };

  const parsed = PostInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;

  const blog = await blogSection();
  if (!blog) return { error: "no_blog" };
  if (d.categoryId && !blog.categories.some((c) => c.id === d.categoryId)) return { fieldErrors: { categoryId: "bad_category" } };
  if (d.intent === "submit" && !d.categoryId) return { fieldErrors: { categoryId: "required" } };
  if (d.intent === "submit" && d.body.trim().length < 200) return { fieldErrors: { body: "too_short" } };

  // A republished piece needs the author's permission; a bare link without it is refused.
  const sourceUrl = d.sourceUrl ? cleanSourceUrl(d.sourceUrl) : null;
  if (d.sourceUrl && !sourceUrl) return { fieldErrors: { sourceUrl: "bad_url" } };
  if ((sourceUrl || d.sourceName) && !d.sourcePermission && d.intent === "submit") return { fieldErrors: { sourcePermission: "required" } };

  // Content filter on submit (autosave and drafts stay private, so they are not checked).
  if (d.intent === "submit") {
    const mod = await screenFor(user, "post", joinFields(d.title, d.excerpt, d.body), d.locale);
    if (!mod.ok) return { error: mod.error };
  }

  const existing = d.id ? await getBlogPost(d.id) : null;
  if (d.id && !existing) return { error: "not_found" };
  if (existing && !canEditPost(writer, { authorId: existing.article.authorId, status: existing.article.status })) return { error: "locked" };

  // The cover must be an upload of this writer (staff may use any library image).
  if (d.coverKey && d.coverKey !== existing?.article.coverKey) {
    const [m] = await db.select({ uploadedBy: media.uploadedBy, mime: media.mime }).from(media).where(eq(media.key, d.coverKey));
    if (!m || !m.mime.startsWith("image/") || (m.uploadedBy !== user.id && !roleAtLeast(user.role, "editor"))) return { fieldErrors: { coverKey: "bad_cover" } };
  }

  // A post that has a version in the other language can't switch to that language.
  if (existing && existing.article.locale !== d.locale && (await localeTaken(existing.article.postId, d.locale, existing.article.id))) return { error: "language_taken" };

  const was = existing?.article.status ?? "draft";
  const status = d.intent === "submit" ? statusOnSubmit(writer) : was;
  // Role capacity: how many posts a writer may send for review a day (Roles & capacities).
  if (d.intent === "submit" && status === "review" && was !== "review") {
    const cap = await postCapacity(user.id, roleAtLeast(user.role, "editor"));
    if (cap) return { error: cap };
  }
  const now = new Date();

  // Slug follows the title until the post is first published; then the URL stays put.
  let slug = existing?.article.slug ?? "";
  if (!existing?.article.publishedAt) {
    const base = slugify(d.title).slice(0, 80).replace(/-+$/, "") || "post";
    const taken = await db
      .select({ slug: articles.slug })
      .from(articles)
      .where(and(eq(articles.locale, d.locale), or(eq(articles.slug, base), like(articles.slug, `${base}-%`)), existing ? ne(articles.id, existing.article.id) : undefined));
    slug = freeSlug(base, taken.map((t) => t.slug));
  }

  const values = {
    sectionId: blog.section.id,
    categoryId: d.categoryId,
    locale: d.locale,
    slug,
    title: d.title,
    excerpt: d.excerpt,
    body: d.body,
    coverKey: d.coverKey,
    seoTitle: d.seoTitle,
    seoDescription: d.seoDescription,
    sourceName: d.sourceName,
    sourceUrl,
    status,
    readingMinutes: readingMinutes(d.body),
    updatedAt: now,
    ...(d.intent === "submit" && status === "review" ? { submittedAt: now, reviewNote: null } : {}),
    ...(status === "published" && was !== "published"
      ? { publishedAt: existing?.article.publishedAt ?? now, reviewedBy: user.id, reviewedAt: now, reviewNote: null }
      : {}),
  };

  let id = d.id;
  if (existing) {
    await db.update(articles).set(values).where(eq(articles.id, existing.article.id));
    const a = existing.article;
    if (a.title !== d.title || a.body !== d.body) await markTranslationsStale({ ...a, title: d.title, body: d.body });
  } else {
    id = crypto.randomUUID();
    await db.insert(articles).values({ ...values, ...(await newOriginal(id, d.locale)), id, authorId: user.id });
  }

  if (d.intent === "submit") await logActivity(user.id, status === "published" ? "blog.publish" : "blog.submit", { type: "article", id: id! }, { title: d.title });
  if (status === "published" || was === "published") refresh();
  return { ok: true, id: id! };
}

/** Take a post back out of review to keep working on it. */
export async function withdrawBlogPost(id: string): Promise<ActionState> {
  const user = await actionUser();
  if (!z.uuid().safeParse(id).success) return { error: "not_found" };
  const post = await getBlogPost(id);
  if (!post || post.article.authorId !== user.id) return { error: "not_found" };
  if (post.article.status !== "review") return { error: "locked" };
  await db.update(articles).set({ status: "draft", submittedAt: null, updatedAt: new Date() }).where(eq(articles.id, id));
  return { ok: true };
}

/** A writer deletes their own unpublished post. Published posts are archived by an editor instead. */
export async function deleteBlogDraft(id: string): Promise<ActionState> {
  const user = await actionUser();
  if (!z.uuid().safeParse(id).success) return { error: "not_found" };
  const post = await getBlogPost(id);
  if (!post || post.article.authorId !== user.id) return { error: "not_found" };
  if (post.article.publishedAt || !["draft", "review"].includes(post.article.status)) return { error: "locked" };
  // To the writer's bin (dashboard → Trash): restorable for 30 days.
  await trashItem("article", id, user.id);
  return { ok: true };
}

/* ------------------------------------------------------------------ editors */

const ApplicationDecision = z.object({ id: z.uuid(), decision: z.enum(["approve", "reject"]), note: opt(600) });

export async function reviewWriterApplication(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const parsed = ApplicationDecision.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const { id, decision, note } = parsed.data;
  if (decision === "reject" && !note) return { fieldErrors: { note: "Tell the applicant why (they will see this)." } };

  const [app] = await db.select().from(writerApplications).where(eq(writerApplications.id, id));
  if (!app) return { error: "Application not found" };
  if (app.status !== "pending") return { error: "This application was already decided" };

  const now = new Date();
  await db.update(writerApplications).set({ status: decision === "approve" ? "approved" : "rejected", note, reviewedBy: user.id, reviewedAt: now }).where(eq(writerApplications.id, id));
  if (decision === "approve") {
    await db.update(users).set({ writerSince: now }).where(eq(users.id, app.userId));
    await db.insert(userRoles).values({ userId: app.userId, role: "writer", grantedBy: user.id }).onConflictDoNothing();
  }

  const bn = (await authorLocale(app.userId)) === "bn";
  await notify(app.userId, {
    kind: "system",
    title: decision === "approve" ? (bn ? "আপনি এখন নির্দেশনার লেখক! লেখা শুরু করুন।" : "You're now a Nirdeshona writer — start writing!") : bn ? "লেখক আবেদনের উত্তর এসেছে" : "Your writer application was answered",
    body: note,
    email: {
      title: decision === "approve" ? "You're now a Nirdeshona writer — start writing!" : "Your writer application was answered",
      body: note || (decision === "approve" ? "Your application was approved. You can now write and submit posts for review." : "An editor reviewed your writer application."),
    },
    href: "/dashboard/studio/writing",
  });
  await logActivity(user.id, decision === "approve" ? "writer.approve" : "writer.reject", { type: "user", id: app.userId }, { application: id });
  return { ok: true };
}

/** Take writer access away (admin+). Their published posts stay. */
export async function revokeWriter(userId: string): Promise<ActionState> {
  const user = await actionUser("admin");
  await db.update(users).set({ writerSince: null }).where(eq(users.id, userId));
  await db.delete(userRoles).where(and(eq(userRoles.userId, userId), eq(userRoles.role, "writer")));
  await logActivity(user.id, "writer.revoke", { type: "user", id: userId });
  return { ok: true };
}

const PostDecision = z.object({
  id: z.uuid(),
  decision: z.enum(["publish", "return"]),
  note: opt(1000),
  categoryId: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .pipe(z.uuid().nullable()),
});

/** An editor publishes a submitted post (optionally filing it under another category) or sends it back with a note. */
export async function reviewBlogPost(_p: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const parsed = PostDecision.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const { id, decision, note, categoryId } = parsed.data;
  if (decision === "return" && !note) return { fieldErrors: { note: "Tell the writer what to change (they will see this)." } };

  const post = await getBlogPost(id);
  if (!post) return { error: "Post not found" };
  if (post.article.status !== "review") return { error: "This post is not waiting for review" };
  const blog = await blogSection();
  const category = categoryId ?? post.article.categoryId;
  if (decision === "publish" && (!category || !blog?.categories.some((c) => c.id === category))) return { fieldErrors: { categoryId: "Choose a blog category" } };

  const now = new Date();
  if (decision === "publish") {
    await db
      .update(articles)
      .set({ status: "published", categoryId: category, publishedAt: post.article.publishedAt ?? now, reviewedBy: user.id, reviewedAt: now, reviewNote: note, updatedAt: now })
      .where(eq(articles.id, id));
  } else {
    await db.update(articles).set({ status: "draft", reviewNote: note, updatedAt: now }).where(eq(articles.id, id));
  }

  if (post.article.authorId) {
    const bn = (await authorLocale(post.article.authorId)) === "bn";
    const catSlug = blog?.categories.find((c) => c.id === category)?.slug ?? "general";
    await notify(post.article.authorId, {
      kind: "system",
      title:
        decision === "publish"
          ? bn ? `আপনার লেখা প্রকাশিত হয়েছে: ${post.article.title}` : `Your post is live: ${post.article.title}`
          : bn ? `সম্পাদক আপনার লেখায় পরিবর্তন চেয়েছেন: ${post.article.title}` : `An editor asked for changes: ${post.article.title}`,
      body: note,
      email: {
        title: decision === "publish" ? `Your post is live: ${post.article.title}` : `An editor asked for changes: ${post.article.title}`,
        body: note || (decision === "publish" ? "Your post has been published. Share it with your readers." : "Open the post to see what to change, then submit it again."),
      },
      href: decision === "publish" ? `/blog/${catSlug}/${post.article.slug}` : `/dashboard/studio/writing/${id}`,
    });
  }
  await logActivity(user.id, decision === "publish" ? "blog.approve" : "blog.return", { type: "article", id }, { title: post.article.title });
  if (decision === "publish") refresh();
  return { ok: true };
}

/* ------------------------------------------------------------------ remove a post (⋯ menu) */

/**
 * "Delete post" from the post's ⋯ menu: its author, an admin or a super admin. The post is
 * archived — gone from the feed, profile, search and its own address — so it can be restored
 * from Admin → Articles if it was a mistake (comments and reactions stay attached).
 */
export async function removePost(id: string): Promise<ActionState> {
  const user = await actionUser();
  if (!z.uuid().safeParse(id).success) return { error: "not_found" };
  const [row] = await db.select({ authorId: articles.authorId, title: articles.title, status: articles.status }).from(articles).where(eq(articles.id, id));
  if (!row) return { error: "not_found" };
  if (row.authorId !== user.id && !roleAtLeast(user.role, "admin")) return { error: "forbidden" };
  await trashItem("article", id, user.id);
  await logActivity(user.id, "article.remove", { type: "article", id }, { title: row.title, by: row.authorId === user.id ? "author" : "admin" });
  refresh();
  return { ok: true };
}
