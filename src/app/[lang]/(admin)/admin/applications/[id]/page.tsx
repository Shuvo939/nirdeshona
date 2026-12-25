import { ExternalLink, Mail, Phone } from "@/components/icons";
import { notFound } from "next/navigation";

import { ApplicationReview } from "@/components/admin/forms/application-review";
import { AdminHeader, btnGhost, Card } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { getApplication } from "@/lib/work";
import { areaLabelEn } from "@/lib/work/rules";

export const metadata = { title: "Applications — details" };

/** One application: the applicant's words and links, status and private notes. */
export default async function ApplicationPage({ params }: PageProps<"/[lang]/admin/applications/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "admin");
  const r = /^[0-9a-f-]{36}$/.test(id) ? await getApplication(id) : null;
  if (!r) notFound();
  const { a } = r;
  const back = `/${lang}/admin/applications`;
  const row = "flex items-center gap-2 text-sm";
  return (
    <>
      <AdminHeader
        title={a.name}
        text={`${r.openingTitle || r.openingTitleBn || "General application"} · ${areaLabelEn(a.area)} · received ${formatDate(a.createdAt, "en")}`}
        action={
          <Link className={btnGhost} href={back}>
            All applications
          </Link>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <a href={`mailto:${a.email}`} className={`${row} font-semibold hover:text-primary`}>
              <Mail className="size-4" /> {a.email}
            </a>
            {a.phone && (
              <a href={`tel:${a.phone.replace(/\s/g, "")}`} className={`${row} hover:text-primary`}>
                <Phone className="size-4" /> {a.phone}
              </a>
            )}
            {a.city && <span className={`${row} text-muted-foreground`}>{a.city}</span>}
          </div>
          <p className="whitespace-pre-line leading-relaxed">{a.message}</p>
          {a.link && (
            <a href={a.link} target="_blank" rel="noopener noreferrer nofollow" className={`${row} w-fit break-all font-semibold text-primary`}>
              <ExternalLink className="size-4 shrink-0" /> {a.link}
            </a>
          )}
          {r.openingSlug && (
            <Link href={`/${lang}/work-with-us/${r.openingSlug}`} className="text-xs text-muted-foreground hover:text-primary">
              View the role
            </Link>
          )}
        </Card>
        <Card className="h-fit">
          <ApplicationReview id={a.id} status={a.status} notes={a.notes} back={back} />
        </Card>
      </div>
    </>
  );
}
