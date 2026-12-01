import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { AuthForm } from "@/components/auth/auth-form";
import { getSessionUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export const metadata: Metadata = { robots: { index: false } };

export default async function SignupPage({ params, searchParams }: PageProps<"/[lang]/signup">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const next = (await searchParams).next;
  if (await getSessionUser()) redirect(`/${lang}/dashboard`);
  const t = getDict(lang);
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <h1 className="mb-6 text-2xl font-bold text-brand-deep">{t.auth.signupTitle}</h1>
        <AuthForm mode="signup" locale={lang} t={t.auth} next={typeof next === "string" ? next : undefined} />
      </div>
    </div>
  );
}
