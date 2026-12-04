import { BrandMark } from "@/components/layout/brand";

export type CertificateData = {
  brand: string;
  label: string; // "সমাপনী সনদ" / "Certificate of completion"
  kicker: string; // "CERTIFICATE"
  intro: string;
  name: string;
  completed: string;
  course: string;
  duration: string;
  date: string;
  dateLabel: string;
  instructor: string;
  instructorLabel: string;
  serialLabel: string;
  serial: string;
  verifyUrl: string;
  qrSvg: string;
};

const Star = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden>
    <path
      d="M16 3.5l3.2 9.3 9.3 3.2-9.3 3.2L16 28.5l-3.2-9.3L3.5 16l9.3-3.2z"
      fill="currentColor"
    />
  </svg>
);

/**
 * The certificate as a fixed 1123×794 sheet (A4 landscape). Never reflows: the viewer scales it
 * to the screen, and the same node is turned into the PNG/PDF download.
 */
export function CertificateSheet({
  d,
  id,
}: {
  d: CertificateData;
  id?: string;
}) {
  return (
    <div
      id={id}
      className="cert-sheet relative overflow-hidden"
      style={{ width: 1123, height: 794 }}
    >
      {/* frame */}
      <div
        className="absolute inset-[22px] rounded-[18px] border-[3px]"
        style={{ borderColor: "var(--cert-gold)" }}
      />
      <div
        className="absolute inset-[34px] rounded-[12px] border"
        style={{
          borderColor: "color-mix(in srgb, var(--cert-teal) 35%, transparent)",
        }}
      />
      {/* ornaments */}
      <Star className="absolute -right-24 -top-24 size-[360px] text-[color:var(--cert-teal)] opacity-[0.06]" />
      <Star className="absolute -bottom-28 -left-28 size-[380px] text-[color:var(--cert-gold)] opacity-[0.1]" />
      {[
        "left-[48px] top-[48px]",
        "right-[48px] top-[48px]",
        "left-[48px] bottom-[48px]",
        "right-[48px] bottom-[48px]",
      ].map((p) => (
        <Star
          key={p}
          className={`absolute ${p} size-5 text-[color:var(--cert-gold)]`}
        />
      ))}

      <div className="absolute inset-[60px] flex flex-col items-center text-center">
        <div className="flex items-center gap-3">
          <BrandMark className="size-12" />
          <span
            className="font-display text-[30px]"
            style={{ color: "var(--cert-deep)" }}
          >
            {d.brand}
          </span>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center">
          <p
            className="text-[13px] font-semibold uppercase tracking-[0.42em]"
            style={{ color: "var(--cert-gold)" }}
          >
            {d.kicker}
          </p>
          <h1
            className="mt-1 font-display text-[54px] leading-tight"
            style={{ color: "var(--cert-deep)" }}
          >
            {d.label}
          </h1>

          <p
            className="mt-4 text-[18px]"
            style={{ color: "var(--cert-muted)" }}
          >
            {d.intro}
          </p>
          <p
            className="mt-2 max-w-[860px] truncate px-6 pb-2 font-display text-[50px] leading-snug"
            style={{
              color: "var(--cert-teal)",
              borderBottom: "2px solid var(--cert-gold-soft)",
            }}
          >
            {d.name}
          </p>
          <p
            className="mt-4 text-[18px]"
            style={{ color: "var(--cert-muted)" }}
          >
            {d.completed}
          </p>
          <p className="mt-1 line-clamp-2 max-w-[820px] text-[28px] font-semibold leading-snug">
            {d.course}
          </p>
          <p
            className="mt-1 text-[15px]"
            style={{ color: "var(--cert-muted)" }}
          >
            {d.duration}
          </p>
        </div>

        <div className="grid w-full grid-cols-[1fr_auto_1fr] items-end gap-6 px-6">
          <div className="flex items-end gap-4 text-left">
            <span
              className="block size-[92px] shrink-0 rounded-lg bg-white p-1.5 shadow-sm"
              dangerouslySetInnerHTML={{ __html: d.qrSvg }}
            />
            <span className="flex flex-col gap-1 pb-1">
              <span className="text-[16px] font-semibold">{d.date}</span>
              <span
                className="w-40 border-t pt-1 text-[12px]"
                style={{
                  borderColor: "var(--cert-gold-soft)",
                  color: "var(--cert-muted)",
                }}
              >
                {d.dateLabel}
              </span>
              <span
                className="text-[11px]"
                style={{ color: "var(--cert-muted)" }}
              >
                {d.serialLabel}:{" "}
                <span className="font-mono tracking-wider">{d.serial}</span>
              </span>
            </span>
          </div>
          <div
            className="grid size-[112px] place-items-center rounded-full shadow-md"
            style={{
              background:
                "radial-gradient(circle at 35% 30%, var(--cert-gold-light), var(--cert-gold))",
              boxShadow: "0 0 0 6px var(--cert-gold-soft)",
            }}
          >
            <span className="grid size-[86px] place-items-center rounded-full border-2 border-dashed border-white/70 text-white">
              <svg
                viewBox="0 0 24 24"
                className="size-11"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </span>
          </div>
          <div className="flex flex-col items-end gap-1 pb-1 text-right">
            <span className="text-[16px] font-semibold">{d.instructor}</span>
            <span
              className="w-44 border-t pt-1 text-[12px]"
              style={{
                borderColor: "var(--cert-gold-soft)",
                color: "var(--cert-muted)",
              }}
            >
              {d.instructorLabel}
            </span>
            <span
              className="text-[11px]"
              style={{ color: "var(--cert-muted)" }}
            >
              {d.verifyUrl.replace(/^https?:\/\//, "")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
