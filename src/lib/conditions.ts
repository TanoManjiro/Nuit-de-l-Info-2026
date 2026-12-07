/** Logique pure des conditions (houle, vent, marée) à partir des réponses Open-Meteo. */

const HOUR_MS = 60 * 60 * 1000;
const EMPTY = "—";

export const COMPASS_POINTS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"] as const;
export type CompassPoint = (typeof COMPASS_POINTS)[number];

type Series = ReadonlyArray<number | null> | undefined;
type TimeSeries = ReadonlyArray<number | string> | undefined;

export interface MarineResponse {
  hourly?: {
    time?: TimeSeries;
    wave_height?: Series;
    wave_period?: Series;
    wave_direction?: Series;
    sea_level_height_msl?: Series;
  };
}

export interface WindResponse {
  hourly?: {
    time?: TimeSeries;
    wind_speed_10m?: Series;
    wind_direction_10m?: Series;
  };
}

export interface HourlyCondition {
  /** Début de l'heure, en millisecondes depuis 1970. */
  time: number;
  waveHeight: number | null;
  wavePeriod: number | null;
  waveDirection: number | null;
  seaLevel: number | null;
  windSpeed: number | null;
  windDirection: number | null;
}

export type TideTrend = "montante" | "descendante" | "étale";

function toNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Open-Meteo renvoie des secondes (timeformat=unixtime) ou une date ISO en GMT. */
function toMs(value: number | string | undefined): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value * 1000 : null;
  if (typeof value === "string") {
    const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
    const parsed = Date.parse(hasZone ? value : `${value}Z`);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/** 0 → N, 90 → E, 225 → SO, 360 → N. Valeur absente → « — ». */
export function degreesToCompass(deg: number | null | undefined): CompassPoint | typeof EMPTY {
  if (typeof deg !== "number" || !Number.isFinite(deg)) return EMPTY;
  const normalized = ((deg % 360) + 360) % 360;
  return COMPASS_POINTS[Math.round(normalized / 45) % 8] ?? EMPTY;
}

/** 1 décimale + « m », à la française : 1.46 → « 1,5 m ». */
export function formatWaveHeight(meters: number | null | undefined): string {
  if (typeof meters !== "number" || !Number.isFinite(meters)) return EMPTY;
  return `${meters.toFixed(1).replace(".", ",")} m`;
}

export function formatWindSpeed(kmh: number | null | undefined): string {
  if (typeof kmh !== "number" || !Number.isFinite(kmh)) return EMPTY;
  return `${Math.round(kmh)} km/h`;
}

export function formatPeriod(seconds: number | null | undefined): string {
  if (typeof seconds !== "number" || !Number.isFinite(seconds)) return EMPTY;
  return `${Math.round(seconds)} s`;
}

/** Niveau de la mer par rapport au niveau moyen : 0.84 → « +0,8 m ». */
export function formatSeaLevel(meters: number | null | undefined): string {
  if (typeof meters !== "number" || !Number.isFinite(meters)) return EMPTY;
  const rounded = Math.round(meters * 10) / 10;
  const sign = rounded > 0 ? "+" : rounded < 0 ? "−" : "";
  return `${sign}${Math.abs(rounded).toFixed(1).replace(".", ",")} m`;
}

/**
 * Assemble houle et vent heure par heure et garde les `count` prochaines heures,
 * en partant de l'heure en cours. Les valeurs absentes restent à null.
 */
export function extractNextHours(
  marine: MarineResponse | null | undefined,
  wind: WindResponse | null | undefined,
  nowMs: number,
  count = 12,
): HourlyCondition[] {
  const start = Math.floor(nowMs / HOUR_MS) * HOUR_MS;
  const byTime = new Map<number, HourlyCondition>();

  const rowAt = (raw: number | string | undefined): HourlyCondition | null => {
    const time = toMs(raw);
    if (time === null || time < start) return null;
    let row = byTime.get(time);
    if (!row) {
      row = {
        time,
        waveHeight: null,
        wavePeriod: null,
        waveDirection: null,
        seaLevel: null,
        windSpeed: null,
        windDirection: null,
      };
      byTime.set(time, row);
    }
    return row;
  };

  const marineHourly = marine?.hourly;
  (marineHourly?.time ?? []).forEach((raw, i) => {
    const row = rowAt(raw);
    if (!row) return;
    row.waveHeight = toNumber(marineHourly?.wave_height?.[i]);
    row.wavePeriod = toNumber(marineHourly?.wave_period?.[i]);
    row.waveDirection = toNumber(marineHourly?.wave_direction?.[i]);
    row.seaLevel = toNumber(marineHourly?.sea_level_height_msl?.[i]);
  });

  const windHourly = wind?.hourly;
  (windHourly?.time ?? []).forEach((raw, i) => {
    const row = rowAt(raw);
    if (!row) return;
    row.windSpeed = toNumber(windHourly?.wind_speed_10m?.[i]);
    row.windDirection = toNumber(windHourly?.wind_direction_10m?.[i]);
  });

  return [...byTime.values()].sort((a, b) => a.time - b.time).slice(0, Math.max(0, count));
}

/** Tendance de la marée d'après les deux premières heures connues. */
export function tideTrend(hours: ReadonlyArray<HourlyCondition>): TideTrend | null {
  const levels = hours.map((h) => h.seaLevel).filter((v): v is number => v !== null);
  const [first, second] = levels;
  if (first === undefined || second === undefined) return null;
  const diff = second - first;
  if (Math.abs(diff) < 0.02) return "étale";
  return diff > 0 ? "montante" : "descendante";
}

/** Vrai si au moins une mesure est exploitable. */
export function hasAnyCondition(hours: ReadonlyArray<HourlyCondition>): boolean {
  return hours.some((h) => h.waveHeight !== null || h.windSpeed !== null);
}

export function marineUrl(latitude: number, longitude: number): string {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    hourly: "wave_height,wave_period,wave_direction,sea_level_height_msl",
    timeformat: "unixtime",
    forecast_days: "2",
  });
  return `https://marine-api.open-meteo.com/v1/marine?${params.toString()}`;
}

export function windUrl(latitude: number, longitude: number): string {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    hourly: "wind_speed_10m,wind_direction_10m",
    wind_speed_unit: "kmh",
    timeformat: "unixtime",
    forecast_days: "2",
  });
  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}
