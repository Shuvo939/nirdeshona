import { BrandMark } from "@/components/layout/brand";

/**
 * Certificate data. Certificates are always in English (any page language), so the sheet carries
 * its own wording; only the person's name and the course title come in as written.
 */
export type CertificateData = {
  name: string;
  course: string;
  duration: string; // "3 hours 20 minutes"
  lessons: number;
  date: string; // "2 December 2026"
  instructor: string;
  serial: string;
  verifyUrl: string;
  qrSvg: string;
  /** Other kinds of certificate (competitions) change the wording; courses use the defaults. */
  kicker?: string; // "of Completion"
  forText?: string; // "for successfully completing the online course"
  facts?: string[]; // replaces duration · lessons
  signRole?: string; // "Course Instructor"
};

const latin = (s: string) => /^[\p{Script=Latin}\p{N}\s.,'’&()\-]+$/u.test(s);

/** Guilloche rosette, like the fine engraving on banknotes and diplomas. */
function Rosette({ className, petals = 36, rx = 250, ry = 92 }: { className?: string; petals?: number; rx?: number; ry?: number }) {
  return (
    <svg viewBox="-300 -300 600 600" className={className} aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="0.7">
        {Array.from({ length: petals }, (_, i) => (
          <ellipse key={i} rx={rx} ry={ry} transform={`rotate(${(180 / petals) * i})`} />
        ))}
        <circle r={rx + 18} strokeWidth="1.2" />
        <circle r={rx + 26} strokeWidth="0.6" />
      </g>
    </svg>
  );
}

/** A gold corner flourish; rotated for each corner. */
function Corner({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <g fill="none" stroke="var(--cert-gold)" strokeLinecap="round">
        <path d="M6 114V22Q6 6 22 6h92" strokeWidth="2.4" />
        <path d="M16 114V30q0-14 14-14h84" strokeWidth="1" opacity="0.7" />
        <path d="M30 30c16 2 24 10 26 26M30 30c2 16 10 24 26 26" strokeWidth="1.4" />
        <circle cx="30" cy="30" r="4.5" fill="var(--cert-gold)" stroke="none" />
        <path d="M56 22c10-8 22-8 34 0M22 56c-8 10-8 22 0 34" strokeWidth="1.2" opacity="0.8" />
      </g>
    </svg>
  );
}

/** Gold seal with ribbon tails. */
function Seal() {
  return (
    <svg viewBox="0 0 160 190" className="h-[150px] w-[126px]" aria-hidden>
      <defs>
        <radialGradient id="cert-seal" cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#f6dc9a" />
          <stop offset="0.55" stopColor="#d6a347" />
          <stop offset="1" stopColor="#a8741f" />
        </radialGradient>
      </defs>
      <path d="M52 112l-22 74 24-14 16 22 18-70z" fill="#0a3f3c" />
      <path d="M108 112l22 74-24-14-16 22-18-70z" fill="#0f5e59" />
      <g transform="translate(80 80)">
        <path
          d={Array.from({ length: 48 }, (_, i) => {
            const a = (Math.PI * 2 * i) / 48;
            const r = i % 2 ? 66 : 72;
            return `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
          }).join("") + "Z"}
          fill="url(#cert-seal)"
        />
        <circle r="54" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.5" strokeDasharray="3 3" />
        <circle r="47" fill="none" stroke="#8a5d17" strokeOpacity="0.35" strokeWidth="1" />
        <path d="M-18 0l12 12 26-26" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <text y="-30" textAnchor="middle" fontSize="8.5" letterSpacing="2.5" fill="#fff" fontFamily="'Cert Serif', Georgia, serif" fontWeight="700">
          VERIFIED
        </text>
        <text y="36" textAnchor="middle" fontSize="8" letterSpacing="2.5" fill="#fff" fontFamily="'Cert Serif', Georgia, serif" fontWeight="700">
          NIRDESHONA
        </text>
      </g>
    </svg>
  );
}

/**
 * The certificate as a fixed 1123×794 sheet (A4 landscape). Never reflows: the viewer scales it
 * to the screen, and the same node is turned into the PNG/PDF download.
 */
export function CertificateSheet({ d, id }: { d: CertificateData; id?: string }) {
  const script = latin(d.name);
  const serif = "'Cert Serif', Georgia, 'Times New Roman', serif";
  return (
    <div id={id} lang="en" className="cert-sheet relative overflow-hidden" style={{ width: 1123, height: 794 }}>
      {/* frame: deep band, gold rules, corner flourishes */}
      <div className="absolute inset-0 border-[14px]" style={{ borderColor: "var(--cert-deep)" }} />
      <div className="absolute inset-[14px] border-[3px]" style={{ borderColor: "var(--cert-gold)" }} />
      <div className="absolute inset-[24px] border" style={{ borderColor: "color-mix(in srgb, var(--cert-gold) 55%, transparent)" }} />
      <Corner className="absolute left-[30px] top-[30px] size-[104px]" />
      <Corner className="absolute right-[30px] top-[30px] size-[104px] rotate-90" />
      <Corner className="absolute bottom-[30px] right-[30px] size-[104px] rotate-180" />
      <Corner className="absolute bottom-[30px] left-[30px] size-[104px] -rotate-90" />

      {/* engraving */}
      <Rosette className="absolute left-1/2 top-[54%] size-[640px] -translate-x-1/2 -translate-y-1/2 text-[color:var(--cert-gold)] opacity-[0.11]" />
      <Rosette className="absolute -bottom-[150px] -right-[150px] size-[420px] text-[color:var(--cert-teal)] opacity-[0.07]" petals={28} rx={230} ry={120} />
      <Rosette className="absolute -left-[150px] -top-[150px] size-[420px] text-[color:var(--cert-teal)] opacity-[0.07]" petals={28} rx={230} ry={120} />

      <div className="absolute inset-x-[96px] bottom-[52px] top-[54px] flex flex-col items-center text-center">
        <div className="flex items-center gap-2.5">
          <BrandMark className="size-10" />
          <span className="text-[15px] font-bold uppercase tracking-[0.42em]" style={{ fontFamily: serif, color: "var(--cert-deep)" }}>
            Nirdeshona
          </span>
        </div>

        <h1 className="mt-6 text-[66px] font-bold leading-none tracking-[0.06em]" style={{ fontFamily: serif, color: "var(--cert-deep)" }}>
          CERTIFICATE
        </h1>
        <p className="mt-3 flex items-center gap-4 text-[15px] font-bold uppercase tracking-[0.5em]" style={{ fontFamily: serif, color: "var(--cert-gold)" }}>
          <span className="h-px w-20" style={{ background: "linear-gradient(90deg, transparent, var(--cert-gold))" }} />
          {d.kicker ?? "of Completion"}
          <span className="h-px w-20" style={{ background: "linear-gradient(90deg, var(--cert-gold), transparent)" }} />
        </p>

        <p className="mt-10 text-[19px] italic" style={{ fontFamily: serif, color: "var(--cert-muted)" }}>
          This certificate is proudly presented to
        </p>
        <p
          className="mt-1 max-w-[860px] truncate px-8 leading-[1.15]"
          style={script ? { fontFamily: "'Cert Script', cursive", fontSize: 76, color: "var(--cert-teal)" } : { fontFamily: serif, fontSize: 52, fontWeight: 700, color: "var(--cert-teal)" }}
        >
          {d.name}
        </p>
        <span className="mt-1 block h-[2px] w-[560px]" style={{ background: "linear-gradient(90deg, transparent, var(--cert-gold) 20%, var(--cert-gold) 80%, transparent)" }} />

        <p className="mt-7 text-[19px] italic" style={{ fontFamily: serif, color: "var(--cert-muted)" }}>
          {d.forText ?? "for successfully completing the online course"}
        </p>
        <p className="mt-1.5 line-clamp-2 max-w-[820px] text-[31px] font-bold leading-snug" style={{ fontFamily: latin(d.course) ? serif : undefined, color: "var(--cert-ink)" }}>
          {d.course}
        </p>
        <p className="mt-4 flex items-center gap-3 text-[13px] font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--cert-muted)" }}>
          {(d.facts ?? [d.duration, ...(d.lessons > 0 ? [`${d.lessons} lessons`] : [])]).map((f, i) => (
            <span key={f} className="contents">
              {i > 0 && <span className="size-1 rounded-full" style={{ background: "var(--cert-gold)" }} />}
              <span>{f}</span>
            </span>
          ))}
          <span className="size-1 rounded-full" style={{ background: "var(--cert-gold)" }} />
          <span>Issued {d.date}</span>
        </p>

        <div className="mt-auto grid w-full grid-cols-[1fr_auto_1fr] items-end gap-8">
          <div className="flex items-end gap-3.5 text-left">
            <span className="block size-[84px] shrink-0 rounded-md bg-white p-1.5 shadow-sm ring-1 ring-black/5" dangerouslySetInnerHTML={{ __html: d.qrSvg }} />
            <span className="flex flex-col gap-0.5 pb-0.5">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: "var(--cert-gold)" }}>
                Verify
              </span>
              <span className="text-[12px] leading-snug" style={{ color: "var(--cert-muted)" }}>
                {d.verifyUrl.replace(/^https?:\/\//, "")}
              </span>
              <span className="mt-1 text-[11px]" style={{ color: "var(--cert-muted)" }}>
                Credential ID
              </span>
              <span className="font-mono text-[13px] font-semibold tracking-wider" style={{ color: "var(--cert-ink)" }}>
                {d.serial}
              </span>
            </span>
          </div>
          <Seal />
          <div className="flex flex-col items-end pb-0.5 text-right">
            <span className="max-w-[300px] truncate pb-1 leading-tight" style={latin(d.instructor) ? { fontFamily: "'Cert Script', cursive", fontSize: 32, color: "var(--cert-deep)" } : { fontSize: 22, fontWeight: 600 }}>
              {d.instructor}
            </span>
            <span className="mt-2 w-56 border-t pt-1.5 text-[15px] font-bold" style={{ fontFamily: serif, borderColor: "var(--cert-gold)", color: "var(--cert-ink)" }}>
              {d.instructor}
            </span>
            <span className="text-[12px] uppercase tracking-[0.18em]" style={{ color: "var(--cert-muted)" }}>
              {d.signRole ?? "Course Instructor"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
