import "server-only";

import { and, count, eq, gt, or } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { contactMessages } from "@/lib/db/schema";
import { queueEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { setting } from "@/lib/settings";

export const TOPICS = ["general", "support", "report", "exam", "feature", "partnership", "other"] as const;
export type Topic = (typeof TOPICS)[number];

export const ContactInput = z.object({
  topic: z.enum(TOPICS).default("general"),
  name: z.string().trim().min(2, "নাম অন্তত ২ অক্ষরের হতে হবে").max(80, "নাম বেশি বড়"),
  email: z.email("সঠিক ইমেইল দিন").max(160),
  message: z.string().trim().min(10, "অন্তত ১০ অক্ষরে লিখুন").max(4000, "বার্তা ৪০০০ অক্ষরের মধ্যে রাখুন"),
  pageUrl: z
    .string()
    .trim()
    .max(300)
    .regex(/^\/[^\s]*$/, "invalid page")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  website: z.string().max(0).optional(), // honeypot: real people leave it empty
});
export type ContactInput = z.infer<typeof ContactInput>;

const DAY = 24 * 60 * 60 * 1000;

export async function hashIp(ip: string | null): Promise<string | null> {
  if (!ip) return null;
  const data = new TextEncoder().encode(`${env("AUTH_SECRET") ?? "nd"}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Saves a message unless this sender already sent the admin-set number of messages in the last 24 hours. */
export async function submitContact(input: ContactInput, meta: { userId: string | null; ipHash: string | null }): Promise<"ok" | "rate_limited" | "duplicate"> {
  const since = new Date(Date.now() - DAY);
  const who = meta.ipHash ? or(eq(contactMessages.email, input.email), eq(contactMessages.ipHash, meta.ipHash)) : eq(contactMessages.email, input.email);
  const [{ n }] = await db.select({ n: count() }).from(contactMessages).where(and(who, gt(contactMessages.createdAt, since)));
  if (n >= (await setting("contact.perDay"))) return "rate_limited";

  const [dupe] = await db
    .select({ id: contactMessages.id })
    .from(contactMessages)
    .where(and(eq(contactMessages.email, input.email), eq(contactMessages.message, input.message), gt(contactMessages.createdAt, since)))
    .limit(1);
  if (dupe) return "duplicate";

  const [row] = await db
    .insert(contactMessages)
    .values({ topic: input.topic, name: input.name, email: input.email, message: input.message, pageUrl: input.pageUrl ?? null, userId: meta.userId, ipHash: meta.ipHash })
    .returning({ id: contactMessages.id });

  // Optional heads-up to the team; the admin inbox is the source of truth.
  const notify = env("ADMIN_EMAIL");
  if (notify) {
    const site = env("NEXT_PUBLIC_SITE_URL") ?? "https://nirdeshona.com";
    await queueEmail({
      to: notify,
      subject: `New contact message (${input.topic}) from ${input.name}`,
      eyebrow: "Contact form",
      heading: "New message from the contact form",
      body: input.message,
      details: [
        { label: "From", value: `${input.name} <${input.email}>` },
        { label: "Topic", value: input.topic },
        ...(input.pageUrl ? [{ label: "Page", value: `${site}${input.pageUrl}` }] : []),
      ],
      cta: { label: "Open the inbox", url: `${site}/en/admin/inbox` },
      template: "contact",
      priority: "low",
      idempotencyKey: `contact-${row.id}`,
    }).catch((e) => console.warn("[contact] notify failed", e instanceof Error ? e.message : e));
  }
  return "ok";
}
