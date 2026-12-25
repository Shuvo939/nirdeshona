/** The contents icon: three dots with three rounded bars (a list). */
export function ContentsIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <circle cx="3.6" cy="5.5" r="2" />
      <circle cx="3.6" cy="12" r="2" />
      <circle cx="3.6" cy="18.5" r="2" />
      <rect x="7.6" y="3.6" width="15" height="3.8" rx="1.9" />
      <rect x="7.6" y="10.1" width="15" height="3.8" rx="1.9" />
      <rect x="7.6" y="16.6" width="15" height="3.8" rx="1.9" />
    </svg>
  );
}
