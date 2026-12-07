import { queryOptions } from "@tanstack/react-query";

import {
  extractNextHours,
  hasAnyCondition,
  marineUrl,
  windUrl,
  type HourlyCondition,
  type MarineResponse,
  type WindResponse,
} from "@/lib/conditions";

/** Les réponses Open-Meteo restent en cache 30 minutes pour limiter les appels. */
export const CONDITIONS_CACHE_MS = 30 * 60 * 1000;
const TIMEOUT_MS = 12_000;

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Open-Meteo a répondu ${response.status}`);
  return (await response.json()) as T;
}

export interface SpotLocation {
  id: string;
  latitude: number;
  longitude: number;
}

export async function fetchSpotConditions(spot: SpotLocation): Promise<HourlyCondition[]> {
  // Houle et vent viennent de deux services : l'un peut répondre sans l'autre.
  const [marine, wind] = await Promise.allSettled([
    fetchJson<MarineResponse>(marineUrl(spot.latitude, spot.longitude)),
    fetchJson<WindResponse>(windUrl(spot.latitude, spot.longitude)),
  ]);
  const hours = extractNextHours(
    marine.status === "fulfilled" ? marine.value : null,
    wind.status === "fulfilled" ? wind.value : null,
    Date.now(),
  );
  if (!hasAnyCondition(hours)) throw new Error("Aucune donnée de conditions disponible");
  return hours;
}

export const conditionsQueryOptions = (spot: SpotLocation) =>
  queryOptions({
    queryKey: ["conditions", spot.id],
    queryFn: () => fetchSpotConditions(spot),
    staleTime: CONDITIONS_CACHE_MS,
    gcTime: CONDITIONS_CACHE_MS * 2,
    retry: 1,
    refetchOnWindowFocus: false,
  });
