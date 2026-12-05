import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/reset-forms";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export const metadata: Metadata = { robots: { index: false } };

// Better Auth redirects here with ?token=… (valid) or ?error=INVALID_TOKEN.
export default async function Page({ params, searchParams }: PageProps<"/[lang]/reset-password">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { token, error } = await searchParams;
  const t = getDict(lang);
  return (
    <AuthCard title={t.auth.resetTitle} text={t.auth.resetSub} home={`/${lang}`}>
      <ResetPasswordForm locale={lang} t={t.auth} token={typeof token === "string" ? token : undefined} tokenError={!!error} />
    </AuthCard>
  );
}
