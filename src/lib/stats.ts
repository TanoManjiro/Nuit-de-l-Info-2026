/** Statistiques de l'historique : fonctions pures, calculées sur les sessions terminées. */

type DateInput = string | number | Date;

export interface StatSession {
  startedAt: DateInput;
  durationMinutes: number | null;
  spotName: string | null;
}

export interface MonthCount {
  /** « 2026-03 » */
  key: string;
  /** Initiale du mois pour l'axe du graphique : « M » */
  short: string;
  /** « mars 2026 » */
  label: string;
  count: number;
}

const MONTH_NAMES = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
] as const;

const time = (value: DateInput): number => new Date(value).getTime();

const monthKey = (year: number, month: number): string =>
  `${year}-${String(month + 1).padStart(2, "0")}`;

/** Temps total dans l'eau, en minutes. Les durées absentes ou invalides comptent pour 0. */
export function totalMinutes(sessions: ReadonlyArray<Pick<StatSession, "durationMinutes">>): number {
  return sessions.reduce((sum, session) => {
    const minutes = session.durationMinutes;
    return typeof minutes === "number" && Number.isFinite(minutes) && minutes > 0
      ? sum + minutes
      : sum;
  }, 0);
}

/** Nombre de sessions commencées pendant le mois de `now` (heure du téléphone). */
export function sessionsThisMonth(
  sessions: ReadonlyArray<Pick<StatSession, "startedAt">>,
  now: DateInput,
): number {
  const today = new Date(now);
  return sessions.filter((session) => {
    const start = new Date(session.startedAt);
    return (
      start.getFullYear() === today.getFullYear() && start.getMonth() === today.getMonth()
    );
  }).length;
}

/**
 * Spot le plus fréquenté. À égalité, celui de la session la plus récente gagne.
 * Aucune session (ou aucun spot connu) → null.
 */
export function mostFrequentSpot(
  sessions: ReadonlyArray<Pick<StatSession, "startedAt" | "spotName">>,
): string | null {
  const bySpot = new Map<string, { count: number; latest: number }>();
  for (const session of sessions) {
    if (!session.spotName) continue;
    const started = time(session.startedAt);
    const latest = Number.isFinite(started) ? started : Number.NEGATIVE_INFINITY;
    const entry = bySpot.get(session.spotName);
    if (entry) {
      entry.count += 1;
      entry.latest = Math.max(entry.latest, latest);
    } else {
      bySpot.set(session.spotName, { count: 1, latest });
    }
  }

  let best: { name: string; count: number; latest: number } | null = null;
  for (const [name, entry] of bySpot) {
    if (
      !best ||
      entry.count > best.count ||
      (entry.count === best.count && entry.latest > best.latest)
    ) {
      best = { name, ...entry };
    }
  }
  return best ? best.name : null;
}

/**
 * Sessions par mois sur les 12 derniers mois, du plus ancien au mois de `now` inclus.
 * Renvoie toujours 12 mois, même vides.
 */
export function sessionsPerMonth(
  sessions: ReadonlyArray<Pick<StatSession, "startedAt">>,
  now: DateInput,
): MonthCount[] {
  const today = new Date(now);
  const months: MonthCount[] = [];
  const index = new Map<string, MonthCount>();
  for (let offset = 11; offset >= 0; offset -= 1) {
    const first = new Date(today.getFullYear(), today.getMonth() - offset, 1);
    const name = MONTH_NAMES[first.getMonth()] ?? "";
    const month: MonthCount = {
      key: monthKey(first.getFullYear(), first.getMonth()),
      short: name.charAt(0).toUpperCase(),
      label: `${name} ${first.getFullYear()}`,
      count: 0,
    };
    months.push(month);
    index.set(month.key, month);
  }

  for (const session of sessions) {
    const start = new Date(session.startedAt);
    const month = index.get(monthKey(start.getFullYear(), start.getMonth()));
    if (month) month.count += 1;
  }
  return months;
}
