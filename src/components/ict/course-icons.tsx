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
      <rect x="3" y="7" width="16" height="13" rx="4.5" {...tint} />
      <rect x="3" y="7" width="16" height="13" rx="4.5" />
      <path d="M11 7V4.5" />
      <circle cx="11" cy="3.5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="7.8" cy="12.8" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="14.2" cy="12.8" r="1.4" fill="currentColor" stroke="none" />
      <path d="M8.8 16.4c1.3.9 3.1.9 4.4 0" />
      <path d="M20.6 2.2l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" fill="currentColor" strokeWidth="1" />
    </svg>
  );
}

/** Questions and answers: two speech bubbles. */
export function QaIcon(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M4 3.5h10A2.5 2.5 0 0 1 16.5 6v6a2.5 2.5 0 0 1-2.5 2.5H9l-4 3.5v-3.5H4A2.5 2.5 0 0 1 1.5 12V6A2.5 2.5 0 0 1 4 3.5z" {...tint} />
      <path d="M4 3.5h10A2.5 2.5 0 0 1 16.5 6v6a2.5 2.5 0 0 1-2.5 2.5H9l-4 3.5v-3.5H4A2.5 2.5 0 0 1 1.5 12V6A2.5 2.5 0 0 1 4 3.5z" />
      <path d="M7.3 7.6a1.8 1.8 0 1 1 2.5 1.6c-.5.2-.8.6-.8 1.1" />
      <circle cx="9" cy="12.2" r=".6" fill="currentColor" />
      <path d="M19.5 8.5A2.5 2.5 0 0 1 22.5 11v5.5a2.5 2.5 0 0 1-2 2.4V22l-3.5-3h-3.5a2.5 2.5 0 0 1-2.3-1.5" />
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
      <path d="M7 14h10l3 5a1.5 1.5 0 0 1-1.3 2.2H5.3A1.5 1.5 0 0 1 4 19z" {...tint} />
      <path d="M9 2.8h6M10 2.8v6.4L4 19a1.5 1.5 0 0 0 1.3 2.2h13.4A1.5 1.5 0 0 0 20 19l-6-9.8V2.8" />
      <path d="M7 14h10" />
      <circle cx="10" cy="17.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="14" cy="18.5" r=".7" fill="currentColor" stroke="none" />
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

/** Tests: an answer sheet (one answer ticked, one still open) and a pencil. */
export function TestIcon(p: P) {
  return (
    <svg {...base(p)}>
      <rect x="3.5" y="3" width="13.5" height="18" rx="2.5" {...tint} />
      <path d="M17 10.5V5.5A2.5 2.5 0 0 0 14.5 3H6A2.5 2.5 0 0 0 3.5 5.5v13A2.5 2.5 0 0 0 6 21h5" />
      <path d="m6.8 8.4 1.4 1.4 2.6-2.8" />
      <path d="M12.5 8.5h1.5" strokeWidth="1.6" />
      <rect x="6.8" y="12.6" width="3" height="3" rx=".8" strokeWidth="1.6" />
      <path d="M12.5 14.1h1" strokeWidth="1.6" />
      <path d="m19 12.5 2 2-6 6-2.7.7.7-2.7z" />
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
      <rect x="4" y="3" width="14" height="18" rx="2.5" {...tint} />
      <path d="M18 10.5V5.5A2.5 2.5 0 0 0 15.5 3h-9A2.5 2.5 0 0 0 4 5.5v13A2.5 2.5 0 0 0 6.5 21H11" />
      <path d="M8 8h6M8 11.5h6M8 15h3" />
      <path d="m19.5 12.5 2 2-6.2 6.2-2.8.8.8-2.8z" />
    </svg>
  );
}

export function CertificateIcon(p: P) {
  return (
    <svg {...base(p)}>
      <circle cx="12" cy="9.5" r="6.5" {...tint} />
      <circle cx="12" cy="9.5" r="6.5" />
      <path d="m8.6 15-1.6 6.5 5-2.4 5 2.4-1.6-6.5" />
      <path d="m9.4 9.6 1.8 1.8 3.4-3.4" />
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
