import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { ChevronRight, ClipboardList, Droplets, Thermometer } from "lucide-react";
import { useState } from "react";

import { SessionsChart } from "@/components/sessions-chart";
import { Button } from "@/components/ui/button";
import { historyQueryOptions, type HistorySession } from "@/lib/history-data";
import { formatHHMM } from "@/lib/session";
import { mostFrequentSpot, sessionsPerMonth, sessionsThisMonth, totalMinutes } from "@/lib/stats";

const DESCRIPTION = "Tes sessions, ton temps dans l'eau et tes spots, mois après mois.";

export const Route = createFileRoute("/_authenticated/historique/")({
  head: () => ({
    meta: [
      { title: "Historique — Écume" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Historique — Écume" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(historyQueryOptions(context.user.id));
  },
  errorComponent: HistoryError,
  notFoundComponent: () => <p className="px-5 pt-8 text-lg">Cette page est introuvable.</p>,
  component: HistoriquePage,
});

function HistoryError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="px-5 pt-8">
      <h1 className="font-display text-3xl font-extrabold">Historique indisponible</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        Impossible de charger tes sessions pour le moment.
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

const sessionDate = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

function HistoriquePage() {
  const { user } = Route.useRouteContext();
  const { data: sessions } = useSuspenseQuery(historyQueryOptions(user.id));
  const [now] = useState(() => new Date());

  const stats = [
    { label: "Sessions ce mois", value: String(sessionsThisMonth(sessions, now)) },
    { label: "Sessions au total", value: String(sessions.length) },
    { label: "Temps dans l'eau", value: formatHHMM(totalMinutes(sessions)) },
  ];
  const favourite = mostFrequentSpot(sessions);

  return (
    <div className="px-5 pt-8">
      <h1 className="font-display text-4xl leading-tight font-extrabold">Historique</h1>

      <dl className="mt-5 grid grid-cols-2 gap-3">
        {stats.map((stat, index) => (
          <div
            key={stat.label}
            className={
              index === 0
                ? "bg-ocean rounded-3xl p-4 text-primary-foreground"
                : "rounded-3xl border-2 border-border bg-card p-4"
            }
          >
            <dt
              className={
                index === 0
                  ? "text-base font-bold text-primary-foreground/90"
                  : "text-base font-bold text-muted-foreground"
              }
            >
              {stat.label}
            </dt>
            <dd className="mt-1 font-display text-4xl leading-none font-extrabold tabular-nums">
              {stat.value}
            </dd>
          </div>
        ))}
        <div className="min-w-0 rounded-3xl border-2 border-border bg-card p-4">
          <dt className="text-base font-bold text-muted-foreground">Spot le plus fréquenté</dt>
          <dd className="mt-1 font-display text-xl leading-tight font-extrabold text-balance">
            {favourite ?? "—"}
          </dd>
        </div>
      </dl>

      <section
        aria-labelledby="chart-title"
        className="mt-5 rounded-3xl border-2 border-border bg-card p-4"
      >
        <h2 id="chart-title" className="font-display text-2xl font-extrabold">
          Sessions par mois
        </h2>
        <p className="text-base text-muted-foreground">Les 12 derniers mois</p>
        <div className="mt-2">
          <SessionsChart months={sessionsPerMonth(sessions, now)} />
        </div>
      </section>

      <section aria-labelledby="sessions-title" className="mt-8">
        <h2 id="sessions-title" className="font-display text-2xl font-extrabold">
          Mes sessions
        </h2>
        {sessions.length === 0 ? (
          <div className="mt-3 rounded-3xl border-2 border-dashed border-input bg-card p-5 text-center">
            <p className="text-lg font-bold">Pas encore de session.</p>
            <p className="mt-1 text-base text-muted-foreground">
              Lance la première : elle apparaîtra ici avec sa durée et son spot.
            </p>
            <Button asChild variant="buoy" size="xl" className="mt-4">
              <Link to="/session">Démarrer une session</Link>
            </Button>
          </div>
        ) : (
          <ul className="mt-3 space-y-3">
            {sessions.map((session) => (
              <SessionRow key={session.id} session={session} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function SessionRow({ session }: { session: HistorySession }) {
  return (
    <li className="rounded-3xl border-2 border-border bg-card">
      <Link
        to="/historique/$sessionId"
        params={{ sessionId: session.id }}
        className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 rounded-3xl px-4 py-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
      >
        <span className="min-w-0">
          <span className="block truncate text-lg font-extrabold">
            {session.spotName ?? "Spot inconnu"}
          </span>
          <span className="block text-base text-muted-foreground first-letter:uppercase">
            {sessionDate(session.startedAt)}
          </span>
          {session.pollutionReported || session.symptomsReported ? (
            <span className="mt-2 flex flex-wrap gap-2">
              {session.pollutionReported ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-sm font-bold text-secondary-foreground">
                  <Droplets className="size-4" aria-hidden="true" />
                  Pollution signalée
                </span>
              ) : null}
              {session.symptomsReported ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-sm font-bold text-secondary-foreground">
                  <Thermometer className="size-4" aria-hidden="true" />
                  Symptômes
                </span>
              ) : null}
            </span>
          ) : null}
        </span>
        <span className="font-display text-2xl font-extrabold tabular-nums">
          <span className="sr-only">Durée </span>
          {formatHHMM(session.durationMinutes)}
        </span>
        <ChevronRight className="size-6 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
      {session.hasReport ? null : (
        <div className="px-4 pb-4">
          <Link
            to="/session/$sessionId/questionnaire"
            params={{ sessionId: session.id }}
            search={{ retour: "historique" }}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-buoy px-4 text-base font-bold text-buoy-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
          >
            <ClipboardList className="size-5" aria-hidden="true" />
            Questionnaire à compléter
          </Link>
        </div>
      )}
    </li>
  );
}
