import { useQueryClient } from "@tanstack/react-query";
import { Fish, Languages, MoonStar, WifiOff } from "lucide-react";
import { useEffect } from "react";

import { useCrossing } from "@/components/crossing-provider";
import { QUERY_CACHE_KEY, serializeQueryCache } from "@/lib/offline-cache";

const SAVE_DELAY_MS = 1500;

/**
 * Pastilles en haut de l'écran : on voit d'un coup d'œil qu'on est hors connexion,
 * dans le tunnel ou en anglais. Rien ne s'affiche en temps normal.
 */
export function CrossingStatus() {
  const { online, tunnel, aquatic, lang, t } = useCrossing();
  if (online && !tunnel && !aquatic && lang === "fr") return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-30 flex flex-wrap justify-center gap-2 bg-background/90 px-4 py-2 backdrop-blur"
    >
      {!online ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive px-3 py-1 text-sm font-bold text-destructive-foreground">
          <WifiOff className="size-4" aria-hidden="true" />
          {t("status.offline")}
        </span>
      ) : null}
      {tunnel ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-sm font-bold text-secondary-foreground">
          <MoonStar className="size-4" aria-hidden="true" />
          {t("status.tunnel")}
        </span>
      ) : null}
      {aquatic ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-sm font-bold text-primary-foreground">
          <Fish className="size-4" aria-hidden="true" />
          {t("status.aquatic")}
        </span>
      ) : null}
      {lang === "en" ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-buoy px-3 py-1 text-sm font-bold text-buoy-foreground">
          <Languages className="size-4" aria-hidden="true" />
          {t("status.english")}
        </span>
      ) : null}
    </div>
  );
}

/** Garde dans le navigateur les données chargées, pour les relire sans réseau. */
export function OfflineQuerySync({ userId }: { userId: string }) {
  const queryClient = useQueryClient();

  useEffect(() => {
    let timer = 0;
    const save = () => {
      try {
        window.localStorage.setItem(
          QUERY_CACHE_KEY,
          serializeQueryCache(queryClient, userId, Date.now()),
        );
      } catch {
        // Stockage plein ou indisponible : le hors connexion sera simplement moins complet.
      }
    };
    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== "updated" || event.action.type !== "success") return;
      window.clearTimeout(timer);
      timer = window.setTimeout(save, SAVE_DELAY_MS);
    });
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [queryClient, userId]);

  return null;
}
