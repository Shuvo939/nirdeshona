import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AccountView } from "@/components/account/account-view";
import { ExperienceEditor } from "@/components/account/experience-editor";

import { ProfileBar } from "@/components/profile/profile-bar";

import { requireUser } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { profileHref } from "@/lib/profile/link";
import { profileEditData } from "@/lib/profile/mine";
import { publicUrl } from "@/lib/storage/url";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** Editing your profile lives with the profile (not in Settings): photo, cover, details and experience. */
export default async function EditProfilePage({ params }: PageProps<"/[lang]/dashboard/profile/edit">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/profile/edit`);
  const t = getDict(lang);
  const P = t.profile;
  const d = await profileEditData(user.id);
  const avatar = publicUrl(d.profile?.avatarKey) ?? user.image;
  return (
    <>
      {/* A full-screen page that opens like a popup: ✕ goes back to where you were. */}
      <ProfileBar full close name={P.editTitle} home={href(lang, "/dashboard/profile")} backLabel={P.photo.close} />
      <div className="mx-auto flex max-w-3xl flex-col gap-2 px-4 pb-10 pt-3 sm:gap-5">
        <AccountView
          t={t.account}
          pt={t.profile}
          authT={t.auth}
          locale={lang}
          user={{ id: user.id, name: user.name, email: user.email, username: d.username }}
          publicHref={profileHref(lang, { id: user.id, username: d.username })}
          origin={env("NEXT_PUBLIC_SITE_URL") ?? "https://nirdeshona.com"}
          avatar={avatar}
          profile={{
            bio: d.profile?.bio ?? "",
            institution: d.profile?.institution ?? "",
            levelSlug: d.profile?.levelSlug ?? "",
            district: d.profile?.district ?? "",
            phone: d.profile?.phone ?? "",
          }}
          levels={d.levels.map((l) => ({ value: l.slug, label: lang === "bn" ? l.nameBn : l.nameEn }))}
          hasPassword={false}
          editorLabels={t.imageEditor}
        />
        <div id="experience" className="scroll-mt-24">
          <ExperienceEditor items={d.experiences} locale={lang} L={t.profile.experience} />
        </div>
      </div>
    </>
  );
}
