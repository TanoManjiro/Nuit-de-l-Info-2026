import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import {
  CROSSING_STORAGE_KEY,
  CrossingProvider,
  CrossingToaster,
} from "@/components/crossing-provider";
import { supabase } from "@/integrations/supabase/client";
import { QUERY_CACHE_KEY } from "@/lib/offline-cache";
import { NavigationLoading } from "@/components/navigation-loading";

// Mode tunnel appliqué avant l'affichage, pour éviter un flash clair à l'ouverture.
const EARLY_TUNNEL_SCRIPT = `try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(CROSSING_STORAGE_KEY)})||"{}");if(s&&s.tunnel===true)document.documentElement.classList.add("dark");if(s&&s.aquatic===true)document.documentElement.classList.add("aquatic");if(s&&s.lang==="en")document.documentElement.lang="en"}catch(e){}`;

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl font-extrabold text-foreground">404</h1>
        <h2 className="mt-4 font-display text-3xl font-extrabold text-foreground">
          Page introuvable
        </h2>
        <p className="mt-2 text-lg text-muted-foreground">
          Cette page n'existe pas ou a été déplacée.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="flex h-14 w-full items-center justify-center rounded-2xl bg-primary px-6 text-lg font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-3xl font-extrabold text-foreground">
          Cette page ne s'est pas chargée
        </h1>
        <p className="mt-2 text-lg text-muted-foreground">
          Le problème vient de notre côté. Réessaie, ou reviens à l'accueil.
        </p>
        <div className="mt-6 space-y-3">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="flex h-14 w-full cursor-pointer items-center justify-center rounded-2xl bg-primary px-6 text-lg font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Réessayer
          </button>
          <a
            href="/"
            className="flex h-14 w-full items-center justify-center rounded-2xl border-2 border-input bg-background px-6 text-lg font-bold text-foreground transition-colors hover:bg-accent"
          >
            Retour à l'accueil
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Écume — carnet de sessions surf" },
      {
        name: "description",
        content:
          "Écume accompagne les surfeurs avant, pendant et après leur session et recueille leurs observations sur la qualité de l'eau.",
      },
      { name: "author", content: "Écume" },
      { name: "theme-color", content: "#1A3047" },
      { property: "og:title", content: "Écume — carnet de sessions surf" },
      {
        property: "og:description",
        content:
          "Écume accompagne les surfeurs avant, pendant et après leur session et recueille leurs observations sur la qualité de l'eau.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Montserrat:wght@400..800&display=swap",
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY_TUNNEL_SCRIPT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  // Single auth listener for the whole app: only identity changes refresh routes and data.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      if (event === "SIGNED_OUT") {
        // Les données gardées pour le mode hors connexion partent avec la session.
        try {
          window.localStorage.removeItem(QUERY_CACHE_KEY);
        } catch {
          // Rien à effacer.
        }
        queryClient.clear();
      }
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <CrossingProvider>
        <NavigationLoading />
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
        <CrossingToaster />
      </CrossingProvider>
    </QueryClientProvider>
  );
}
