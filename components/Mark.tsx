/** LeadFlow mark: a yellow square with "LF", outlined in white so it reads on the black bar. */
export function Mark({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-lg border-2 border-white bg-yellow text-[14px] font-bold text-ink ${className}`}
    >
      LF
    </span>
  );
}
