import { describe, expect, it } from "vitest";

import {
  degreesToCompass,
  extractNextHours,
  formatSeaLevel,
  formatWaveHeight,
  formatWindSpeed,
  tideTrend,
  type MarineResponse,
  type WindResponse,
} from "@/lib/conditions";

const HOUR = 3600;
// 2026-12-03T12:00:00Z
const T0 = 1796299200;
const times = (n: number, from = T0) => Array.from({ length: n }, (_, i) => from + i * HOUR);

describe("degreesToCompass", () => {
  it("convertit les points cardinaux", () => {
    expect(degreesToCompass(0)).toBe("N");
    expect(degreesToCompass(90)).toBe("E");
    expect(degreesToCompass(180)).toBe("S");
    expect(degreesToCompass(225)).toBe("SO");
    expect(degreesToCompass(270)).toBe("O");
    expect(degreesToCompass(315)).toBe("NO");
  });

  it("gère 360°, les dépassements et les angles négatifs", () => {
    expect(degreesToCompass(360)).toBe("N");
    expect(degreesToCompass(350)).toBe("N");
    expect(degreesToCompass(405)).toBe("NE");
    expect(degreesToCompass(-90)).toBe("O");
  });

  it("renvoie un tiret pour une valeur absente", () => {
    expect(degreesToCompass(null)).toBe("—");
    expect(degreesToCompass(undefined)).toBe("—");
    expect(degreesToCompass(Number.NaN)).toBe("—");
  });
});

describe("formatWaveHeight", () => {
  it("affiche 1 décimale suivie de m", () => {
    expect(formatWaveHeight(1.46)).toBe("1,5 m");
    expect(formatWaveHeight(2)).toBe("2,0 m");
    expect(formatWaveHeight(0)).toBe("0,0 m");
  });

  it("renvoie un tiret pour une valeur nulle", () => {
    expect(formatWaveHeight(null)).toBe("—");
    expect(formatWaveHeight(undefined)).toBe("—");
  });
});

describe("autres formats", () => {
  it("arrondit le vent en km/h", () => {
    expect(formatWindSpeed(17.6)).toBe("18 km/h");
    expect(formatWindSpeed(null)).toBe("—");
  });

  it("signe le niveau de la mer", () => {
    expect(formatSeaLevel(0.84)).toBe("+0,8 m");
    expect(formatSeaLevel(-1.26)).toBe("−1,3 m");
    expect(formatSeaLevel(null)).toBe("—");
  });
});

describe("extractNextHours", () => {
  const marine: MarineResponse = {
    hourly: {
      time: times(48, T0 - 12 * HOUR),
      wave_height: Array.from({ length: 48 }, (_, i) => i / 10),
      wave_period: Array.from({ length: 48 }, () => 9),
      wave_direction: Array.from({ length: 48 }, () => 290),
      sea_level_height_msl: Array.from({ length: 48 }, (_, i) => i / 100),
    },
  };
  const wind: WindResponse = {
    hourly: {
      time: times(48, T0 - 12 * HOUR),
      wind_speed_10m: Array.from({ length: 48 }, (_, i) => i),
      wind_direction_10m: Array.from({ length: 48 }, () => 225),
    },
  };

  it("garde 12 heures à partir de l'heure en cours", () => {
    const now = (T0 + 25 * 60) * 1000; // 12 h 25
    const hours = extractNextHours(marine, wind, now);

    expect(hours).toHaveLength(12);
    expect(hours[0]?.time).toBe(T0 * 1000);
    expect(hours[11]?.time).toBe((T0 + 11 * HOUR) * 1000);
    expect(hours[0]).toMatchObject({
      waveHeight: 1.2,
      wavePeriod: 9,
      waveDirection: 290,
      windSpeed: 12,
      windDirection: 225,
    });
  });

  it("laisse à null les valeurs nulles ou manquantes", () => {
    const hours = extractNextHours(
      { hourly: { time: times(3), wave_height: [null, 1.1], wave_period: [8, 8, 8] } },
      { hourly: { time: times(3), wind_speed_10m: [10, null, 14] } },
      T0 * 1000,
    );

    expect(hours.map((h) => h.waveHeight)).toEqual([null, 1.1, null]);
    expect(hours.map((h) => h.windSpeed)).toEqual([10, null, 14]);
    expect(hours.every((h) => h.waveDirection === null && h.windDirection === null)).toBe(true);
  });

  it("fonctionne quand un des deux services ne répond pas", () => {
    const hours = extractNextHours(null, wind, T0 * 1000);
    expect(hours).toHaveLength(12);
    expect(hours[0]?.waveHeight).toBeNull();
    expect(hours[0]?.windSpeed).toBe(12);
  });

  it("renvoie une liste vide sans données ou si tout est passé", () => {
    expect(extractNextHours(null, undefined, T0 * 1000)).toEqual([]);
    expect(extractNextHours({}, {}, T0 * 1000)).toEqual([]);
    expect(extractNextHours(marine, wind, (T0 + 100 * HOUR) * 1000)).toEqual([]);
  });

  it("accepte aussi les dates ISO en GMT", () => {
    const hours = extractNextHours(
      { hourly: { time: ["2026-12-03T12:00", "2026-12-03T13:00"], wave_height: [1, 2] } },
      null,
      T0 * 1000,
    );
    expect(hours.map((h) => h.time)).toEqual([T0 * 1000, (T0 + HOUR) * 1000]);
  });
});

describe("tideTrend", () => {
  const hour = (seaLevel: number | null, i: number) => ({
    time: i,
    waveHeight: null,
    wavePeriod: null,
    waveDirection: null,
    seaLevel,
    windSpeed: null,
    windDirection: null,
  });

  it("indique si la marée monte ou descend", () => {
    expect(tideTrend([hour(0.2, 0), hour(0.6, 1)])).toBe("montante");
    expect(tideTrend([hour(0.6, 0), hour(0.2, 1)])).toBe("descendante");
    expect(tideTrend([hour(0.6, 0), hour(0.61, 1)])).toBe("étale");
  });

  it("renvoie null sans niveau de mer", () => {
    expect(tideTrend([hour(null, 0), hour(null, 1)])).toBeNull();
  });
});
