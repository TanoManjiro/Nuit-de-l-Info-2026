import { cn } from "@/lib/utils";

/** Logo Écume : deux vagues. `onDark` l'adapte aux fonds océan. */
export function BrandMark({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-12 shrink-0", className)}>
      <rect
        width="64"
        height="64"
        rx="16"
        fill={onDark ? "var(--primary-foreground)" : "var(--primary)"}
      />
      <path
        d="M10 30c5.5-9 11-9 16.500 0s11 9 16.500 0 8-7 11-5"
        fill="none"
        stroke={onDark ? "var(--primary)" : "var(--primary-foreground)"}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M10 45c5.500-6 11-6 16.500 0s11 6 16.500 0 8-5 11-3.500"
        fill="none"
        stroke="var(--buoy)"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}
