import { useId } from "react";

/** The T: a bevelled lintel resting on two slender columns. */
export function Mark({ className, mono = false }: { className?: string; mono?: boolean }) {
  const id = useId();
  const fill = mono ? "currentColor" : `url(#${id})`;
  return (
    <svg viewBox="0 0 120 132" className={className} role="img" aria-label="T">
      {!mono && (
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="132" gradientUnits="userSpaceOnUse">
            <stop offset="0.08" style={{ stopColor: "var(--mark-top)" }} />
            <stop offset="0.92" style={{ stopColor: "var(--mark-bottom)" }} />
          </linearGradient>
        </defs>
      )}
      <g fill={fill}>
        <path d="M0 0H120L104 22H16Z" />
        <path d="M46 27H58.5V132H46Z" />
        <path d="M61.5 27H74V132H61.5Z" />
      </g>
    </svg>
  );
}
