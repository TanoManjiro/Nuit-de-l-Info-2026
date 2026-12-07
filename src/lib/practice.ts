/** Types de pratique acceptés par profiles.practice_type. */
export const PRACTICE_TYPES = [
  "surf",
  "bodyboard",
  "kitesurf",
  "windsurf",
  "paddle",
  "autre",
] as const;

export type PracticeType = (typeof PRACTICE_TYPES)[number];

export const PRACTICE_LABELS: Record<PracticeType, string> = {
  surf: "Surf",
  bodyboard: "Bodyboard",
  kitesurf: "Kitesurf",
  windsurf: "Windsurf",
  paddle: "Paddle",
  autre: "Autre",
};

export function isPracticeType(value: unknown): value is PracticeType {
  return typeof value === "string" && (PRACTICE_TYPES as readonly string[]).includes(value);
}

/** Valeur sûre pour l'affichage : une valeur inconnue retombe sur "surf". */
export function toPracticeType(value: unknown): PracticeType {
  return isPracticeType(value) ? value : "surf";
}
