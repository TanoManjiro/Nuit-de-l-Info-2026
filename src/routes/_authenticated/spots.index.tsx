import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { ChevronRight, Star, Waves, Wind } from "lucide-react";

import { useT } from "@/components/crossing-provider";
import { DirectionArrow } from "@/components/direction-arrow";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { degreesToCompass, formatWaveHeight, formatWindSpeed } from "@/lib/conditions";
import { conditionsQueryOptions } from "@/lib/conditions-data";
import { profileQueryOptions, spotsQueryOptions, type Spot } from "@/lib/profile-data";
import { sortSpotsFavoriteFirst } from "@/lib/spots";

const DESCRIPTION = "Houle et vent du moment sur chaque spot, ton spot favori en premier.";

export const Route = createFileRoute("/_authenticated/spots/")({
  head: () => ({
    meta: [
      { title: "Spots — Écume" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Spots — Écume" },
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
  errorComponent: SpotsError,
  notFoundComponent: () => <p className="px-5 pt-8 text-lg">Cette page est introuvable.</p>,
  component: SpotsPage,
});

function SpotsError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  const t = useT();
  return (
    <div className="px-5 pt-8">
      <h1 className="font-display text-3xl font-extrabold">{t("spots.errorTitle")}</h1>
      <p className="mt-2 text-lg text-muted-foreground">{t("spots.errorDesc")}</p>
      <Button
        size="xl"
        className="mt-6"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        {t("common.retry")}
      </Button>
    </div>
  );
}

function SpotsPage() {
  const { user } = Route.useRouteContext();
  const { data: spots } = useSuspenseQuery(spotsQueryOptions());
  const { data: profile } = useSuspenseQuery(profileQueryOptions(user.id));
  const sorted = sortSpotsFavoriteFirst(spots, profile.favorite_spot_id);
  const t = useT();

  return (
    <div className="px-5 pt-8">
      <h1 className="font-display text-4xl font-extrabold">{t("nav.spots")}</h1>
      <p className="mt-1 text-lg text-muted-foreground">{t("spots.subtitle")}</p>

      {sorted.length === 0 ? (
        <p className="mt-8 rounded-3xl border-2 border-dashed border-border bg-card p-6 text-center text-lg">
          {t("spots.empty")}
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {sorted.map((spot) => (
            <li key={spot.id}>
              <SpotCard spot={spot} favorite={spot.id === profile.favorite_spot_id} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SpotCard({ spot, favorite }: { spot: Spot; favorite: boolean }) {
  const conditions = useQuery(conditionsQueryOptions(spot));
  const now = conditions.data?.[0];
  const t = useT();

  return (
    <Link
      to="/spots/$spotId"
      params={{ spotId: spot.id }}
      className="block rounded-3xl border-2 border-border bg-card p-4 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden active:bg-secondary"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          {favorite ? (
            <p className="mb-1 inline-flex items-center gap-1 rounded-full bg-buoy px-2.5 py-0.5 text-sm font-bold text-buoy-foreground">
              <Star className="size-4 fill-current" aria-hidden="true" />
              {t("spots.favorite")}
            </p>
          ) : null}
          <h2 className="font-display text-2xl leading-tight font-extrabold text-balance">
            {spot.name}
          </h2>
          <p className="truncate text-base text-muted-foreground">{spot.city}</p>
        </div>
        <ChevronRight className="size-7 shrink-0 text-primary" aria-hidden="true" />
      </div>

      {conditions.isPending ? (
        <div className="mt-4 grid grid-cols-2 gap-3" aria-busy="true">
          <span className="sr-only">{t("spots.loading")}</span>
          <Skeleton className="h-16 rounded-2xl" />
          <Skeleton className="h-16 rounded-2xl" />
        </div>
      ) : conditions.isError || !now ? (
        <p className="mt-4 rounded-2xl bg-destructive/10 px-4 py-3 text-base font-semibold text-destructive">
          {t("spots.conditionsError")}
        </p>
      ) : (
        <dl className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-secondary px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-sm font-bold text-muted-foreground">
              <Waves className="size-4" aria-hidden="true" />
              {t("spots.swell")}
            </dt>
            <dd className="font-display text-2xl leading-tight font-extrabold">
              {formatWaveHeight(now.waveHeight)}
            </dd>
          </div>
          <div className="rounded-2xl bg-secondary px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-sm font-bold text-muted-foreground">
              <Wind className="size-4" aria-hidden="true" />
              {t("spots.wind")}
              <span className="ml-auto flex items-center gap-1 text-base text-foreground">
                <DirectionArrow degrees={now.windDirection} className="size-4 text-primary" />
                {degreesToCompass(now.windDirection)}
              </span>
            </dt>
            <dd className="font-display text-2xl leading-tight font-extrabold">
              {formatWindSpeed(now.windSpeed)}
            </dd>
          </div>
        </dl>
      )}
    </Link>
  );
}
