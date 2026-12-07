/** Série hebdomadaire et badges : toutes les règles d'attribution, en fonctions pures. */
import { parisParts } from "@/lib/paris-time";
import { hasPollution } from "@/lib/report";
import { totalMinutes } from "@/lib/stats";

type DateInput = string | number | Date;

export const BADGE_CODES = [
  "first_session",
  "ten_sessions",
  "fifty_hours",
  "winter_rider",
  "sentinel",
  "health_reporter",
  "loyal",
  "full_report",
  "cyber_escape",
] as const;

export type BadgeCode = (typeof BADGE_CODES)[number];

export function isBadgeCode(value: unknown): value is BadgeCode {
  return typeof value === "string" && (BADGE_CODES as readonly string[]).includes(value);
}

/** Une session terminée, avec ce qui a été rempli ensuite. */
export interface BadgeSession {
  startedAt: DateInput;
  durationMinutes: number | null;
  /** null : questionnaire non rempli. */
  report: { products: ReadonlyArray<string>; pollution: ReadonlyArray<string> } | null;
  /** null : symptômes non renseignés. */
  symptoms: ReadonlyArray<string> | null;
}

export interface BadgeData {
  sessions: ReadonlyArray<BadgeSession>;
  now: DateInput;
}

export interface BadgeProgress {
  current: number;
  target: number;
}

interface BadgeDefinition {
  name: string;
  /** Condition à remplir, affichée sous un badge non obtenu. */
  condition: string;
  target: number;
  /** Unité de la progression : « 6/10 sessions ». */
  unit: string;
}

export const BADGES: Record<BadgeCode, BadgeDefinition> = {
  first_session: { name: "Première vague", condition: "Termine ta 1re session", target: 1, unit: "session" },
  ten_sessions: { name: "Habitué", condition: "Termine 10 sessions", target: 10, unit: "sessions" },
  fifty_hours: { name: "50 heures", condition: "Passe 50 h dans l'eau", target: 50, unit: "h" },
  winter_rider: {
    name: "Rider d'hiver",
    condition: "Surfe une fois entre décembre et février",
    target: 1,
    unit: "session d'hiver",
  },
  sentinel: {
    name: "Sentinelle",
    condition: "Signale une pollution dans 5 questionnaires",
    target: 5,
    unit: "signalements",
  },
  health_reporter: {
    name: "Veilleur santé",
    condition: "Renseigne tes symptômes sur 5 sessions",
    target: 5,
    unit: "sessions",
  },
  loyal: { name: "Fidèle", condition: "Tiens une série de 4 semaines", target: 4, unit: "semaines" },
  full_report: {
    name: "Rapport complet",
    condition: "Remplis 10 questionnaires complets",
    target: 10,
    unit: "questionnaires",
  },
  cyber_escape: {
    name: "Cyber-surfeur",
    condition: "Termine la mission CyberDéfis",
    target: 1,
    unit: "mission",
  },
};

/** Badges gagnés par une action (et non calculés à partir des sessions). */
export const EVENT_BADGE_CODES = ["cyber_escape"] as const satisfies ReadonlyArray<BadgeCode>;

export const LOYAL_WEEKS = BADGES.loyal.target;

const DAY_MS = 86_400_000;

/** Numéro de la semaine (lundi → dimanche, heure de Paris) ; date invalide → null. */
function weekIndex(value: DateInput): number | null {
  const parts = parisParts(value);
  if (!parts) return null;
  const day = Date.UTC(parts.year, parts.month - 1, parts.day) / DAY_MS;
  // Le 1er janvier 1970 était un jeudi : +3 fait commencer chaque semaine un lundi.
  return Math.floor((day + 3) / 7);
}

function sessionWeeks(sessions: ReadonlyArray<Pick<BadgeSession, "startedAt">>): Set<number> {
  const weeks = new Set<number>();
  for (const session of sessions) {
    const week = weekIndex(session.startedAt);
    if (week !== null) weeks.add(week);
  }
  return weeks;
}

export interface StreakStatus {
  /** Semaines consécutives avec au moins une session. */
  weeks: number;
  /** Vrai si la semaine en cours a déjà sa session. */
  currentWeekDone: boolean;
}

/**
 * Série en cours. La semaine en cours sans session ne casse pas la série tant qu'elle n'est
 * pas terminée : on compte alors à partir de la semaine précédente.
 */
export function streakStatus(
  sessions: ReadonlyArray<Pick<BadgeSession, "startedAt">>,
  now: DateInput,
): StreakStatus {
  const current = weekIndex(now);
  if (current === null) return { weeks: 0, currentWeekDone: false };
  const weeks = sessionWeeks(sessions);
  const currentWeekDone = weeks.has(current);
  let count = 0;
  for (let week = currentWeekDone ? current : current - 1; weeks.has(week); week -= 1) count += 1;
  return { weeks: count, currentWeekDone };
}

/** Nombre de semaines consécutives (lundi-dimanche) avec au moins une session. */
export function weeklyStreak(
  sessions: ReadonlyArray<Pick<BadgeSession, "startedAt">>,
  now: DateInput,
): number {
  return streakStatus(sessions, now).weeks;
}

/** Plus longue série jamais tenue, jusqu'à la semaine de `now` : un badge acquis le reste. */
export function longestStreak(
  sessions: ReadonlyArray<Pick<BadgeSession, "startedAt">>,
  now: DateInput,
): number {
  const current = weekIndex(now);
  if (current === null) return 0;
  const weeks = [...sessionWeeks(sessions)].filter((week) => week <= current).sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  let previous: number | null = null;
  for (const week of weeks) {
    run = previous !== null && week === previous + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = week;
  }
  return best;
}

/** « 4 semaines d'affilée », « 1 semaine d'affilée ». */
export function streakLabel(weeks: number): string {
  return `${weeks} semaine${weeks > 1 ? "s" : ""} d'affilée`;
}

/** Session commencée en décembre, janvier ou février (heure de Paris). */
export function isWinterSession(startedAt: DateInput): boolean {
  const parts = parisParts(startedAt);
  return parts !== null && (parts.month === 12 || parts.month <= 2);
}

/** Questionnaire complet : au moins une réponse aux produits et à la pollution (« aucun » compte). */
export function isFullReport(report: BadgeSession["report"]): boolean {
  return report !== null && report.products.length > 0 && report.pollution.length > 0;
}

/** Valeur brute de chaque compteur, sans plafond. */
function rawCount(code: BadgeCode, { sessions, now }: BadgeData): number {
  switch (code) {
    case "first_session":
    case "ten_sessions":
      return sessions.length;
    case "fifty_hours":
      return Math.floor(totalMinutes(sessions) / 60);
    case "winter_rider":
      return sessions.filter((s) => isWinterSession(s.startedAt)).length;
    case "sentinel":
      return sessions.filter((s) => hasPollution(s.report?.pollution)).length;
    case "health_reporter":
      return sessions.filter((s) => s.symptoms !== null && s.symptoms.length > 0).length;
    case "loyal":
      return longestStreak(sessions, now);
    case "full_report":
      return sessions.filter((s) => isFullReport(s.report)).length;
    case "cyber_escape":
      // Attribué à la fin de la mission CyberDéfis (awardCyberBadge), jamais par les sessions.
      return 0;
  }
}

/** Progression d'un badge, plafonnée à sa cible : { current: 6, target: 10 }. */
export function badgeProgress(code: BadgeCode, data: BadgeData): BadgeProgress {
  const target = BADGES[code].target;
  return { current: Math.min(rawCount(code, data), target), target };
}

/** « 6/10 sessions » */
export function progressLabel(code: BadgeCode, data: BadgeData): string {
  const { current, target } = badgeProgress(code, data);
  return `${current}/${target} ${BADGES[code].unit}`;
}

/** Codes des badges dont la condition est remplie, dans l'ordre de BADGE_CODES. */
export function evaluateBadges(data: BadgeData): BadgeCode[] {
  return BADGE_CODES.filter((code) => {
    const { current, target } = badgeProgress(code, data);
    return current >= target;
  });
}

/** Badges mérités qui ne sont pas encore enregistrés. */
export function newBadges(
  earned: ReadonlyArray<BadgeCode>,
  alreadySaved: ReadonlyArray<string>,
): BadgeCode[] {
  return earned.filter((code) => !alreadySaved.includes(code));
}
