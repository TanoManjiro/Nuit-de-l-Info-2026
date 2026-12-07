import { describe, expect, it } from "vitest";

import {
  activeSurfers,
  circleRadius,
  countByCode,
  filterSessions,
  formatPercent,
  isOffSeason,
  monthlySessions,
  pollutionLevel,
  pollutionRate,
  spotStats,
  symptomRate,
  type AdminReport,
} from "@/lib/adminStats";
import { POLLUTIONS, SYMPTOMS } from "@/lib/report";

const report = (pollution: string[]): AdminReport => ({
  products: [],
  pollution,
  swimmers_level: "0",
  water_users_level: "0",
  boats_fishing_level: "0",
  boats_leisure_level: "0",
  boats_sail_level: "0",
});

describe("pollutionRate", () => {
  it("vaut 0 sans session", () => {
    expect(pollutionRate([])).toBe(0);
  });

  it("compte les sessions avec au moins une pollution, sur toutes les sessions", () => {
    const sessions = [
      { report: report(["mousse", "odeur"]) },
      { report: report(["aucune"]) },
      { report: report([]) },
      { report: null },
    ];
    expect(pollutionRate(sessions)).toBe(0.25);
  });

  it("vaut 1 si toutes les sessions signalent une pollution", () => {
    expect(pollutionRate([{ report: report(["mousse"]) }])).toBe(1);
  });
});

describe("symptomRate", () => {
  it("vaut 0 sans session", () => {
    expect(symptomRate([])).toBe(0);
  });

  it("ne compte ni « rien à signaler » ni l'absence de déclaration", () => {
    const sessions = [
      { symptoms: ["otite"] },
      { symptoms: ["gastro", "irritation_peau"] },
      { symptoms: ["aucun"] },
      { symptoms: null },
    ];
    expect(symptomRate(sessions)).toBe(0.5);
  });
});

describe("isOffSeason", () => {
  it("est vrai d'octobre à mai", () => {
    for (const month of ["01", "02", "03", "04", "05", "10", "11", "12"]) {
      expect(isOffSeason(`2026-${month}-15T12:00:00Z`)).toBe(true);
    }
  });

  it("est faux de juin à septembre", () => {
    for (const month of ["06", "07", "08", "09"]) {
      expect(isOffSeason(`2026-${month}-15T12:00:00Z`)).toBe(false);
    }
  });

  it("suit l'heure de Paris aux bornes", () => {
    // 31 mai 23:30 à Paris → encore hors saison ; 1er juin 00:30 à Paris → saison.
    expect(isOffSeason("2026-05-31T21:30:00Z")).toBe(true);
    expect(isOffSeason("2026-05-31T22:30:00Z")).toBe(false);
    // 30 septembre 23:30 à Paris → saison ; 1er octobre 00:30 à Paris → hors saison.
    expect(isOffSeason("2026-09-30T21:30:00Z")).toBe(false);
    expect(isOffSeason("2026-09-30T22:30:00Z")).toBe(true);
  });

  it("accepte un objet Date et refuse une date invalide", () => {
    expect(isOffSeason(new Date("2026-12-03T12:00:00Z"))).toBe(true);
    expect(isOffSeason("pas une date")).toBe(false);
  });
});

describe("formatPercent", () => {
  it("arrondit au pourcent", () => {
    expect(formatPercent(1 / 3)).toBe("33 %");
    expect(formatPercent(0)).toBe("0 %");
    expect(formatPercent(1)).toBe("100 %");
  });
});

describe("filterSessions", () => {
  const sessions = [
    { startedAt: "2026-12-02T09:00:00Z", spotId: "a", practiceType: "surf" },
    { startedAt: "2026-11-10T09:00:00Z", spotId: "b", practiceType: "kitesurf" },
    { startedAt: "2026-07-01T09:00:00Z", spotId: "a", practiceType: "surf" },
  ];

  it("renvoie tout sans filtre", () => {
    expect(filterSessions(sessions, {})).toHaveLength(3);
  });

  it("filtre par période, bornes incluses", () => {
    expect(filterSessions(sessions, { from: "2026-11-10", to: "2026-12-02" })).toHaveLength(2);
    expect(filterSessions(sessions, { from: "2026-11-11" })).toHaveLength(1);
    expect(filterSessions(sessions, { to: "2026-07-01" })).toHaveLength(1);
  });

  it("filtre par spot et par pratique", () => {
    expect(filterSessions(sessions, { spotId: "a" })).toHaveLength(2);
    expect(filterSessions(sessions, { practice: "kitesurf" })).toHaveLength(1);
    expect(filterSessions(sessions, { spotId: "a", practice: "kitesurf" })).toHaveLength(0);
  });
});

describe("activeSurfers", () => {
  it("compte chaque surfeur une fois", () => {
    expect(activeSurfers([{ userId: "u1" }, { userId: "u2" }, { userId: "u1" }])).toBe(2);
    expect(activeSurfers([])).toBe(0);
  });
});

describe("monthlySessions", () => {
  it("renvoie une liste vide sans session", () => {
    expect(monthlySessions([])).toEqual([]);
  });

  it("remplit les mois sans session et marque le hors saison", () => {
    const months = monthlySessions([
      { startedAt: "2026-12-02T09:00:00Z" },
      { startedAt: "2026-09-01T09:00:00Z" },
      { startedAt: "2026-09-20T09:00:00Z" },
      { startedAt: "2027-01-05T09:00:00Z" },
    ]);
    expect(months.map((m) => [m.key, m.count, m.offSeason])).toEqual([
      ["2026-09", 2, false],
      ["2026-10", 0, true],
      ["2026-11", 0, true],
      ["2026-12", 1, true],
      ["2027-01", 1, true],
    ]);
    expect(months[0]?.label).toBe("sept. 26");
  });
});

describe("countByCode", () => {
  it("compte par code, du plus fréquent au moins fréquent, sans « aucun »", () => {
    const counts = countByCode([["otite", "gastro"], ["otite"], ["aucun"], null], SYMPTOMS, "aucun");
    expect(counts).toEqual([
      { code: "otite", label: "Otite", count: 2 },
      { code: "gastro", label: "Gastro", count: 1 },
    ]);
  });

  it("traduit les pollutions", () => {
    expect(countByCode([["eau_trouble"]], POLLUTIONS, "aucune")[0]?.label).toBe("Eau trouble / colorée");
  });
});

describe("carte des spots", () => {
  it("classe le taux de pollution en trois couleurs", () => {
    expect(pollutionLevel(0, 0)).toBe("none");
    expect(pollutionLevel(4, 0)).toBe("low");
    expect(pollutionLevel(4, 0.25)).toBe("mid");
    expect(pollutionLevel(4, 0.5)).toBe("high");
  });

  it("agrandit le cercle avec le nombre de sessions, sans dépasser la limite", () => {
    expect(circleRadius(0)).toBeLessThan(circleRadius(1));
    expect(circleRadius(1)).toBeLessThan(circleRadius(9));
    expect(circleRadius(100_000)).toBe(44);
  });

  it("calcule sessions et taux de pollution par spot, y compris les spots sans session", () => {
    const spots = [
      { id: "a", name: "A", latitude: 43, longitude: -1 },
      { id: "b", name: "B", latitude: 45, longitude: -1 },
    ];
    const stats = spotStats(
      [
        { spotId: "a", report: report(["mousse"]) },
        { spotId: "a", report: null },
        { spotId: null, report: report(["mousse"]) },
      ],
      spots,
    );
    expect(stats.map((s) => [s.spotId, s.count, s.pollutionRate, s.level])).toEqual([
      ["a", 2, 0.5, "high"],
      ["b", 0, 0, "none"],
    ]);
  });
});
