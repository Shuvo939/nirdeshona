import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { AuthCard } from "@/components/auth/auth-card";
import { AuthForm } from "@/components/auth/auth-form";
import { googleClientId, googleEnabled } from "@/lib/auth/google";
import { getSessionUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export const metadata: Metadata = { robots: { index: false } };

export default async function Page({ params, searchParams }: PageProps<"/[lang]/signup">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const next = (await searchParams).next;
  if (await getSessionUser()) redirect(`/${lang}/dashboard`);
  const t = getDict(lang);
  return (
    <AuthCard title={t.auth.signupTitle} text={t.auth.signupSub} home={`/${lang}`}>
      <AuthForm mode="signup" locale={lang} t={t.auth} next={typeof next === "string" ? next : undefined} google={googleEnabled()} googleClientId={googleClientId()} />
    </AuthCard>
  );
}
