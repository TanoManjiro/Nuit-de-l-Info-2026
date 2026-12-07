import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { shouldRetryQuery } from "./lib/offline-cache";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient({
    defaultOptions: {
      // Hors connexion (tunnel), une requête sans cache échoue tout de suite avec un message,
      // au lieu de rester en attente ; les données déjà en cache restent affichées.
      queries: {
        networkMode: "always",
        retry: (failureCount) =>
          shouldRetryQuery(failureCount, typeof navigator === "undefined" || navigator.onLine),
      },
      mutations: { networkMode: "always" },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};
