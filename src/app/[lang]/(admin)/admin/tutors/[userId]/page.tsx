import { notFound } from "next/navigation";

import { AdminHeader, Badge, Card } from "@/components/admin/ui";
import { ReviewToggle, TutorDecision } from "@/components/admin/tutor-decision";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { getTutorAdmin, levelNames } from "@/lib/tutors";
import { districtName } from "@/lib/tutors/places";
import type { TutorStatus } from "@/lib/tutors/rules";

export const metadata = { title: "Tutors — details" };

/** One tutor: everything they entered, their private document, the decision, and their reviews. */
export default async function AdminTutor({ params }: PageProps<"/[lang]/admin/tutors/[userId]">) {
  const { lang, userId } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor", `/${lang}/admin/tutors/${userId}`);
  const [row, names] = await Promise.all([getTutorAdmin(decodeURIComponent(userId)), levelNames("en")]);
  if (!row) notFound();
  const T = row.tutor;
  const L = getDict("en").tutors;
  const docUrl = `/api/tutors/doc/${encodeURIComponent(T.userId)}`;
  const facts: [string, string][] = [
    ["Code", T.code],
    ["Email", row.email],
    ["Joined", formatDate(row.joined, "en")],
    ["Headline", T.headline],
    ["Education", T.education],
    ["Experience", `${T.experienceYears} years`],
    ["Subjects", T.subjects.join(", ")],
    ["Classes", T.levels.map((l) => names[l] ?? l).join(", ")],
    ["Medium", T.mediums.map((m) => L.mediums[m as keyof typeof L.mediums] ?? m).join(", ")],
    ["How", T.modes.map((m) => L.modes[m as keyof typeof L.modes] ?? m).join(", ")],
    ["District", districtName(T.district, "en")],
    ["Areas", T.areas || "—"],
    ["Gender", T.gender ?? "—"],
    ["Fee", T.feeMin || T.feeMax ? `৳${T.feeMin ?? "?"}–${T.feeMax ?? "?"} / month` : "—"],
    ["Availability", T.availability || "—"],
  ];

  return (
    <div>
      <AdminHeader
        title={row.name}
        text={row.banned ? "This account is blocked." : undefined}
        action={
          <Link href={`/${lang}/tutors/${T.code}`} className="text-sm font-semibold hover:underline">
            Open tutor page →
          </Link>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-5">
          <Card>
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs font-semibold text-muted-foreground">{k}</dt>
                  <dd className="text-sm">{v}</dd>
                </div>
              ))}
            </dl>
            {T.about && <p className="mt-4 whitespace-pre-line border-t border-border pt-4 text-sm">{T.about}</p>}
          </Card>
          <Card>
            <h2 className="mb-3 font-semibold">Reviews ({row.reviews.length})</h2>
            {row.reviews.length ? (
              <ul className="flex flex-col divide-y divide-border">
                {row.reviews.map((r) => (
                  <li key={r.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                    <div>
                      <p className="font-semibold">
                        {"★".repeat(r.rating)} · {r.name} · <span className="font-normal text-muted-foreground">{formatDate(r.createdAt, "en")}</span> {r.status === "hidden" && <Badge value="hidden" />}
                      </p>
                      {r.body && <p className="mt-1">{r.body}</p>}
                    </div>
                    <ReviewToggle id={r.id} status={r.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No reviews yet.</p>
            )}
          </Card>
        </div>
        <div className="flex flex-col gap-5">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Decision</h2>
              <Badge value={T.status} />
            </div>
            {T.verifiedAt && (
              <p className="mb-3 text-xs text-muted-foreground">
                Verified {formatDate(T.verifiedAt, "en")}
                {row.verifier ? ` by ${row.verifier}` : ""}
              </p>
            )}
            {T.rejectReason && <p className="mb-3 rounded-xl bg-danger-soft p-3 text-sm text-danger">Reason: {T.rejectReason}</p>}
            <TutorDecision userId={T.userId} status={T.status as TutorStatus} />
          </Card>
          <Card>
            <h2 className="mb-3 font-semibold">Document</h2>
            {T.docKey ? (
              <>
                {/\.pdf$/i.test(T.docKey) ? null : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={docUrl} alt="Verification document" className="mb-3 max-h-80 w-full rounded-xl border border-border object-contain" />
                )}
                <a href={docUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold hover:underline">
                  Open document ↗
                </a>
                <p className="mt-2 text-xs text-muted-foreground">Private — never shown on the site. Check that the name matches the account.</p>
              </>
            ) : (
              <p className="text-sm text-danger">No document uploaded.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
