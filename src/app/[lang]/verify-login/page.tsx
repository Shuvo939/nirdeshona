import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { AuthCard } from "@/components/auth/auth-card";
import { StaffCodeForm } from "@/components/auth/staff-code-form";
import { safeNextPath } from "@/lib/auth/cookies";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export const metadata: Metadata = { robots: { index: false } };

/** Staff sessions confirm the code e-mailed to them before staff tools open. */
export default async function Page({ params, searchParams }: PageProps<"/[lang]/verify-login">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const next = safeNextPath((await searchParams).next, `/${lang}/admin`);
  const user = await requireUser(lang, `/${lang}/verify-login`);
  if (!user.needsCode) redirect(next);
  const t = getDict(lang);
  return (
    <AuthCard title={t.auth.staffTitle} home={`/${lang}`}>
      <StaffCodeForm locale={lang} email={user.email} next={next} t={t.auth} />
    </AuthCard>
  );
}
