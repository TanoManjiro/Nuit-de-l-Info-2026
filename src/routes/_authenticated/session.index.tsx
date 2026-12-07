import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  useNavigate,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { ClockArrowUp, LocateFixed, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useBadgeCheck } from "@/components/badge-celebration";
import { SessionFollowUps } from "@/components/session-follow-ups";
import { StreakBanner } from "@/components/streak-banner";
import { SpotSelect } from "@/components/spot-select";
import { Button } from "@/components/ui/button";
import { fieldLabelClass } from "@/components/auth-shell";
import { useGeolocation } from "@/hooks/use-geolocation";
import { withCoffeeLoading } from "@/lib/coffee-loading";
import { profileQueryOptions, spotsQueryOptions } from "@/lib/profile-data";
import { chooseSpotId, formatDistance, formatElapsed, haversineKm, nearestSpot } from "@/lib/session";
import {
  activeSessionQueryOptions,
  startSession,
  stopSession,
  type SessionWithSpot,
} from "@/lib/session-data";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DESCRIPTION = "Lance et arrête ta session : date, heures, durée et spot sont notés pour toi.";

export const Route = createFileRoute("/_authenticated/session/")({
  // ?spot=<id> présélectionne un spot (bouton « Démarrer une session ici »).
  validateSearch: (search: Record<string, unknown>): { spot?: string } => {
    const spot = search["spot"];
    return typeof spot === "string" && UUID.test(spot) ? { spot } : {};
  },
  head: () => ({
    meta: [
      { title: "Session — Écume" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Session — Écume" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(activeSessionQueryOptions(context.user.id)),
      context.queryClient.ensureQueryData(spotsQueryOptions()),
      context.queryClient.ensureQueryData(profileQueryOptions(context.user.id)),
    ]);
  },
  errorComponent: SessionError,
  notFoundComponent: () => <p className="px-5 pt-8 text-lg">Cette page est introuvable.</p>,
  component: SessionPage,
});

function SessionError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="px-5 pt-8">
      <h1 className="font-display text-3xl font-extrabold">Session indisponible</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        Impossible de charger ta session pour le moment.
      </p>
      <Button
        size="xl"
        className="mt-6"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Réessayer
      </Button>
    </div>
  );
}

function SessionPage() {
  const { user } = Route.useRouteContext();
  const { data: active } = useSuspenseQuery(activeSessionQueryOptions(user.id));
  return active ? (
    <ActiveSession session={active} userId={user.id} />
  ) : (
    <StartSession userId={user.id} />
  );
}

const bigRoundButton =
  "mx-auto flex size-56 cursor-pointer items-center justify-center rounded-full font-display text-6xl font-extrabold shadow-lg transition-transform focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background focus-visible:outline-hidden active:scale-95 disabled:cursor-not-allowed disabled:opacity-50";

function StartSession({ userId }: { userId: string }) {
  const search = Route.useSearch();
  const queryClient = useQueryClient();
  const { data: spots } = useSuspenseQuery(spotsQueryOptions());
  const { data: profile } = useSuspenseQuery(profileQueryOptions(userId));
  const geo = useGeolocation();
  const [manualSpotId, setManualSpotId] = useState<string | null>(null);

  const nearest = geo.status === "granted" ? nearestSpot(geo.latitude, geo.longitude, spots) : null;
  const selectedId = chooseSpotId({
    manual: manualSpotId,
    requested: search.spot,
    nearest: nearest?.id,
    favorite: profile.favorite_spot_id,
    available: spots.map((s) => s.id),
  });
  const selected = spots.find((s) => s.id === selectedId) ?? null;

  let hint: string;
  if (geo.status === "pending") {
    hint = "Recherche de ta position…";
  } else if (geo.status === "granted" && nearest) {
    const distance = formatDistance(
      haversineKm(geo.latitude, geo.longitude, nearest.latitude, nearest.longitude),
    );
    hint = `Spot le plus proche : ${nearest.name} (${distance}).`;
  } else if (profile.favorite_spot_id) {
    hint = "Position indisponible : ton spot favori est présélectionné.";
  } else {
    hint = "Position indisponible : choisis ton spot dans la liste.";
  }

  const start = useMutation({
    mutationFn: (spot: Parameters<typeof startSession>[0]) =>
      withCoffeeLoading("Démarrage de ta session…", () => startSession(spot)),
    onSuccess: (session) => {
      queryClient.setQueryData(activeSessionQueryOptions(userId).queryKey, session);
    },
    onError: async () => {
      // Une session est peut-être déjà en cours (autre onglet) : on relit l'état réel.
      await queryClient.invalidateQueries({ queryKey: activeSessionQueryOptions(userId).queryKey });
      toast.error("Impossible de démarrer la session. Réessaie.");
    },
  });

  return (
    <div className="px-5 pt-6">
      <StreakBanner userId={userId} />
      <h1 className="mt-6 font-display text-4xl font-extrabold">Session</h1>
      <p className="mt-1 text-lg text-muted-foreground">Aucune session en cours.</p>

      <div className="mt-6 space-y-2">
        <label htmlFor="session-spot" className={fieldLabelClass}>
          Spot
        </label>
        <SpotSelect
          id="session-spot"
          spots={spots}
          value={selectedId}
          onChange={setManualSpotId}
        />
        <p className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2 text-base font-semibold text-muted-foreground">
          {geo.status === "granted" ? (
            <LocateFixed className="mt-0.5 size-5 text-primary" aria-hidden="true" />
          ) : (
            <MapPin className="mt-0.5 size-5 text-primary" aria-hidden="true" />
          )}
          <span aria-live="polite">{hint}</span>
        </p>
      </div>

      <button
        type="button"
        disabled={!selected || start.isPending}
        onClick={() => {
          if (selected) start.mutate(selected);
        }}
        className={`${bigRoundButton} mt-8 bg-buoy text-buoy-foreground`}
      >
        Start
      </button>
      <p className="mt-4 text-center text-lg font-semibold text-muted-foreground">
        {selected ? `Démarrer à ${selected.name}` : "Choisis un spot pour démarrer"}
      </p>

      <Button asChild variant="outline" size="xl" className="mt-8 border-2 border-input">
        <Link to="/session/manuelle">
          <ClockArrowUp aria-hidden="true" />
          J'ai oublié de lancer l'app
        </Link>
      </Button>

      <SessionFollowUps userId={userId} />
    </div>
  );
}

function ActiveSession({ session, userId }: { session: SessionWithSpot; userId: string }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const checkBadges = useBadgeCheck();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const startedAt = new Date(session.started_at);
  const elapsed = Math.max(0, now - startedAt.getTime());

  const stop = useMutation({
    mutationFn: () => withCoffeeLoading("Enregistrement de ta session…", () => stopSession(session)),
    onSuccess: async (finished) => {
      queryClient.setQueryData(activeSessionQueryOptions(userId).queryKey, null);
      void checkBadges();
      await navigate({
        to: "/session/$sessionId/questionnaire",
        params: { sessionId: finished.id },
      });
      void queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
    onError: async () => {
      await queryClient.invalidateQueries({ queryKey: activeSessionQueryOptions(userId).queryKey });
      toast.error("Impossible d'arrêter la session. Réessaie.");
    },
  });

  return (
    <div className="px-5 pt-6 text-center">
      <StreakBanner userId={userId} />
      <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-buoy px-4 py-1.5 text-lg font-bold text-buoy-foreground">
        <span className="size-3 animate-pulse rounded-full bg-buoy-foreground" aria-hidden="true" />
        Session en cours
      </p>
      <h1 className="mt-4 font-display text-3xl leading-tight font-extrabold text-balance">
        {session.spots?.name ?? session.city ?? "Spot inconnu"}
      </h1>
      <p className="text-lg text-muted-foreground">
        Début à{" "}
        {startedAt.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
      </p>

      <p
        role="timer"
        aria-label="Temps écoulé"
        className="mt-6 font-display text-7xl leading-none font-extrabold tabular-nums"
      >
        {formatElapsed(elapsed)}
      </p>

      <button
        type="button"
        disabled={stop.isPending}
        onClick={() => stop.mutate()}
        className={`${bigRoundButton} mt-10 bg-destructive text-destructive-foreground`}
      >
        Stop
      </button>
      <p className="mt-4 text-lg font-semibold text-muted-foreground">
        Appuie quand tu sors de l'eau.
      </p>

      <SessionFollowUps userId={userId} />
    </div>
  );
}
