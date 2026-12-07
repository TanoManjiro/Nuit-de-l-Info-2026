import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";

import {
  applyCrossingEvent,
  CROSSING_DEMO,
  CROSSING_EVENTS,
  DEFAULT_CROSSING_STATE,
  isCrossingEvent,
  isShake,
  parseCrossingState,
  SHAKE_COOLDOWN_MS,
} from "@/lib/crossing";
import { dictionaryKeys, translate } from "@/lib/i18n";
import {
  parseQueryCache,
  QUERY_CACHE_MAX_AGE_MS,
  serializeQueryCache,
  shouldRetryQuery,
} from "@/lib/offline-cache";
import {
  FISH_KINDS,
  FISH_LIMITS,
  FOAM_LIMITS,
  FOAM_TOTAL_MS,
  makeFish,
  makeFoam,
} from "@/lib/ocean-effects";

describe("applyCrossingEvent", () => {
  it("passe en mode sombre dans le tunnel", () => {
    expect(applyCrossingEvent(DEFAULT_CROSSING_STATE, "tunnel")).toEqual({
      ...DEFAULT_CROSSING_STATE,
      tunnel: true,
    });
  });

  it("plonge dans le monde aquatique sans toucher au reste", () => {
    const state = { lang: "en" as const, tunnel: true, aquatic: false };
    expect(applyCrossingEvent(state, "aquatic-world")).toEqual({ ...state, aquatic: true });
  });

  it("passe en anglais au contrôle britannique sans toucher au tunnel", () => {
    expect(applyCrossingEvent({ lang: "fr", tunnel: true, aquatic: true }, "uk-control")).toEqual({
      lang: "en",
      tunnel: true,
      aquatic: true,
    });
  });

  it("revient au français, à la lumière et à la surface côté français", () => {
    expect(
      applyCrossingEvent({ lang: "en", tunnel: true, aquatic: true }, "france-return"),
    ).toEqual(DEFAULT_CROSSING_STATE);
  });

  it("ne change rien pour les remous et la pause en famille", () => {
    const state = { lang: "en" as const, tunnel: true, aquatic: true };
    expect(applyCrossingEvent(state, "remous")).toBe(state);
    expect(applyCrossingEvent(state, "family-break")).toBe(state);
  });

  it("la démo parcourt tous les évènements dans l'ordre", () => {
    expect(CROSSING_DEMO.map((step) => step.event)).toEqual([...CROSSING_EVENTS]);
  });

  it("reconnaît les évènements connus seulement", () => {
    expect(isCrossingEvent("tunnel")).toBe(true);
    expect(isCrossingEvent("aquatic-world")).toBe(true);
    expect(isCrossingEvent("tempête")).toBe(false);
    expect(isCrossingEvent(3)).toBe(false);
  });
});

describe("parseCrossingState", () => {
  it("relit un état valide", () => {
    expect(parseCrossingState('{"lang":"en","tunnel":true,"aquatic":true}')).toEqual({
      lang: "en",
      tunnel: true,
      aquatic: true,
    });
  });

  it("relit un ancien état sans monde aquatique", () => {
    expect(parseCrossingState('{"lang":"en","tunnel":true}')).toEqual({
      lang: "en",
      tunnel: true,
      aquatic: false,
    });
  });

  it("revient à l'état par défaut pour une valeur absente ou abîmée", () => {
    expect(parseCrossingState(null)).toEqual(DEFAULT_CROSSING_STATE);
    expect(parseCrossingState("{oops")).toEqual(DEFAULT_CROSSING_STATE);
    expect(parseCrossingState('{"lang":"de","tunnel":"oui"}')).toEqual(DEFAULT_CROSSING_STATE);
    expect(parseCrossingState("null")).toEqual(DEFAULT_CROSSING_STATE);
  });
});

describe("isShake", () => {
  const still = { x: 0, y: 9.8, z: 0 };
  const jolt = { x: 15, y: -5, z: 8 };

  it("détecte une secousse franche", () => {
    expect(isShake(still, jolt, 0, 10_000)).toBe(true);
  });

  it("ignore un mouvement doux", () => {
    expect(isShake(still, { x: 1, y: 10, z: 1 }, 0, 10_000)).toBe(false);
  });

  it("ignore la première mesure", () => {
    expect(isShake(null, jolt, 0, 10_000)).toBe(false);
  });

  it("attend la fin du délai entre deux secousses", () => {
    expect(isShake(still, jolt, 10_000, 10_000 + SHAKE_COOLDOWN_MS - 1)).toBe(false);
    expect(isShake(still, jolt, 10_000, 10_000 + SHAKE_COOLDOWN_MS)).toBe(true);
  });
});

describe("makeFoam", () => {
  it("crée des bulles dans les limites, de façon reproductible", () => {
    const foam = makeFoam(30, 5);
    expect(foam).toHaveLength(30);
    expect(makeFoam(30, 5)).toEqual(foam);
    for (const bubble of foam) {
      expect(bubble.left).toBeGreaterThanOrEqual(FOAM_LIMITS.left[0]);
      expect(bubble.left).toBeLessThanOrEqual(FOAM_LIMITS.left[1]);
      expect(bubble.duration * 1000 + bubble.delay * 1000).toBeLessThanOrEqual(FOAM_TOTAL_MS);
    }
  });

  it("ne crée rien pour un nombre négatif", () => {
    expect(makeFoam(-2, 1)).toEqual([]);
  });
});

describe("translate", () => {
  it("a les mêmes clés en français et en anglais", () => {
    expect(dictionaryKeys("en")).toEqual(dictionaryKeys("fr"));
  });

  it("traduit selon la langue", () => {
    expect(translate("fr", "nav.history")).toBe("Historique");
    expect(translate("en", "nav.history")).toBe("History");
  });

  it("remplace les variables et garde celles qui manquent", () => {
    expect(translate("en", "memory.wonDetail", { moves: 12, time: "1:05" })).toBe(
      "12 moves in 1:05.",
    );
    expect(translate("fr", "memory.wonDetail", { moves: 9 })).toBe("9 coups en {time}.");
  });
});

describe("cache hors connexion", () => {
  const makeClient = () => {
    const client = new QueryClient();
    client.setQueryData(["spots"], [{ id: "s1", name: "La Côte" }]);
    return client;
  };

  it("relit le cache du même surfeur", () => {
    const raw = serializeQueryCache(makeClient(), "u1", 1000);
    const state = parseQueryCache(raw, "u1", 2000);
    expect(state?.queries.map((q) => q.queryKey)).toEqual([["spots"]]);
  });

  it("refuse le cache d'un autre surfeur, trop vieux ou abîmé", () => {
    const raw = serializeQueryCache(makeClient(), "u1", 1000);
    expect(parseQueryCache(raw, "u2", 2000)).toBeNull();
    expect(parseQueryCache(raw, "u1", 1000 + QUERY_CACHE_MAX_AGE_MS + 1)).toBeNull();
    expect(parseQueryCache("{nope", "u1", 2000)).toBeNull();
    expect(parseQueryCache(null, "u1", 2000)).toBeNull();
  });

  it("ne retente pas hors connexion", () => {
    expect(shouldRetryQuery(0, false)).toBe(false);
    expect(shouldRetryQuery(1, true)).toBe(true);
    expect(shouldRetryQuery(3, true)).toBe(false);
  });
});

describe("makeFish", () => {
  it("crée des poissons dans les limites, de façon reproductible", () => {
    const fish = makeFish(10, 3);
    expect(fish).toHaveLength(10);
    expect(makeFish(10, 3)).toEqual(fish);
    for (const f of fish) {
      expect(FISH_KINDS).toContain(f.kind);
      expect(f.top).toBeGreaterThanOrEqual(FISH_LIMITS.top[0]);
      expect(f.top).toBeLessThanOrEqual(FISH_LIMITS.top[1]);
      expect(f.delay).toBeLessThanOrEqual(0);
      expect(-f.delay).toBeLessThanOrEqual(f.duration);
    }
  });

  it("fait nager les poissons dans les deux sens", () => {
    const directions = new Set(makeFish(30, 9).map((f) => f.direction));
    expect(directions).toEqual(new Set(["left", "right"]));
  });
});
