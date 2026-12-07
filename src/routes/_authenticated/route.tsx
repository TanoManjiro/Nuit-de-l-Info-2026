import { hydrate, type QueryClient } from "@tanstack/react-query";
import { createFileRoute, Outlet, redirect, useLocation } from "@tanstack/react-router";

import { BadgeProvider } from "@/components/badge-celebration";
import { CrossingStatus, OfflineQuerySync } from "@/components/crossing-status";
import { useCrossing } from "@/components/crossing-provider";
import { TabBar } from "@/components/tab-bar";
import { supabase } from "@/integrations/supabase/client";
import { parseQueryCache, QUERY_CACHE_KEY } from "@/lib/offline-cache";

const restoredClients = new WeakSet<QueryClient>();

/** Recharge une fois les données gardées pour le hors connexion, avant les loaders des pages. */
function restoreQueryCache(queryClient: QueryClient, userId: string) {
  if (restoredClients.has(queryClient)) return;
  restoredClients.add(queryClient);
  try {
    const state = parseQueryCache(window.localStorage.getItem(QUERY_CACHE_KEY), userId, Date.now());
    if (state) hydrate(queryClient, state);
  } catch {
    // Cache illisible : les pages rechargent depuis le réseau.
  }
}

async function currentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (data.user) return data.user;
  // Dans le tunnel, le serveur ne répond pas : on se fie à la session gardée sur l'appareil.
  // Ce n'est qu'un accès à l'interface ; les règles de la base protègent toujours les données.
  const networkProblem = !navigator.onLine || error?.name === "AuthRetryableFetchError";
  if (!networkProblem) return null;
  const { data: local } = await supabase.auth.getSession();
  return local.session?.user ?? null;
}

// Client-only gate: the session lives in the browser, so the server cannot check it.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    const user = await currentUser();
    if (!user) throw redirect({ to: "/auth" });
    restoreQueryCache(context.queryClient, user.id);
    return { user: { id: user.id, email: user.email ?? "" } };
  },
  component: AppLayout,
});

function AppLayout() {
  // L'espace Surfrider se consulte aussi sur ordinateur : il prend toute la largeur utile.
  const { user } = Route.useRouteContext();
  const { remous } = useCrossing();
  const wide = useLocation({ select: (location) => location.pathname.startsWith("/admin") });
  return (
    <div
      className={`mx-auto flex min-h-dvh w-full flex-col bg-background ${wide ? "max-w-6xl" : "max-w-md"}`}
    >
      <CrossingStatus />
      <OfflineQuerySync userId={user.id} />
      <main className={`flex-1 pb-28 ${remous ? "remous" : ""}`}>
        <BadgeProvider userId={user.id}>
          <Outlet />
        </BadgeProvider>
      </main>
      <TabBar />
    </div>
  );
}
