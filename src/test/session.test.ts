import { describe, expect, it } from "vitest";

import {
  chooseSpotId,
  durationMinutes,
  formatDistance,
  formatElapsed,
  formatHHMM,
  haversineKm,
  nearestSpot,
  toDatetimeLocal,
  validateManualSession,
} from "@/lib/session";

const SPOTS = [
  { id: "gp", name: "Biarritz Grande Plage", latitude: 43.4832, longitude: -1.5586 },
  { id: "cb", name: "Biarritz Côte des Basques", latitude: 43.4775, longitude: -1.5675 },
  { id: "an", name: "Anglet Les Cavaliers", latitude: 43.523, longitude: -1.529 },
  { id: "ho", name: "Hossegor La Gravière", latitude: 43.668, longitude: -1.444 },
  { id: "la", name: "Lacanau Océan", latitude: 45.001, longitude: -1.202 },
  { id: "to", name: "La Torche", latitude: 47.838, longitude: -4.35 },
];

describe("durationMinutes", () => {
  it("calcule la durée en minutes", () => {
    expect(durationMinutes("2026-12-03T10:00:00Z", "2026-12-03T11:35:00Z")).toBe(95);
    expect(durationMinutes(new Date(0), new Date(0))).toBe(0);
  });

  it("arrondit à la minute la plus proche", () => {
    expect(durationMinutes("2026-12-03T10:00:00Z", "2026-12-03T10:01:29Z")).toBe(1);
    expect(durationMinutes("2026-12-03T10:00:00Z", "2026-12-03T10:01:31Z")).toBe(2);
  });

  it("refuse une fin antérieure au début", () => {
    expect(() => durationMinutes("2026-12-03T11:00:00Z", "2026-12-03T10:00:00Z")).toThrow(
      RangeError,
    );
  });

  it("refuse une date invalide", () => {
    expect(() => durationMinutes("pas une date", "2026-12-03T10:00:00Z")).toThrow(RangeError);
  });
});

describe("formatHHMM", () => {
  it("formate en heures et minutes", () => {
    expect(formatHHMM(95)).toBe("01:35");
    expect(formatHHMM(0)).toBe("00:00");
    expect(formatHHMM(59)).toBe("00:59");
    expect(formatHHMM(600)).toBe("10:00");
  });

  it("renvoie 00:00 pour une valeur absente ou négative", () => {
    expect(formatHHMM(null)).toBe("00:00");
    expect(formatHHMM(-5)).toBe("00:00");
  });
});

describe("formatElapsed", () => {
  it("formate le chrono en heures, minutes, secondes", () => {
    expect(formatElapsed(0)).toBe("00:00:00");
    expect(formatElapsed((95 * 60 + 7) * 1000)).toBe("01:35:07");
    expect(formatElapsed(-1000)).toBe("00:00:00");
  });
});

describe("nearestSpot", () => {
  it("renvoie un spot de Biarritz pour un point à Biarritz, pas Lacanau", () => {
    const spot = nearestSpot(43.4812, -1.5601, SPOTS);
    expect(spot?.name).toContain("Biarritz");
    expect(spot?.id).toBe("gp");
  });

  it("renvoie Lacanau pour un point à Lacanau et La Torche en Bretagne", () => {
    expect(nearestSpot(44.99, -1.19, SPOTS)?.id).toBe("la");
    expect(nearestSpot(47.9, -4.2, SPOTS)?.id).toBe("to");
  });

  it("renvoie null sans spots", () => {
    expect(nearestSpot(43.48, -1.56, [])).toBeNull();
  });
});

describe("haversineKm et formatDistance", () => {
  it("mesure environ 170 km entre Biarritz et Lacanau", () => {
    const km = haversineKm(43.4832, -1.5586, 45.001, -1.202);
    expect(km).toBeGreaterThan(165);
    expect(km).toBeLessThan(175);
    expect(haversineKm(43.4832, -1.5586, 43.4832, -1.5586)).toBe(0);
  });

  it("formate les distances", () => {
    expect(formatDistance(0.347)).toBe("à 350 m");
    expect(formatDistance(1.24)).toBe("à 1,2 km");
    expect(formatDistance(171.3)).toBe("à 171 km");
  });
});

describe("chooseSpotId", () => {
  const available = ["gp", "la", "to"];

  it("propose le spot le plus proche quand le GPS répond", () => {
    expect(chooseSpotId({ nearest: "gp", favorite: "la", available })).toBe("gp");
  });

  it("retombe sur le spot favori quand le GPS est refusé", () => {
    expect(chooseSpotId({ nearest: null, favorite: "la", available })).toBe("la");
  });

  it("donne la priorité au spot demandé depuis sa fiche, puis au choix manuel", () => {
    expect(chooseSpotId({ requested: "to", nearest: "gp", favorite: "la", available })).toBe("to");
    expect(
      chooseSpotId({ manual: "la", requested: "to", nearest: "gp", favorite: "la", available }),
    ).toBe("la");
  });

  it("ignore un spot inconnu et renvoie null sans rien", () => {
    expect(chooseSpotId({ requested: "xx", favorite: "la", available })).toBe("la");
    expect(chooseSpotId({ available })).toBeNull();
  });
});

describe("validateManualSession", () => {
  const now = new Date(2026, 11, 3, 18, 0);

  it("accepte une session passée cohérente", () => {
    expect(validateManualSession("2026-12-03T10:00", "2026-12-03T11:35", now)).toBeNull();
  });

  it("refuse une fin antérieure au début", () => {
    expect(validateManualSession("2026-12-03T11:00", "2026-12-03T10:00", now)).toBe(
      "La fin ne peut pas être avant le début.",
    );
  });

  it("refuse une durée nulle, un champ vide ou une fin dans le futur", () => {
    expect(validateManualSession("2026-12-03T10:00", "2026-12-03T10:00", now)).not.toBeNull();
    expect(validateManualSession("", "2026-12-03T10:00", now)).not.toBeNull();
    expect(validateManualSession("2026-12-03T17:00", "2026-12-03T19:00", now)).not.toBeNull();
  });
});

describe("toDatetimeLocal", () => {
  it("formate en heure locale pour un champ date + heure", () => {
    expect(toDatetimeLocal(new Date(2026, 11, 3, 9, 5))).toBe("2026-12-03T09:05");
  });
});
