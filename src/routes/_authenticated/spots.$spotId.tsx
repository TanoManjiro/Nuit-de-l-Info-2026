import { useQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  notFound,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { ArrowLeft, Play, Video } from "lucide-react";
import type { ReactNode } from "react";

import { ConditionsError } from "@/components/conditions-error";
import { DirectionArrow } from "@/components/direction-arrow";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  degreesToCompass,
  formatPeriod,
  formatSeaLevel,
  formatWaveHeight,
  formatWindSpeed,
  tideTrend,
  type HourlyCondition,
} from "@/lib/conditions";
import { conditionsQueryOptions } from "@/lib/conditions-data";
import { spotsQueryOptions } from "@/lib/profile-data";

export const Route = createFileRoute("/_authenticated/spots/$spotId")({
  loader: async ({ context, params }) => {
    const spots = await context.queryClient.ensureQueryData(spotsQueryOptions());
    const spot = spots.find((s) => s.id === params.spotId);
    if (!spot) throw notFound();
    return { spot };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.spot.name} — Écume` : "Spot — Écume";
    const description = loaderData
      ? `Houle, vent et marée à ${loaderData.spot.name} pour les 12 prochaines heures.`
      : "Houle, vent et marée du spot pour les 12 prochaines heures.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  errorComponent: SpotError,
  notFoundComponent: SpotNotFound,
  component: SpotDetailPage,
});

function BackLink() {
  return (
    <Link
      to="/spots"
      className="inline-flex h-14 items-center gap-2 rounded-2xl pr-3 text-lg font-bold text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
    >
      <ArrowLeft className="size-6" aria-hidden="true" />
      Tous les spots
    </Link>
  );
}

function SpotNotFound() {
  return (
    <div className="px-5 pt-6">
      <BackLink />
      <h1 className="mt-4 font-display text-3xl font-extrabold">Spot introuvable</h1>
      <p className="mt-2 text-lg text-muted-foreground">Ce spot n'existe pas ou a été retiré.</p>
    </div>
  );
}

function SpotError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="px-5 pt-6">
      <BackLink />
      <h1 className="mt-4 font-display text-3xl font-extrabold">Spot indisponible</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        Impossible de charger ce spot pour le moment.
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

function SpotDetailPage() {
  const { spot } = Route.useLoaderData();
  const conditions = useQuery(conditionsQueryOptions(spot));

  return (
    <div className="px-5 pt-6">
      <BackLink />
      <h1 className="mt-3 font-display text-4xl leading-tight font-extrabold text-balance">
        {spot.name}
      </h1>
      <p className="text-lg text-muted-foreground">{spot.city}</p>

      <div className="mt-6">
        {conditions.isPending ? (
          <div aria-busy="true" className="space-y-3">
            <p className="text-lg font-semibold text-muted-foreground">
              Chargement des conditions…
            </p>
            <Skeleton className="h-40 rounded-3xl" />
            <Skeleton className="h-28 rounded-3xl" />
          </div>
        ) : conditions.isError ? (
          <ConditionsError
            onRetry={() => void conditions.refetch()}
            retrying={conditions.isFetching}
          />
        ) : (
          <CurrentConditions hours={conditions.data} />
        )}
      </div>

      <div className="mt-6 space-y-3">
        <Button asChild variant="buoy" size="xl" className="h-16 text-xl">
          <Link to="/session" search={{ spot: spot.id }}>
            <Play className="fill-current" aria-hidden="true" />
            Démarrer une session ici
          </Link>
        </Button>
        {spot.webcam_url ? (
          <Button asChild variant="outline" size="xl" className="border-2 border-input">
            <a href={spot.webcam_url} target="_blank" rel="noopener noreferrer">
              <Video aria-hidden="true" />
              Voir la webcam
            </a>
          </Button>
        ) : null}
      </div>

      {conditions.data ? <HourlyForecast hours={conditions.data} /> : null}
    </div>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm font-bold text-muted-foreground">{label}</dt>
      <dd className="flex items-center gap-1.5 font-display text-2xl leading-tight font-extrabold">
        {children}
      </dd>
    </div>
  );
}

function CurrentConditions({ hours }: { hours: HourlyCondition[] }) {
  const now = hours[0];
  if (!now) return null;
  const trend = tideTrend(hours);

  return (
    <div className="space-y-3">
      <section
        aria-labelledby="swell-title"
        className="bg-ocean rounded-3xl p-5 text-primary-foreground"
      >
        <h2 id="swell-title" className="text-lg font-bold text-primary-foreground/90">
          Houle maintenant
        </h2>
        <p className="font-display text-6xl leading-none font-extrabold">
          {formatWaveHeight(now.waveHeight)}
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <dt className="text-sm font-bold text-primary-foreground/85">Période</dt>
            <dd className="font-display text-2xl font-extrabold">
              {formatPeriod(now.wavePeriod)}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-bold text-primary-foreground/85">Direction</dt>
            <dd className="flex items-center gap-1.5 font-display text-2xl font-extrabold">
              <DirectionArrow degrees={now.waveDirection} className="size-6" />
              {degreesToCompass(now.waveDirection)}
            </dd>
          </div>
        </dl>
      </section>

      <section
        aria-labelledby="wind-title"
        className="rounded-3xl border-2 border-border bg-card p-5"
      >
        <h2 id="wind-title" className="sr-only">
          Vent et marée
        </h2>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-4">
          <Stat label="Vent">{formatWindSpeed(now.windSpeed)}</Stat>
          <Stat label="Direction du vent">
            <DirectionArrow degrees={now.windDirection} className="size-6 text-primary" />
            {degreesToCompass(now.windDirection)}
          </Stat>
          {now.seaLevel !== null ? (
            <>
              <Stat label="Niveau de la mer">{formatSeaLevel(now.seaLevel)}</Stat>
              <Stat label="Marée">
                <span className="capitalize">{trend ?? "—"}</span>
              </Stat>
            </>
          ) : null}
        </dl>
      </section>
    </div>
  );
}

function HourlyForecast({ hours }: { hours: HourlyCondition[] }) {
  const maxHeight = Math.max(0.5, ...hours.map((h) => h.waveHeight ?? 0));

  return (
    <section aria-labelledby="forecast-title" className="mt-8">
      <h2 id="forecast-title" className="font-display text-2xl font-extrabold">
        Les 12 prochaines heures
      </h2>
      <ol className="mt-3 divide-y-2 divide-border rounded-3xl border-2 border-border bg-card">
        {hours.map((hour) => (
          <li
            key={hour.time}
            className="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
          >
            <span className="text-lg font-bold tabular-nums">
              {new Date(hour.time).getHours()} h
            </span>
            <div className="min-w-0">
              <p className="text-lg leading-tight font-extrabold tabular-nums">
                {formatWaveHeight(hour.waveHeight)}
                <span className="ml-2 text-base font-semibold text-muted-foreground">
                  {formatPeriod(hour.wavePeriod)}
                </span>
              </p>
              <div className="mt-1.5 h-2 rounded-full bg-secondary" aria-hidden="true">
                <div
                  className="h-2 rounded-full bg-primary"
                  style={{ width: `${Math.round(((hour.waveHeight ?? 0) / maxHeight) * 100)}%` }}
                />
              </div>
            </div>
            <p className="flex items-center justify-end gap-1.5 text-base font-bold tabular-nums">
              {formatWindSpeed(hour.windSpeed)}
              <DirectionArrow degrees={hour.windDirection} className="size-4 text-primary" />
              <span className="w-7 text-left">{degreesToCompass(hour.windDirection)}</span>
            </p>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-base text-muted-foreground">
        Hauteur et période de la houle, puis vent. Prévisions Open-Meteo, actualisées toutes les 30
        minutes.
      </p>
    </section>
  );
}
