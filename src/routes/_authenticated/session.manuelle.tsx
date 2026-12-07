import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  useNavigate,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { fieldInputClass, fieldLabelClass } from "@/components/auth-shell";
import { useBadgeCheck } from "@/components/badge-celebration";
import { SpotSelect } from "@/components/spot-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { profileQueryOptions, spotsQueryOptions } from "@/lib/profile-data";
import {
  chooseSpotId,
  durationMinutes,
  formatHHMM,
  toDatetimeLocal,
  validateManualSession,
} from "@/lib/session";
import { createPastSession } from "@/lib/session-data";
import { withCoffeeLoading } from "@/lib/coffee-loading";

const DESCRIPTION = "Ajoute une session passée en indiquant son début et sa fin.";
const HOUR_MS = 60 * 60 * 1000;

export const Route = createFileRoute("/_authenticated/session/manuelle")({
  head: () => ({
    meta: [
      { title: "Session oubliée — Écume" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Session oubliée — Écume" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(spotsQueryOptions()),
      context.queryClient.ensureQueryData(profileQueryOptions(context.user.id)),
    ]);
  },
  errorComponent: ManualError,
  notFoundComponent: () => <p className="px-5 pt-8 text-lg">Cette page est introuvable.</p>,
  component: ManualSessionPage,
});

function ManualError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="px-5 pt-8">
      <h1 className="font-display text-3xl font-extrabold">Saisie indisponible</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        Impossible de charger cet écran pour le moment.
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

function ManualSessionPage() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: spots } = useSuspenseQuery(spotsQueryOptions());
  const { data: profile } = useSuspenseQuery(profileQueryOptions(user.id));

  const [manualSpotId, setManualSpotId] = useState<string | null>(null);
  const [start, setStart] = useState(() => toDatetimeLocal(Date.now() - 2 * HOUR_MS));
  const [end, setEnd] = useState(() => toDatetimeLocal(Date.now() - HOUR_MS));

  const spotId = chooseSpotId({
    manual: manualSpotId,
    favorite: profile.favorite_spot_id,
    available: spots.map((s) => s.id),
  });
  const spot = spots.find((s) => s.id === spotId) ?? null;
  const error = validateManualSession(start, end, new Date());

  const checkBadges = useBadgeCheck();
  const save = useMutation({
    mutationFn: () => {
      if (!spot) throw new Error("Aucun spot choisi");
      return withCoffeeLoading("Enregistrement de ta session…", () =>
        createPastSession(spot, new Date(start), new Date(end)));
    },
    onSuccess: async (session) => {
      void checkBadges();
      await navigate({
        to: "/session/$sessionId/questionnaire",
        params: { sessionId: session.id },
      });
      void queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
    onError: () => {
      toast.error("L'enregistrement a échoué. Réessaie.");
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (error || !spot) return;
    save.mutate();
  }

  return (
    <div className="px-5 pt-6">
      <Link
        to="/session"
        className="inline-flex h-14 items-center gap-2 rounded-2xl pr-3 text-lg font-bold text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
      >
        <ArrowLeft className="size-6" aria-hidden="true" />
        Retour
      </Link>
      <h1 className="mt-3 font-display text-4xl leading-tight font-extrabold">Session oubliée</h1>
      <p className="mt-1 text-lg text-muted-foreground">
        Indique quand tu étais à l'eau, on calcule la durée.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
        <div className="space-y-2">
          <label htmlFor="manual-spot" className={fieldLabelClass}>
            Spot
          </label>
          <SpotSelect id="manual-spot" spots={spots} value={spotId} onChange={setManualSpotId} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="manual-start" className={fieldLabelClass}>
            Début
          </Label>
          <Input
            id="manual-start"
            type="datetime-local"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className={fieldInputClass}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="manual-end" className={fieldLabelClass}>
            Fin
          </Label>
          <Input
            id="manual-end"
            type="datetime-local"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            aria-invalid={error !== null}
            aria-describedby="manual-status"
            className={fieldInputClass}
          />
        </div>

        <div id="manual-status" aria-live="polite">
          {error ? (
            <p
              role="alert"
              className="rounded-2xl border-2 border-destructive bg-destructive/10 px-4 py-3 text-base font-semibold text-destructive"
            >
              {error}
            </p>
          ) : (
            <p className="rounded-2xl bg-secondary px-4 py-3 text-lg font-bold">
              Durée : {formatHHMM(durationMinutes(start, end))}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="buoy"
          size="xl"
          disabled={error !== null || !spot || save.isPending}
        >
          {save.isPending ? "Enregistrement…" : "Enregistrer la session"}
        </Button>
      </form>
    </div>
  );
}
