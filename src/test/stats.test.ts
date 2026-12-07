import { describe, expect, it } from "vitest";

import { formatHHMM } from "@/lib/session";
import {
  mostFrequentSpot,
  sessionsPerMonth,
  sessionsThisMonth,
  totalMinutes,
  type StatSession,
} from "@/lib/stats";

// Dates locales : les statistiques suivent l'heure du téléphone.
const NOW = new Date(2026, 11, 3, 19, 30);

const session = (
  year: number,
  month: number,
  day: number,
  spotName: string | null,
  durationMinutes: number | null = 60,
): StatSession => ({ startedAt: new Date(year, month - 1, day, 9, 0), durationMinutes, spotName });

const ONE = [session(2026, 12, 1, "La Torche", 95)];
const MANY = [
  session(2026, 12, 2, "Lacanau Océan", 45),
  session(2026, 12, 1, "Biarritz Grande Plage", 95),
  session(2026, 11, 30, "Lacanau Océan", 120),
  session(2026, 6, 14, "Biarritz Grande Plage", null),
  session(2025, 12, 20, "La Torche", 30),
  session(2025, 11, 30, "La Torche", 30),
];

describe("totalMinutes", () => {
  it("vaut 0 sans session", () => {
    expect(totalMinutes([])).toBe(0);
  });

  it("vaut la durée de l'unique session", () => {
    expect(totalMinutes(ONE)).toBe(95);
    expect(formatHHMM(totalMinutes(ONE))).toBe("01:35");
  });

  it("additionne plusieurs sessions et ignore les durées absentes", () => {
    expect(totalMinutes(MANY)).toBe(320);
    expect(formatHHMM(totalMinutes(MANY))).toBe("05:20");
  });

  it("ignore les durées négatives ou invalides", () => {
    expect(totalMinutes([{ durationMinutes: -10 }, { durationMinutes: Number.NaN }, { durationMinutes: 20 }])).toBe(20);
  });
});

describe("sessionsThisMonth", () => {
  it("vaut 0 sans session", () => {
    expect(sessionsThisMonth([], NOW)).toBe(0);
  });

  it("compte l'unique session du mois", () => {
    expect(sessionsThisMonth(ONE, NOW)).toBe(1);
  });

  it("ne compte que le mois en cours", () => {
    expect(sessionsThisMonth(MANY, NOW)).toBe(2);
  });

  it("ne confond pas avec le même mois de l'année précédente", () => {
    expect(sessionsThisMonth([session(2025, 12, 20, "La Torche")], NOW)).toBe(0);
  });

  it("inclut le premier jour du mois et exclut le dernier jour du mois précédent", () => {
    const sessions = [
      { startedAt: new Date(2026, 11, 1, 0, 0) },
      { startedAt: new Date(2026, 10, 30, 23, 59) },
    ];
    expect(sessionsThisMonth(sessions, NOW)).toBe(1);
  });
});

describe("mostFrequentSpot", () => {
  it("vaut null sans session", () => {
    expect(mostFrequentSpot([])).toBeNull();
  });

  it("renvoie le spot de l'unique session", () => {
    expect(mostFrequentSpot(ONE)).toBe("La Torche");
  });

  it("renvoie le spot le plus fréquenté", () => {
    const sessions = [
      session(2026, 12, 2, "Lacanau Océan"),
      session(2026, 11, 1, "La Torche"),
      session(2026, 10, 1, "La Torche"),
      session(2026, 9, 1, "La Torche"),
    ];
    expect(mostFrequentSpot(sessions)).toBe("La Torche");
  });

  it("à égalité, renvoie le spot de la session la plus récente", () => {
    // Lacanau, Biarritz et La Torche ont 2 sessions chacun ; la plus récente est à Lacanau.
    expect(mostFrequentSpot(MANY)).toBe("Lacanau Océan");
  });

  it("à égalité, ne dépend pas de l'ordre de la liste", () => {
    expect(mostFrequentSpot([...MANY].reverse())).toBe("Lacanau Océan");
  });

  it("ignore les sessions sans spot", () => {
    expect(mostFrequentSpot([session(2026, 12, 1, null), session(2026, 12, 2, null)])).toBeNull();
  });
});

describe("sessionsPerMonth", () => {
  it("renvoie 12 mois vides sans session", () => {
    const months = sessionsPerMonth([], NOW);
    expect(months).toHaveLength(12);
    expect(months.every((month) => month.count === 0)).toBe(true);
  });

  it("va de janvier 2026 à décembre 2026 quand on est en décembre 2026", () => {
    const months = sessionsPerMonth([], NOW);
    expect(months[0]?.key).toBe("2026-01");
    expect(months[11]?.key).toBe("2026-12");
    expect(months[11]?.label).toBe("décembre 2026");
    expect(months[11]?.short).toBe("D");
  });

  it("chevauche deux années", () => {
    const months = sessionsPerMonth([], new Date(2026, 1, 10));
    expect(months.map((month) => month.key)).toEqual([
      "2025-03", "2025-04", "2025-05", "2025-06", "2025-07", "2025-08",
      "2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02",
    ]);
  });

  it("place l'unique session dans son mois", () => {
    const months = sessionsPerMonth(ONE, NOW);
    expect(months.map((month) => month.count)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
  });

  it("compte par mois et laisse de côté ce qui a plus de 12 mois", () => {
    const months = sessionsPerMonth(MANY, NOW);
    // juin : 1, novembre : 1, décembre : 2 ; les sessions de 2025 sont hors fenêtre.
    expect(months.map((month) => month.count)).toEqual([0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 2]);
  });

  it("ne déborde pas un 31 du mois", () => {
    const months = sessionsPerMonth([], new Date(2026, 4, 31));
    expect(new Set(months.map((month) => month.key)).size).toBe(12);
    expect(months[11]?.key).toBe("2026-05");
  });
});
