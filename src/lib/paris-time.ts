/** Dates et heures en heure de Paris : les sessions ont lieu en France, quel que soit l'appareil qui lit. */

type DateInput = string | number | Date;

export interface ParisParts {
  year: number;
  /** 1 à 12 */
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const pad = (value: number): string => String(value).padStart(2, "0");

/** Date invalide → null. */
export function parisParts(value: DateInput | null | undefined): ParisParts | null {
  if (value === null || value === undefined) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts: Record<string, number> = {};
  for (const part of FORMAT.formatToParts(date)) {
    if (part.type !== "literal") parts[part.type] = Number(part.value);
  }
  return {
    year: parts["year"] ?? 0,
    month: parts["month"] ?? 0,
    day: parts["day"] ?? 0,
    hour: parts["hour"] ?? 0,
    minute: parts["minute"] ?? 0,
  };
}

/** « 2026-12-03 » (comparable avec la valeur d'un champ date). */
export function parisDateKey(value: DateInput | null | undefined): string {
  const p = parisParts(value);
  return p ? `${p.year}-${pad(p.month)}-${pad(p.day)}` : "";
}

/** « 2026-12 » */
export function parisMonthKey(value: DateInput | null | undefined): string {
  const p = parisParts(value);
  return p ? `${p.year}-${pad(p.month)}` : "";
}

/** « 03/12/2026 » */
export function formatParisDate(value: DateInput | null | undefined): string {
  const p = parisParts(value);
  return p ? `${pad(p.day)}/${pad(p.month)}/${p.year}` : "";
}

/** « 10:05 » */
export function formatParisTime(value: DateInput | null | undefined): string {
  const p = parisParts(value);
  return p ? `${pad(p.hour)}:${pad(p.minute)}` : "";
}
