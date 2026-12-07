import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { BadgeIcon } from "@/components/badge-icon";
import { Button } from "@/components/ui/button";
import { BADGES, type BadgeCode } from "@/lib/badges";
import { awardNewBadges } from "@/lib/badges-data";

const CELEBRATION_MS = 3500;

const BadgeCheckContext = createContext<() => Promise<void>>(async () => {});
const CelebrateContext = createContext<(codes: BadgeCode[]) => void>(() => {});

/** Fête des badges déjà enregistrés par l'appelant (badges gagnés par une action, ex. CyberDéfis). */
export function useCelebrateBadges(): (codes: BadgeCode[]) => void {
  return useContext(CelebrateContext);
}

/**
 * À appeler après chaque Stop, questionnaire et réponse symptômes : vérifie les badges et fête
 * les nouveaux. Ne bloque jamais l'action en cours ; en cas d'échec, la prochaine vérification
 * rattrape.
 */
export function useBadgeCheck(): () => Promise<void> {
  return useContext(BadgeCheckContext);
}

export function BadgeProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const queryClient = useQueryClient();
  const [queue, setQueue] = useState<BadgeCode[]>([]);

  const check = useCallback(async () => {
    try {
      const earned = await awardNewBadges(queryClient, userId);
      if (earned.length > 0) setQueue((current) => [...current, ...earned]);
    } catch {
      // Rien à montrer : le badge sera attribué à la prochaine vérification.
    }
  }, [queryClient, userId]);

  const celebrate = useCallback((codes: BadgeCode[]) => {
    if (codes.length > 0) setQueue((items) => [...items, ...codes]);
  }, []);

  const current = queue[0];
  const dismiss = useCallback(() => setQueue((items) => items.slice(1)), []);

  useEffect(() => {
    if (!current) return;
    const id = window.setTimeout(dismiss, CELEBRATION_MS);
    return () => window.clearTimeout(id);
  }, [current, dismiss]);

  return (
    <BadgeCheckContext.Provider value={check}>
      <CelebrateContext.Provider value={celebrate}>{children}</CelebrateContext.Provider>
      {current ? (
        <div
          key={current}
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-badge-title"
          className="bg-ocean fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center text-primary-foreground motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300"
          onClick={dismiss}
        >
          <span className="flex size-40 items-center justify-center rounded-full bg-buoy text-buoy-foreground shadow-lg motion-safe:animate-in motion-safe:zoom-in-0 motion-safe:spin-in-12 motion-safe:duration-700">
            <BadgeIcon code={current} className="size-20" />
          </span>
          <p className="mt-8 text-xl font-bold text-primary-foreground/90">Nouveau badge !</p>
          <h2
            id="new-badge-title"
            className="mt-1 font-display text-5xl leading-tight font-extrabold text-balance"
          >
            {BADGES[current].name}
          </h2>
          <p className="mt-3 max-w-xs text-xl text-primary-foreground/90 text-balance">
            {BADGES[current].condition} : c'est fait.
          </p>
          <Button
            autoFocus
            variant="buoy"
            size="xl"
            className="mt-10 max-w-xs"
            onClick={(event) => {
              event.stopPropagation();
              dismiss();
            }}
          >
            Continuer
          </Button>
        </div>
      ) : null}
    </BadgeCheckContext.Provider>
  );
}
