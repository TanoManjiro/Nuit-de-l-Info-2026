/** Bord en vague sous les bandeaux océan. */
export function WaveDivider() {
  return (
    <svg
      viewBox="0 0 375 28"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="absolute inset-x-0 -bottom-px block h-7 w-full text-background"
    >
      <path
        fill="currentColor"
        d="M0 14c31-14 62-14 94 0s62 14 94 0 62-14 94 0 62 14 93 0v14H0z"
      />
    </svg>
  );
}
