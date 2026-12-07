import { describe, expect, it } from "vitest";

import {
  BADGE_CODES,
  badgeProgress,
  evaluateBadges,
  isFullReport,
  isWinterSession,
  longestStreak,
  newBadges,
  progressLabel,
  streakLabel,
  streakStatus,
  weeklyStreak,
  type BadgeSession,
} from "@/lib/badges";

// Jeudi 3 décembre 2026, 19 h 30 à Paris. Semaine en cours : lundi 30 nov. → dimanche 6 déc.
const NOW = "2026-12-03T18:30:00Z";

const session = (date: string, overrides: Partial<BadgeSession> = {}): BadgeSession => ({
  startedAt: `${date}T10:00:00Z`,
  durationMinutes: 60,
  report: null,
  symptoms: null,
  ...overrides,
});

/** n sessions un même jour d'été, hors hiver et sans série. */
const summer = (n: number, overrides: Partial<BadgeSession> = {}): BadgeSession[] =>
  Array.from({ length: n }, () => session("2026-07-15", overrides));

const has = (sessions: BadgeSession[], code: (typeof BADGE_CODES)[number], now = NOW) =>
  evaluateBadges({ sessions, now }).includes(code);

describe("weeklyStreak", () => {
  it("vaut 0 sans session", () => {
    expect(weeklyStreak([], NOW)).toBe(0);
  });

  it("compte les semaines consécutives, semaine en cours comprise", () => {
    const sessions = [session("2026-12-01"), session("2026-11-25"), session("2026-11-16"), session("2026-11-15")];
    // semaines du 30 nov., du 23 nov., du 16 nov., et dimanche 15 nov. (semaine du 9 nov.)
    expect(weeklyStreak(sessions, NOW)).toBe(4);
  });

  it("ne compte qu'une fois plusieurs sessions de la même semaine", () => {
    expect(weeklyStreak([session("2026-11-30"), session("2026-12-01"), session("2026-12-02")], NOW)).toBe(1);
  });

  it("s'arrête à un trou d'une semaine", () => {
    // semaines du 30 nov. et du 23 nov., rien la semaine du 16 nov., puis celle du 9 nov.
    const sessions = [session("2026-12-01"), session("2026-11-25"), session("2026-11-11")];
    expect(weeklyStreak(sessions, NOW)).toBe(2);
  });

  it("garde la série quand la semaine en cours est encore vide", () => {
    const sessions = [session("2026-11-25"), session("2026-11-18"), session("2026-11-11")];
    expect(weeklyStreak(sessions, NOW)).toBe(3);
    expect(streakStatus(sessions, NOW)).toEqual({ weeks: 3, currentWeekDone: false });
  });

  it("retombe à 0 quand la semaine précédente s'est terminée sans session", () => {
    expect(weeklyStreak([session("2026-11-18"), session("2026-11-11")], NOW)).toBe(0);
  });

  it("fait commencer la semaine le lundi et la finir le dimanche (heure de Paris)", () => {
    // Dimanche 29 nov. 23 h 30 à Paris = semaine précédente ; lundi 30 nov. 00 h 30 = semaine en cours.
    const sunday = [{ startedAt: "2026-11-29T22:30:00Z" }];
    const monday = [{ startedAt: "2026-11-29T23:30:00Z" }];
    expect(streakStatus(sunday, NOW)).toEqual({ weeks: 1, currentWeekDone: false });
    expect(streakStatus(monday, NOW)).toEqual({ weeks: 1, currentWeekDone: true });
    // Le dimanche 6 déc. à 23 h, la semaine en cours n'est pas terminée.
    expect(weeklyStreak(sunday, "2026-12-06T22:00:00Z")).toBe(1);
    // Le lundi 7 déc., elle l'est : la série est cassée.
    expect(weeklyStreak(sunday, "2026-12-07T08:00:00Z")).toBe(0);
  });

  it("traverse le changement d'année", () => {
    const sessions = [session("2027-01-05"), session("2026-12-30"), session("2026-12-22")];
    expect(weeklyStreak(sessions, "2027-01-06T12:00:00Z")).toBe(3);
  });
});

describe("longestStreak et streakLabel", () => {
  it("garde la meilleure série passée même si la série en cours est retombée", () => {
    const sessions = [session("2026-09-01"), session("2026-09-08"), session("2026-09-15"), session("2026-12-01")];
    expect(longestStreak(sessions, NOW)).toBe(3);
    expect(weeklyStreak(sessions, NOW)).toBe(1);
  });

  it("accorde le singulier et le pluriel", () => {
    expect(streakLabel(1)).toBe("1 semaine d'affilée");
    expect(streakLabel(4)).toBe("4 semaines d'affilée");
  });
});

describe("evaluateBadges : chaque badge exactement à son seuil", () => {
  it("ne donne aucun badge sans session", () => {
    expect(evaluateBadges({ sessions: [], now: NOW })).toEqual([]);
  });

  it("first_session : dès la 1re session", () => {
    expect(evaluateBadges({ sessions: summer(1), now: NOW })).toEqual(["first_session"]);
  });

  it("ten_sessions : à 10 sessions, pas à 9", () => {
    expect(has(summer(9), "ten_sessions")).toBe(false);
    expect(has(summer(10), "ten_sessions")).toBe(true);
  });

  it("fifty_hours : à 3000 minutes, pas à 2999", () => {
    expect(has(summer(1, { durationMinutes: 2999 }), "fifty_hours")).toBe(false);
    expect(has(summer(1, { durationMinutes: 3000 }), "fifty_hours")).toBe(true);
    expect(has(summer(50, { durationMinutes: 60 }), "fifty_hours")).toBe(true);
  });

  it("winter_rider : une session de décembre à février, pas en novembre ni en mars", () => {
    expect(has([session("2026-11-30")], "winter_rider")).toBe(false);
    expect(has([session("2026-03-01")], "winter_rider")).toBe(false);
    expect(has([session("2026-12-01")], "winter_rider")).toBe(true);
    expect(has([session("2026-01-15")], "winter_rider")).toBe(true);
    expect(has([session("2026-02-28")], "winter_rider")).toBe(true);
    expect(isWinterSession("2026-07-01T10:00:00Z")).toBe(false);
  });

  it("sentinel : 5 questionnaires avec pollution signalée, pas 4 ; « aucune » ne compte pas", () => {
    const polluted = { report: { products: [], pollution: ["mousse"] } };
    const clean = { report: { products: [], pollution: ["aucune"] } };
    expect(has(summer(4, polluted), "sentinel")).toBe(false);
    expect(has([...summer(4, polluted), ...summer(6, clean)], "sentinel")).toBe(false);
    expect(has(summer(5, polluted), "sentinel")).toBe(true);
  });

  it("health_reporter : symptômes renseignés sur 5 sessions, pas 4 ; « rien à signaler » compte", () => {
    expect(has(summer(4, { symptoms: ["otite"] }), "health_reporter")).toBe(false);
    expect(has([...summer(4, { symptoms: ["aucun"] }), ...summer(3)], "health_reporter")).toBe(false);
    expect(has([...summer(3, { symptoms: ["aucun"] }), ...summer(2, { symptoms: ["gastro"] })], "health_reporter")).toBe(true);
  });

  it("loyal : série de 4 semaines, pas 3", () => {
    const three = [session("2026-12-01"), session("2026-11-25"), session("2026-11-18")];
    expect(has(three, "loyal")).toBe(false);
    expect(has([...three, session("2026-11-11")], "loyal")).toBe(true);
  });

  it("loyal : une série de 4 semaines tenue dans le passé suffit", () => {
    const past = [session("2026-09-01"), session("2026-09-08"), session("2026-09-15"), session("2026-09-22")];
    expect(has(past, "loyal")).toBe(true);
  });

  it("full_report : 10 questionnaires complets, pas 9 ; un questionnaire incomplet ne compte pas", () => {
    const full = { report: { products: ["aucun"], pollution: ["aucune"] } };
    const partial = { report: { products: ["creme_solaire"], pollution: [] } };
    expect(has(summer(9, full), "full_report")).toBe(false);
    expect(has([...summer(9, full), ...summer(5, partial)], "full_report")).toBe(false);
    expect(has(summer(10, full), "full_report")).toBe(true);
    expect(isFullReport(null)).toBe(false);
  });

  it("renvoie les codes dans l'ordre de la liste", () => {
    const sessions = [session("2026-12-01"), ...summer(9)];
    expect(evaluateBadges({ sessions, now: NOW })).toEqual(["first_session", "ten_sessions", "winter_rider"]);
  });
});

describe("badgeProgress", () => {
  it("renvoie { current, target } pour chaque badge", () => {
    const data = { sessions: [] as BadgeSession[], now: NOW };
    expect(BADGE_CODES.map((code) => badgeProgress(code, data))).toEqual([
      { current: 0, target: 1 },
      { current: 0, target: 10 },
      { current: 0, target: 50 },
      { current: 0, target: 1 },
      { current: 0, target: 5 },
      { current: 0, target: 5 },
      { current: 0, target: 4 },
      { current: 0, target: 10 },
      { current: 0, target: 1 },
    ]);
  });

  it("suit la progression : 6/10 sessions", () => {
    const data = { sessions: summer(6), now: NOW };
    expect(badgeProgress("ten_sessions", data)).toEqual({ current: 6, target: 10 });
    expect(progressLabel("ten_sessions", data)).toBe("6/10 sessions");
  });

  it("compte les heures entières et plafonne à la cible", () => {
    expect(badgeProgress("fifty_hours", { sessions: summer(1, { durationMinutes: 179 }), now: NOW })).toEqual({ current: 2, target: 50 });
    expect(badgeProgress("fifty_hours", { sessions: summer(1, { durationMinutes: 9000 }), now: NOW })).toEqual({ current: 50, target: 50 });
    expect(badgeProgress("first_session", { sessions: summer(7), now: NOW })).toEqual({ current: 1, target: 1 });
  });

  it("donne la série pour loyal", () => {
    const sessions = [session("2026-12-01"), session("2026-11-25")];
    expect(badgeProgress("loyal", { sessions, now: NOW })).toEqual({ current: 2, target: 4 });
    expect(progressLabel("loyal", { sessions, now: NOW })).toBe("2/4 semaines");
  });
});

describe("newBadges", () => {
  it("ne garde que les badges pas encore enregistrés", () => {
    expect(newBadges(["first_session", "winter_rider"], ["first_session"])).toEqual(["winter_rider"]);
    expect(newBadges(["first_session"], ["first_session"])).toEqual([]);
  });
});
