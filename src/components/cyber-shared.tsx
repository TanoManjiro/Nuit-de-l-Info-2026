import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { EMPTY_PROGRESS, parseProgress, type CyberProgress, type CyberStep } from "@/lib/cyber";

const STORAGE_PREFIX = "ecume-cyberdefis:";
const CHANGE_EVENT = "ecume-cyberdefis-change";

function readProgress(userId: string): CyberProgress {
  try {
    return parseProgress(window.localStorage.getItem(STORAGE_PREFIX + userId));
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

/**
 * Progression de la mission, gardée dans ce navigateur pour ce surfeur. C'est un confort de jeu :
 * le badge, lui, est enregistré en base à la fin de la mission.
 */
export function useCyberProgress(userId: string) {
  const [progress, setProgress] = useState<CyberProgress>(() => readProgress(userId));

  useEffect(() => {
    const sync = () => setProgress(readProgress(userId));
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [userId]);

  const markSolved = useCallback(
    (step: CyberStep) => {
      const next = { ...readProgress(userId), [step]: true };
      try {
        window.localStorage.setItem(STORAGE_PREFIX + userId, JSON.stringify(next));
      } catch {
        // Stockage indisponible (navigation privée) : la progression vit le temps de la page.
      }
      setProgress(next);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [userId],
  );

  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_PREFIX + userId);
    } catch {
      // Rien à effacer.
    }
    setProgress({ ...EMPTY_PROGRESS });
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, [userId]);

  return { progress, markSolved, reset };
}

/** Fond « terminal » commun aux pages de la mission. */
export function CyberScreen({ children }: { children: ReactNode }) {
  return <div className="px-5 pt-8">{children}</div>;
}

export function BackButton() {
  const router = useRouter();
  return (
    <Button
      variant="outline"
      size="xl"
      className="mt-8"
      onClick={() => {
        if (window.history.length > 1) router.history.back();
        else void router.navigate({ to: "/cyberdefis/planche" });
      }}
    >
      <ArrowLeft aria-hidden="true" />
      Retour
    </Button>
  );
}

/** La page leurre : rien à voir, juste un bouton retour. */
export function NothingHere() {
  return (
    <CyberScreen>
      <div className="mt-16 rounded-3xl border-2 border-dashed border-border bg-card p-8 text-center">
        <p className="font-mono text-sm tracking-widest text-muted-foreground uppercase">
          404 · vague introuvable
        </p>
        <h1 className="mt-3 font-display text-3xl font-extrabold">Il n'y a rien ici</h1>
      </div>
      <BackButton />
      <p className="mt-4 text-center">
        <Link to="/cyberdefis" className="text-base font-bold text-primary underline">
          Revenir à la mission
        </Link>
      </p>
    </CyberScreen>
  );
}
