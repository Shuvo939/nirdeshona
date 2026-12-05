import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AuthCard } from "@/components/auth/auth-card";
import { ForgotPasswordForm } from "@/components/auth/reset-forms";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export const metadata: Metadata = { robots: { index: false } };

export default async function Page({ params }: PageProps<"/[lang]/forgot-password">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  return (
    <AuthCard title={t.auth.forgotTitle} text={t.auth.forgotSub} home={`/${lang}`}>
      <ForgotPasswordForm locale={lang} t={t.auth} />
    </AuthCard>
  );
}
