/** Paliers de fréquentation utilisés par tous les champs *_level. */
export const LEVELS = ["0", "1-5", "6-20", "20+"] as const;

export type Level = (typeof LEVELS)[number];

export function isLevel(value: unknown): value is Level {
  return typeof value === "string" && (LEVELS as readonly string[]).includes(value);
}
