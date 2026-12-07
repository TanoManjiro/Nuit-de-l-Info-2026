/** Logique pure des sessions : durées, chrono, spot le plus proche, choix du spot. */

const MINUTE_MS = 60_000;
const EARTH_RADIUS_KM = 6371;

type DateInput = Date | string | number;

function toMs(value: DateInput): number {
  const ms = value instanceof Date ? value.getTime() : new Date(value).getTime();
  if (!Number.isFinite(ms)) throw new RangeError("Date invalide");
  return ms;
}

/** Durée en minutes entières (arrondie). Refuse une fin antérieure au début. */
export function durationMinutes(start: DateInput, end: DateInput): number {
  const diff = toMs(end) - toMs(start);
  if (diff < 0) throw new RangeError("La fin ne peut pas être avant le début");
  return Math.round(diff / MINUTE_MS);
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** 95 → « 01:35 ». Valeur négative ou invalide → « 00:00 ». */
export function formatHHMM(minutes: number | null | undefined): string {
  if (typeof minutes !== "number" || !Number.isFinite(minutes) || minutes < 0) return "00:00";
  const total = Math.round(minutes);
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/** Chrono en direct : millisecondes écoulées → « 01:35:07 ». */
export function formatElapsed(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "00:00:00";
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  return `${pad(hours)}:${pad(minutes)}:${pad(totalSeconds % 60)}`;
}

/** Distance à vol d'oiseau entre deux points GPS, en kilomètres (formule de Haversine). */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Spot le plus proche de la position, ou null si la liste est vide. */
export function nearestSpot<T extends { latitude: number; longitude: number }>(
  lat: number,
  lng: number,
  spots: ReadonlyArray<T>,
): T | null {
  let best: T | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const spot of spots) {
    const distance = haversineKm(lat, lng, spot.latitude, spot.longitude);
    if (distance < bestDistance) {
      best = spot;
      bestDistance = distance;
    }
  }
  return best;
}

/** « à 350 m », « à 1,2 km », « à 12 km ». */
export function formatDistance(km: number): string {
  if (!Number.isFinite(km) || km < 0) return "";
  if (km < 1) return `à ${Math.round(km * 100) * 10} m`;
  if (km < 10) return `à ${km.toFixed(1).replace(".", ",")} km`;
  return `à ${Math.round(km)} km`;
}

export interface SpotChoice {
  /** Choix fait à la main dans la liste. */
  manual?: string | null | undefined;
  /** Spot demandé depuis la fiche d'un spot. */
  requested?: string | null | undefined;
  /** Spot le plus proche d'après le GPS. */
  nearest?: string | null | undefined;
  /** Spot favori du profil. */
  favorite?: string | null | undefined;
  /** Identifiants des spots existants. */
  available: ReadonlyArray<string>;
}

/** Ordre de priorité : choix manuel, spot demandé, spot le plus proche (GPS), spot favori. */
export function chooseSpotId(choice: SpotChoice): string | null {
  for (const id of [choice.manual, choice.requested, choice.nearest, choice.favorite]) {
    if (id && choice.available.includes(id)) return id;
  }
  return null;
}

/** Message d'erreur pour une session saisie à la main, ou null si elle est valide. */
export function validateManualSession(start: string, end: string, now: DateInput): string | null {
  if (start === "" || end === "") return "Indique le début et la fin de ta session.";
  const startMs = new Date(start).getTime();
  const endMs = new Date(end).getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return "Ces dates ne sont pas valides.";
  if (endMs < startMs) return "La fin ne peut pas être avant le début.";
  if (endMs === startMs) return "La fin doit être après le début.";
  if (endMs > toMs(now)) return "La session ne peut pas se terminer dans le futur.";
  return null;
}

/** Valeur pour un champ date + heure (heure locale) : « 2026-12-03T14:05 ». */
export function toDatetimeLocal(value: DateInput): string {
  const d = new Date(toMs(value));
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
