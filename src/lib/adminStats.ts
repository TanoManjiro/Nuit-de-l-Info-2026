/** Indicateurs de l'espace Surfrider : fonctions pures sur les sessions terminées de tous les surfeurs. */
import { hasPollution, hasSymptoms, type Choice, type CrowdField } from "@/lib/report";
import { parisDateKey, parisMonthKey, parisParts } from "@/lib/paris-time";

type DateInput = string | number | Date;

export interface AdminReport extends Record<CrowdField, string> {
  products: string[];
  pollution: string[];
}

export interface AdminSession {
  id: string;
  userId: string;
  displayName: string;
  practiceType: string;
  spotId: string | null;
  spotName: string;
  city: string;
  startedAt: string;
  endedAt: string | null;
  durationMinutes: number | null;
  /** null : questionnaire non rempli. */
  report: AdminReport | null;
  /** null : symptômes non déclarés. */
  symptoms: string[] | null;
}

export interface AdminFilters {
  /** « 2026-01-31 », bornes incluses, en heure de Paris. */
  from?: string;
  to?: string;
  spotId?: string;
  practice?: string;
}

type Rated = Pick<AdminSession, "report" | "symptoms">;

export function filterSessions<T extends Pick<AdminSession, "startedAt" | "spotId" | "practiceType">>(
  sessions: ReadonlyArray<T>,
  filters: AdminFilters,
): T[] {
  return sessions.filter((session) => {
    const day = parisDateKey(session.startedAt);
    if (filters.from && day < filters.from) return false;
    if (filters.to && day > filters.to) return false;
    if (filters.spotId && session.spotId !== filters.spotId) return false;
    if (filters.practice && session.practiceType !== filters.practice) return false;
    return true;
  });
}

/** Part des sessions (0 à 1) où une pollution a été signalée. Aucune session → 0. */
export function pollutionRate(sessions: ReadonlyArray<Pick<Rated, "report">>): number {
  if (sessions.length === 0) return 0;
  return sessions.filter((s) => hasPollution(s.report?.pollution)).length / sessions.length;
}

/** Part des sessions (0 à 1) suivies d'au moins un symptôme. Aucune session → 0. */
export function symptomRate(sessions: ReadonlyArray<Pick<Rated, "symptoms">>): number {
  if (sessions.length === 0) return 0;
  return sessions.filter((s) => hasSymptoms(s.symptoms)).length / sessions.length;
}

/** 0,333 → « 33 % ». */
export function formatPercent(rate: number): string {
  if (!Number.isFinite(rate)) return "0 %";
  return `${Math.round(Math.min(Math.max(rate, 0), 1) * 100)} %`;
}

export function activeSurfers(sessions: ReadonlyArray<Pick<AdminSession, "userId">>): number {
  return new Set(sessions.map((s) => s.userId)).size;
}

/** Hors saison estivale : d'octobre à mai inclus (heure de Paris). Date invalide → false. */
export function isOffSeason(date: DateInput): boolean {
  const parts = parisParts(date);
  if (!parts) return false;
  return parts.month >= 10 || parts.month <= 5;
}

export interface AdminMonth {
  /** « 2026-03 » */
  key: string;
  /** « mars 26 » */
  label: string;
  count: number;
  offSeason: boolean;
}

const MONTH_SHORT = [
  "janv.", "févr.", "mars", "avr.", "mai", "juin",
  "juil.", "août", "sept.", "oct.", "nov.", "déc.",
] as const;

/** Sessions par mois, du premier au dernier mois présent, sans trou. */
export function monthlySessions(
  sessions: ReadonlyArray<Pick<AdminSession, "startedAt">>,
): AdminMonth[] {
  const counts = new Map<string, number>();
  for (const session of sessions) {
    const key = parisMonthKey(session.startedAt);
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const keys = [...counts.keys()].sort();
  const first = keys[0];
  const last = keys[keys.length - 1];
  if (!first || !last) return [];

  const months: AdminMonth[] = [];
  let year = Number(first.slice(0, 4));
  let month = Number(first.slice(5, 7));
  for (;;) {
    const key = `${year}-${String(month).padStart(2, "0")}`;
    months.push({
      key,
      label: `${MONTH_SHORT[month - 1] ?? ""} ${String(year).slice(2)}`,
      count: counts.get(key) ?? 0,
      offSeason: month >= 10 || month <= 5,
    });
    if (key === last) break;
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

export interface CodeCount {
  code: string;
  label: string;
  count: number;
}

/**
 * Nombre de sessions par code (symptôme, pollution…), du plus au moins fréquent.
 * `exclude` écarte le code « aucun » ; les codes jamais cochés n'apparaissent pas.
 */
export function countByCode(
  lists: ReadonlyArray<ReadonlyArray<string> | null | undefined>,
  choices: ReadonlyArray<Choice>,
  exclude: string,
): CodeCount[] {
  const counts = new Map<string, number>();
  for (const list of lists) {
    for (const code of new Set(list ?? [])) {
      if (code !== exclude) counts.set(code, (counts.get(code) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([code, count]) => ({
      code,
      label: choices.find((choice) => choice.value === code)?.label ?? code,
      count,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "fr"));
}

export type PollutionLevel = "none" | "low" | "mid" | "high";

/** Couleur de la carte : aucune session, moins de 15 %, de 15 à 40 %, plus de 40 %. */
export function pollutionLevel(sessionCount: number, rate: number): PollutionLevel {
  if (sessionCount <= 0) return "none";
  if (rate < 0.15) return "low";
  if (rate <= 0.4) return "mid";
  return "high";
}

/** Rayon du cercle en pixels : grandit avec le nombre de sessions, borné pour rester lisible. */
export function circleRadius(sessionCount: number): number {
  if (!Number.isFinite(sessionCount) || sessionCount <= 0) return 6;
  return Math.min(10 + 5 * Math.sqrt(sessionCount), 44);
}

export interface SpotStat {
  spotId: string;
  name: string;
  latitude: number;
  longitude: number;
  count: number;
  pollutionRate: number;
  level: PollutionLevel;
}

export function spotStats(
  sessions: ReadonlyArray<Pick<AdminSession, "spotId" | "report">>,
  spots: ReadonlyArray<{ id: string; name: string; latitude: number; longitude: number }>,
): SpotStat[] {
  return spots.map((spot) => {
    const here = sessions.filter((session) => session.spotId === spot.id);
    const rate = pollutionRate(here);
    return {
      spotId: spot.id,
      name: spot.name,
      latitude: spot.latitude,
      longitude: spot.longitude,
      count: here.length,
      pollutionRate: rate,
      level: pollutionLevel(here.length, rate),
    };
  });
}
