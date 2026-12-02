/** LeadFlow mark: a line with three stations, the last one lit amber. */
export function Mark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden focusable="false">
      <rect width="32" height="32" rx="7" fill="#0d5c6b" />
      <path d="M7 22 H14 L18 10 H25" fill="none" stroke="#e1eef0" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="7" cy="22" r="3" fill="#0d5c6b" stroke="#e1eef0" strokeWidth="2" />
      <circle cx="16" cy="16" r="2.4" fill="#e1eef0" />
      <circle cx="25" cy="10" r="3.4" fill="#f2b134" />
    </svg>
  );
}
