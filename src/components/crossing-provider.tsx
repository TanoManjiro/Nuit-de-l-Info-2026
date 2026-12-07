import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import {
  applyCrossingEvent,
  DEFAULT_CROSSING_STATE,
  isShake,
  parseCrossingState,
  type CrossingEvent,
  type CrossingState,
  type Lang,
  type Motion,
} from "@/lib/crossing";
import { AquaticLayer, RemousOverlay } from "@/components/crossing-effects";
import { Toaster } from "@/components/ui/sonner";
import { translate, type I18nKey } from "@/lib/i18n";
import { FOAM_TOTAL_MS, makeFoam } from "@/lib/ocean-effects";

export const CROSSING_STORAGE_KEY = "ecume-traversee";
const REMOUS_MS = 2200;
const FOAM_BUBBLES = 38;
const MAX_FOAMS = 3;

type Translate = (key: I18nKey, vars?: Record<string, string | number>) => string;

type ShakeSupport = "unknown" | "unsupported" | "needs-permission" | "on";

type CrossingContextValue = CrossingState & {
  t: Translate;
  online: boolean;
  /** Le service worker a mis l'application en cache : elle s'ouvre sans réseau. */
  offlineReady: boolean;
  /** L'écran tremble (évènement Remous). */
  remous: boolean;
  shake: ShakeSupport;
  trigger: (event: CrossingEvent) => void;
  setTunnel: (on: boolean) => void;
  setAquatic: (on: boolean) => void;
  setLang: (lang: Lang) => void;
  reset: () => void;
  foam: () => void;
  enableShake: () => Promise<void>;
};

const noop = () => {};

// Valeur hors fournisseur (tests de composants isolés) : français, rien ne bouge.
const FALLBACK: CrossingContextValue = {
  ...DEFAULT_CROSSING_STATE,
  t: (key, vars) => translate("fr", key, vars),
  online: true,
  offlineReady: false,
  remous: false,
  shake: "unknown",
  trigger: noop,
  setTunnel: noop,
  setAquatic: noop,
  setLang: noop,
  reset: noop,
  foam: noop,
  enableShake: async () => {},
};

const CrossingContext = createContext<CrossingContextValue>(FALLBACK);

export function useCrossing() {
  return useContext(CrossingContext);
}

/** Raccourci pour les textes traduits. */
export function useT(): Translate {
  return useContext(CrossingContext).t;
}

function readStoredState(): CrossingState {
  try {
    return parseCrossingState(window.localStorage.getItem(CROSSING_STORAGE_KEY));
  } catch {
    return { ...DEFAULT_CROSSING_STATE };
  }
}

type DeviceMotionWithPermission = typeof DeviceMotionEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

/**
 * Mode « Traversée sous la Manche » : langue, mode tunnel (sombre), remous, écume à la
 * secousse, état du réseau et mise en cache pour fonctionner sans connexion.
 */
export function CrossingProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [state, setState] = useState<CrossingState>(DEFAULT_CROSSING_STATE);
  const [loaded, setLoaded] = useState(false);
  const [online, setOnline] = useState(true);
  const [offlineReady, setOfflineReady] = useState(false);
  const [remous, setRemous] = useState(false);
  const [foams, setFoams] = useState<number[]>([]);
  const [shake, setShake] = useState<ShakeSupport>("unknown");
  const remousTimer = useRef(0);
  const langRef = useRef<Lang>(state.lang);
  langRef.current = state.lang;

  // L'état est relu dans le navigateur après l'affichage, pour que le rendu serveur reste identique.
  useEffect(() => {
    setState(readStoredState());
    setOnline(navigator.onLine);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    document.documentElement.classList.toggle("dark", state.tunnel);
    document.documentElement.classList.toggle("aquatic", state.aquatic);
    document.documentElement.lang = state.lang;
    try {
      window.localStorage.setItem(CROSSING_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Stockage indisponible : l'état vit le temps de la page.
    }
  }, [loaded, state]);

  const t = useCallback<Translate>((key, vars) => translate(state.lang, key, vars), [state.lang]);

  const foam = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      toast(translate(langRef.current, "foam.toast"));
      return;
    }
    const id = Date.now() + Math.random();
    setFoams((current) => [...current, id].slice(-MAX_FOAMS));
    window.setTimeout(
      () => setFoams((current) => current.filter((f) => f !== id)),
      FOAM_TOTAL_MS + 300,
    );
  }, []);

  const startRemous = useCallback(() => {
    window.clearTimeout(remousTimer.current);
    setRemous(true);
    navigator.vibrate?.([120, 60, 120, 60, 160]);
    remousTimer.current = window.setTimeout(() => setRemous(false), REMOUS_MS);
  }, []);

  const trigger = useCallback(
    (event: CrossingEvent) => {
      setState((current) => {
        const next = applyCrossingEvent(current, event);
        // Le message est écrit dans la langue d'arrivée : on comprend tout de suite ce qui change.
        const lang = next.lang;
        const description =
          event === "tunnel" ? translate(lang, "event.tunnel.toastDesc") : undefined;
        toast(translate(lang, `event.${event}.toast`), { description, id: `crossing-${event}` });
        return next;
      });
      if (event === "remous") startRemous();
    },
    [startRemous],
  );

  const setTunnel = useCallback((on: boolean) => {
    setState((current) => ({ ...current, tunnel: on }));
    toast(translate(langRef.current, on ? "event.tunnel.toast" : "event.tunnelOff.toast"), {
      id: "crossing-tunnel",
    });
  }, []);

  const setAquatic = useCallback((on: boolean) => {
    setState((current) => ({ ...current, aquatic: on }));
    toast(translate(langRef.current, on ? "event.aquatic-world.toast" : "event.aquaticOff.toast"), {
      id: "crossing-aquatic",
    });
  }, []);

  const setLang = useCallback((lang: Lang) => {
    setState((current) => ({ ...current, lang }));
    toast(translate(lang, lang === "en" ? "event.uk-control.toast" : "event.france-return.toast"), {
      id: "crossing-lang",
    });
  }, []);

  const reset = useCallback(() => setState({ ...DEFAULT_CROSSING_STATE }), []);

  // Réseau : message clair à la coupure et au retour, puis mise à jour des données.
  useEffect(() => {
    const goOffline = () => {
      setOnline(false);
      toast.warning(translate(langRef.current, "network.lost"), {
        id: "network",
        description: translate(langRef.current, "network.lostDesc"),
        duration: 6000,
      });
    };
    const goOnline = () => {
      setOnline(true);
      toast.success(translate(langRef.current, "network.back"), {
        id: "network",
        description: translate(langRef.current, "network.backDesc"),
      });
      void queryClient.invalidateQueries();
    };
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, [queryClient]);

  // Service worker : seulement en production et hors de l'aperçu Lovable (iframe).
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    if (window.self !== window.top) return;
    let cancelled = false;
    void navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then(async (registration) => {
        if (cancelled) return;
        // Les fichiers déjà chargés avant le service worker sont mis en cache tout de suite.
        const urls = [
          window.location.href,
          ...performance
            .getEntriesByType("resource")
            .map((entry) => entry.name)
            .filter((url) => url.startsWith(window.location.origin)),
        ];
        registration.active?.postMessage({ type: "cache-urls", urls });
        // Les pages de la traversée doivent s'ouvrir même si on ne les a jamais visitées.
        await Promise.allSettled([
          router.preloadRoute({ to: "/evenement" }),
          router.preloadRoute({ to: "/evenement/memory" }),
        ]);
        if (!cancelled) setOfflineReady(true);
      })
      .catch(() => {
        // Pas de service worker : l'application marche, simplement pas sans réseau.
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  // Secousses : Android les donne directement, iOS demande l'accord sur un geste.
  const lastMotion = useRef<Motion | null>(null);
  const lastShakeAt = useRef(0);
  const listenToMotion = useCallback(() => {
    const onMotion = (event: DeviceMotionEvent) => {
      const a = event.accelerationIncludingGravity;
      if (!a || a.x === null || a.y === null || a.z === null) return;
      const current = { x: a.x, y: a.y, z: a.z };
      const now = Date.now();
      if (isShake(lastMotion.current, current, lastShakeAt.current, now)) {
        lastShakeAt.current = now;
        foam();
      }
      lastMotion.current = current;
    };
    window.addEventListener("devicemotion", onMotion);
    setShake("on");
    return () => window.removeEventListener("devicemotion", onMotion);
  }, [foam]);

  const stopMotion = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (typeof DeviceMotionEvent === "undefined") {
      setShake("unsupported");
      return;
    }
    const Motion = DeviceMotionEvent as DeviceMotionWithPermission;
    if (typeof Motion.requestPermission === "function") {
      setShake("needs-permission");
      return;
    }
    stopMotion.current = listenToMotion();
    return () => stopMotion.current?.();
  }, [listenToMotion]);

  const enableShake = useCallback(async () => {
    const Motion = DeviceMotionEvent as DeviceMotionWithPermission;
    try {
      const answer = await Motion.requestPermission?.();
      if (answer === "granted" && !stopMotion.current) stopMotion.current = listenToMotion();
    } catch {
      setShake("unsupported");
    }
  }, [listenToMotion]);

  useEffect(() => () => window.clearTimeout(remousTimer.current), []);

  const value = useMemo<CrossingContextValue>(
    () => ({
      ...state,
      t,
      online,
      offlineReady,
      remous,
      shake,
      trigger,
      setTunnel,
      setAquatic,
      setLang,
      reset,
      foam,
      enableShake,
    }),
    [
      state,
      t,
      online,
      offlineReady,
      remous,
      shake,
      trigger,
      setTunnel,
      setAquatic,
      setLang,
      reset,
      foam,
      enableShake,
    ],
  );

  return (
    <CrossingContext.Provider value={value}>
      {state.aquatic ? <AquaticLayer /> : null}
      {children}
      {remous ? <RemousOverlay /> : null}
      {foams.map((id) => (
        <FoamBurst key={id} seed={Math.floor(id)} />
      ))}
    </CrossingContext.Provider>
  );
}

/** Écume plein écran qui remonte du bas vers le haut, puis disparaît. */
function FoamBurst({ seed }: { seed: number }) {
  const bubbles = useMemo(() => makeFoam(FOAM_BUBBLES, seed), [seed]);
  return (
    <div
      aria-hidden="true"
      data-testid="foam-burst"
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
    >
      {bubbles.map((bubble) => (
        <span
          key={bubble.id}
          className="bubble foam-bubble"
          style={
            {
              left: `${bubble.left}%`,
              width: bubble.size,
              height: bubble.size,
              animationDuration: `${bubble.duration}s`,
              animationDelay: `${bubble.delay}s`,
              "--drift": `${bubble.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** Notifications aux couleurs du mode en cours (sombre dans le tunnel). */
export function CrossingToaster() {
  const { tunnel } = useCrossing();
  return <Toaster position="top-center" richColors theme={tunnel ? "dark" : "light"} />;
}
