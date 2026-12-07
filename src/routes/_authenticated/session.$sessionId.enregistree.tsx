import { useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  notFound,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { CircleCheckBig, ClipboardList, Heart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { reportQueryOptions } from "@/lib/report-data";
import { formatHHMM } from "@/lib/session";
import { sessionQueryOptions } from "@/lib/session-data";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DESCRIPTION = "Ta session est enregistrée : spot, date, heures et durée.";

export const Route = createFileRoute("/_authenticated/session/$sessionId/enregistree")({
  head: () => ({
    meta: [
      { title: "Session enregistrée — Écume" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Session enregistrée — Écume" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context, params }) => {
    if (!UUID.test(params.sessionId)) throw notFound();
    const [session] = await Promise.all([
      context.queryClient.ensureQueryData(sessionQueryOptions(params.sessionId)),
      context.queryClient.ensureQueryData(reportQueryOptions(params.sessionId)),
    ]);
    if (!session) throw notFound();
  },
  errorComponent: SavedError,
  notFoundComponent: SavedNotFound,
  component: SessionSavedPage,
});

function SavedNotFound() {
  return (
    <div className="px-5 pt-8">
      <h1 className="font-display text-3xl font-extrabold">Session introuvable</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        Cette session n'existe pas ou ne t'appartient pas.
      </p>
      <Button asChild size="xl" className="mt-6">
        <Link to="/session">Retour à Session</Link>
      </Button>
    </div>
  );
}

function SavedError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="px-5 pt-8">
      <h1 className="font-display text-3xl font-extrabold">Session indisponible</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        Impossible d'afficher cette session pour le moment.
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

const time = (value: string | null) =>
  value
    ? new Date(value).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
    : "—";

function SessionSavedPage() {
  const { sessionId } = Route.useParams();
  const { data: session } = useSuspenseQuery(sessionQueryOptions(sessionId));
  const { data: report } = useSuspenseQuery(reportQueryOptions(sessionId));
  if (!session) return <SavedNotFound />;

  const date = new Date(session.started_at).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const duration = formatHHMM(session.duration_minutes);

  return (
    <div className="px-5 pt-8">
      {report ? (
        <div className="bg-ocean rounded-3xl px-5 py-7 text-center text-primary-foreground">
          <Heart className="mx-auto size-12 fill-current text-buoy" aria-hidden="true" />
          <h1 className="mt-3 font-display text-4xl leading-tight font-extrabold">Merci !</h1>
          <p className="mt-1 text-lg text-primary-foreground/90">
            Tes réponses sont enregistrées. Durée de ta session :
          </p>
          <p className="mt-2 font-display text-7xl leading-none font-extrabold tabular-nums">
            {duration}
          </p>
        </div>
      ) : (
        <div className="text-center">
          <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-secondary text-primary">
            <CircleCheckBig className="size-11" strokeWidth={2.25} aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-4xl leading-tight font-extrabold">
            Session enregistrée
          </h1>
          <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-buoy px-4 py-1.5 text-base font-bold text-buoy-foreground">
            <ClipboardList className="size-5" aria-hidden="true" />
            Questionnaire à compléter
          </p>
        </div>
      )}

      <dl className="mt-6 divide-y-2 divide-border rounded-3xl border-2 border-border bg-card">
        {[
          ["Spot", session.spots?.name ?? "—"],
          ["Ville", session.city ?? "—"],
          ["Date", date],
          ["Début", time(session.started_at)],
          ["Fin", time(session.ended_at)],
          ["Durée", duration],
        ].map(([label, value]) => (
          <div
            key={label}
            className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-3 px-4 py-3"
          >
            <dt className="text-base font-bold text-muted-foreground">{label}</dt>
            <dd className="text-right text-lg font-extrabold first-letter:uppercase">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 space-y-3">
        {report ? null : (
          <Button asChild variant="buoy" size="xl">
            <Link to="/session/$sessionId/questionnaire" params={{ sessionId }}>
              Compléter le questionnaire
            </Link>
          </Button>
        )}
        <Button
          asChild
          size="xl"
          {...(report ? { variant: "buoy" as const } : { variant: "outline" as const })}
          className={report ? "" : "border-2 border-input"}
        >
          <Link to="/session">{report ? "Retour à Session" : "Plus tard"}</Link>
        </Button>
      </div>
    </div>
  );
}
