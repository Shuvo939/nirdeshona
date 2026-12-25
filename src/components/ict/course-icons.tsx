import type { SVGProps } from "react";

/**
 * The course's own icon set: inline SVG (no images, no extra requests), 24px grid, a 1.8 stroke and a
 * soft duotone fill in the current colour, so they read clearly on phones and follow light/dark.
 */
type P = SVGProps<SVGSVGElement>;
const base = (p: P) => ({ viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, ...p });
const tint = { fill: "currentColor", fillOpacity: 0.14, stroke: "none" };

/** AI tutor: a friendly robot head with a spark. */
export function TutorIcon(p: P) {
  return (
    <svg {...base(p)}>
      <rect x="4" y="7.5" width="14" height="11" rx="4" {...tint} />
      <rect x="4" y="7.5" width="14" height="11" rx="4" />
      <path d="M11 7.5V5" />
      <circle cx="11" cy="4" r="1" />
      <circle cx="8.5" cy="12.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="13.5" cy="12.5" r="1.1" fill="currentColor" stroke="none" />
      <path d="M9 15.6c1.2.8 2.8.8 4 0" />
      <path d="M2 11.5v3M20 11.5v3" />
      <path d="M20.5 3.2l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z" fill="currentColor" strokeWidth="1" />
    </svg>
  );
}

/** Questions and answers: two speech bubbles. */
export function QaIcon(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M3 5.5A2.5 2.5 0 0 1 5.5 3h7A2.5 2.5 0 0 1 15 5.5v4a2.5 2.5 0 0 1-2.5 2.5H8l-3.5 3v-3A2.5 2.5 0 0 1 3 9.5z" {...tint} />
      <path d="M3 5.5A2.5 2.5 0 0 1 5.5 3h7A2.5 2.5 0 0 1 15 5.5v4a2.5 2.5 0 0 1-2.5 2.5H8l-3.5 3v-3A2.5 2.5 0 0 1 3 9.5z" />
      <path d="M18 9h.5A2.5 2.5 0 0 1 21 11.5v4a2.5 2.5 0 0 1-1.5 2.3V21L16 18h-4a2.5 2.5 0 0 1-2.4-1.8" />
      <path d="M7.6 6.2a1.5 1.5 0 1 1 2 1.4c-.4.2-.6.5-.6.9" />
      <circle cx="9" cy="10" r=".5" fill="currentColor" />
    </svg>
  );
}

/** Everything else: four tiles, one of them a dot. */
export function MoreIcon(p: P) {
  return (
    <svg {...base(p)}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" {...tint} />
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <circle cx="17" cy="17" r="3.3" />
    </svg>
  );
}

export function HomeIcon(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" {...tint} />
      <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" />
      <path d="M9.5 20.5V15a2.5 2.5 0 0 1 5 0v5.5" />
    </svg>
  );
}

/** Virtual labs: a flask with bubbles. */
export function LabIcon(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M6 15.5h12l2 3.5a1.5 1.5 0 0 1-1.3 2H5.3A1.5 1.5 0 0 1 4 19z" {...tint} />
      <path d="M9.5 3h5M10 3v6L4 19a1.5 1.5 0 0 0 1.3 2h13.4A1.5 1.5 0 0 0 20 19L14 9V3" />
      <path d="M6.3 15.5h11.4" />
      <circle cx="10.5" cy="12.5" r=".6" fill="currentColor" />
      <circle cx="13" cy="18" r=".9" fill="currentColor" />
    </svg>
  );
}

/** Playground: a code window. */
export function CodeIcon(p: P) {
  return (
    <svg {...base(p)}>
      <rect x="3" y="4" width="18" height="16" rx="3" {...tint} />
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M3 8.5h18" />
      <path d="m9.5 12-2.5 2.5 2.5 2.5M14.5 12l2.5 2.5-2.5 2.5" />
    </svg>
  );
}

export function ChallengeIcon(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M7 4h10v5a5 5 0 0 1-10 0z" {...tint} />
      <path d="M7 4h10v5a5 5 0 0 1-10 0z" />
      <path d="M7 6H4.5v1.5A3 3 0 0 0 7 10.4M17 6h2.5v1.5a3 3 0 0 1-2.5 2.9" />
      <path d="M12 14v3M8.5 20.5h7l-.8-3.5H9.3z" />
    </svg>
  );
}

/** Tests: a sheet with a tick and lines. */
export function TestIcon(p: P) {
  return (
    <svg {...base(p)}>
      <rect x="4.5" y="3.5" width="15" height="17" rx="2.5" {...tint} />
      <rect x="4.5" y="3.5" width="15" height="17" rx="2.5" />
      <path d="m8 9 1.5 1.5L12.5 7.5M14.5 9.5H16M8 14.5h8M8 17.5h5" />
    </svg>
  );
}

export function ProgressIcon(p: P) {
  return (
    <svg {...base(p)}>
      <circle cx="12" cy="12" r="8.5" {...tint} />
      <path d="M12 3.5a8.5 8.5 0 1 1-8.5 8.5" />
      <path d="M12 3.5a8.5 8.5 0 0 0-8.5 8.5" strokeOpacity=".35" />
      <path d="m8.5 12.2 2.4 2.3 4.6-4.7" />
    </svg>
  );
}

export function NotesIcon(p: P) {
  return (
    <svg {...base(p)}>
      <rect x="5" y="3.5" width="13" height="17" rx="2.5" {...tint} />
      <path d="M18 11V6a2.5 2.5 0 0 0-2.5-2.5h-8A2.5 2.5 0 0 0 5 6v12a2.5 2.5 0 0 0 2.5 2.5H11" />
      <path d="M3.5 7.5H6.5M3.5 12H6.5M3.5 16.5H6.5" />
      <path d="M9 8h5.5M9 11.5h3.5" />
      <path d="m19.5 13.5 1.5 1.5-5.5 5.5-2.3.7.7-2.3z" />
    </svg>
  );
}

export function CertificateIcon(p: P) {
  return (
    <svg {...base(p)}>
      <circle cx="12" cy="9" r="5.5" {...tint} />
      <circle cx="12" cy="9" r="5.5" />
      <path d="m9.5 13.9-1.5 6.6 4-2 4 2-1.5-6.6" />
      <path d="m10 9 1.4 1.4L14 7.8" />
    </svg>
  );
}

export function ReviewIcon(p: P) {
  return (
    <svg {...base(p)}>
      <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" {...tint} />
      <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" />
    </svg>
  );
}

export function InfoIcon(p: P) {
  return (
    <svg {...base(p)}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" {...tint} />
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <path d="M12 11v5.5" />
      <circle cx="12" cy="7.8" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
