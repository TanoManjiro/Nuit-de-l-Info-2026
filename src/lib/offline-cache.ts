/**
 * Cache hors connexion des données déjà chargées (spots, profil, historique, conditions) :
 * gardé dans le navigateur pour qu'Écume reste utilisable dans le tunnel. Les données
 * ne sont relues que si elles ont moins de 24 h et sont effacées à la déconnexion.
 */

import { dehydrate, type DehydratedState, type QueryClient } from "@tanstack/react-query";

export const QUERY_CACHE_KEY = "ecume-query-cache-v1";
export const QUERY_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

type StoredCache = { savedAt: number; userId: string; state: DehydratedState };

/** Seules les requêtes réussies sont gardées : une erreur ne doit pas survivre au tunnel. */
export function serializeQueryCache(client: QueryClient, userId: string, now: number): string {
  const state = dehydrate(client, {
    shouldDehydrateQuery: (query) => query.state.status === "success",
  });
  const stored: StoredCache = { savedAt: now, userId, state };
  return JSON.stringify(stored);
}

/** Relit le cache s'il appartient à ce surfeur et n'est pas trop vieux ; sinon `null`. */
export function parseQueryCache(
  raw: string | null | undefined,
  userId: string,
  now: number,
): DehydratedState | null {
  if (!raw) return null;
  try {
    const stored = JSON.parse(raw) as Partial<StoredCache> | null;
    if (!stored || typeof stored.savedAt !== "number" || stored.userId !== userId) return null;
    if (now - stored.savedAt > QUERY_CACHE_MAX_AGE_MS || now < stored.savedAt) return null;
    const state = stored.state;
    if (!state || !Array.isArray(state.queries) || !Array.isArray(state.mutations)) return null;
    return state;
  } catch {
    return null;
  }
}

/** Retente une requête seulement quand le réseau est là : hors connexion, on échoue tout de suite. */
export function shouldRetryQuery(failureCount: number, online: boolean): boolean {
  return online && failureCount < 3;
}
