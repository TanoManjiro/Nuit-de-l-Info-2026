import { useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  redirect,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { Download } from "lucide-react";
import { lazy, Suspense } from "react";

import { CountChart, MonthlyChart } from "@/components/admin-charts";
import { fieldInputClass, fieldLabelClass } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { adminSessionsQueryOptions, isAdminQueryOptions } from "@/lib/admin-data";
import {
  activeSurfers,
  countByCode,
  filterSessions,
  formatPercent,
  monthlySessions,
  pollutionRate,
  spotStats,
  symptomRate,
  type AdminFilters,
  type PollutionLevel,
} from "@/lib/adminStats";
import { buildSessionsCsv } from "@/lib/csv";
import { downloadBlob } from "@/lib/download";
import { parisDateKey } from "@/lib/paris-time";
import { isPracticeType, PRACTICE_LABELS, PRACTICE_TYPES } from "@/lib/practice";
import { spotsQueryOptions } from "@/lib/profile-data";
import { NO_POLLUTION, NO_SYMPTOM, POLLUTIONS, SYMPTOMS } from "@/lib/report";
import { formatHHMM } from "@/lib/session";
import { totalMinutes } from "@/lib/stats";

// Leaflet a besoin du navigateur dès son import : la carte est chargée à part.
const AdminMap = lazy(() => import("@/components/admin-map"));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ALL = "tous";
const DESCRIPTION =
  "Espace Surfrider : sessions, exposition, pollutions et symptômes signalés par les surfeurs.";

interface AdminSearch {
  du?: string;
  au?: string;
  spot?: string;
  pratique?: string;
}

export const Route = createFileRoute("/_authenticated/admin")({
  // Filtres dans l'adresse : ?du=2026-01-01&au=2026-05-31&spot=<id>&pratique=surf
  validateSearch: (search: Record<string, unknown>): AdminSearch => {
    const out: AdminSearch = {};
    const { du, au, spot, pratique } = {
      du: search["du"],
      au: search["au"],
      spot: search["spot"],
      pratique: search["pratique"],
    };
    if (typeof du === "string" && DAY.test(du)) out.du = du;
    if (typeof au === "string" && DAY.test(au)) out.au = au;
    if (typeof spot === "string" && UUID.test(spot)) out.spot = spot;
    if (isPracticeType(pratique)) out.pratique = pratique;
    return out;
  },
  head: () => ({
    meta: [
      { title: "Surfrider — Écume" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Surfrider — Écume" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  // Réservé aux admins. La redirection n'est qu'un confort : sans le rôle, la base ne renvoie
  // de toute façon que les lignes du surfeur connecté.
  beforeLoad: async ({ context }) => {
    const isAdmin = await context.queryClient.ensureQueryData(isAdminQueryOptions(context.user.id));
    if (!isAdmin) throw redirect({ to: "/spots" });
  },
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(adminSessionsQueryOptions()),
      context.queryClient.ensureQueryData(spotsQueryOptions()),
    ]);
  },
  errorComponent: AdminError,
  notFoundComponent: () => <p className="px-5 pt-8 text-lg">Cette page est introuvable.</p>,
  component: AdminPage,
});

function AdminError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="px-5 pt-8">
      <h1 className="font-display text-3xl font-extrabold">Données indisponibles</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        Impossible de charger les données pour le moment.
      </p>
      <Button
        size="xl"
        className="mt-6 sm:w-auto"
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

const cardClass = "min-w-0 rounded-3xl border-2 border-border bg-card p-5";
const cardTitleClass = "font-display text-2xl leading-tight font-extrabold";
const selectTriggerClass = "h-14 w-full rounded-2xl border-2 border-input bg-card px-4 text-lg font-bold";

const LEGEND: ReadonlyArray<{ level: PollutionLevel; label: string; swatch: string }> = [
  { level: "low", label: "Moins de 15 %", swatch: "bg-pollution-low" },
  { level: "mid", label: "15 à 40 %", swatch: "bg-pollution-mid" },
  { level: "high", label: "Plus de 40 %", swatch: "bg-pollution-high" },
  { level: "none", label: "Aucune session", swatch: "bg-pollution-none" },
];

function AdminPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: allSessions } = useSuspenseQuery(adminSessionsQueryOptions());
  const { data: spots } = useSuspenseQuery(spotsQueryOptions());

  const filters: AdminFilters = {
    ...(search.du ? { from: search.du } : {}),
    ...(search.au ? { to: search.au } : {}),
    ...(search.spot ? { spotId: search.spot } : {}),
    ...(search.pratique ? { practice: search.pratique } : {}),
  };
  const sessions = filterSessions(allSessions, filters);
  const hasFilters = Object.keys(search).length > 0;
  const invalidPeriod = Boolean(search.du && search.au && search.du > search.au);

  function setFilter(key: keyof AdminSearch, value: string) {
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next = { ...prev };
        if (value === "" || value === ALL) delete next[key];
        else next[key] = value;
        return next;
      },
    });
  }

  function exportCsv() {
    const blob = new Blob([buildSessionsCsv(sessions)], { type: "text/csv;charset=utf-8" });
    downloadBlob(blob, `ecume-sessions-${parisDateKey(new Date())}.csv`);
  }

  const count = sessions.length;
  const indicators = [
    { label: "Sessions", value: String(count) },
    { label: "Surfeurs actifs", value: String(activeSurfers(sessions)) },
    { label: "Temps d'exposition", value: formatHHMM(totalMinutes(sessions)), hint: "hh:mm" },
    {
      label: "Pollution signalée",
      value: count > 0 ? formatPercent(pollutionRate(sessions)) : "—",
      hint: "des sessions",
    },
    {
      label: "Suivies de symptômes",
      value: count > 0 ? formatPercent(symptomRate(sessions)) : "—",
      hint: "des sessions",
    },
  ];
  const bySpot = spotStats(sessions, spots);

  return (
    <div className="px-5 pt-8">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0">
          <h1 className="font-display text-4xl leading-tight font-extrabold">Surfrider</h1>
          <p className="mt-1 text-lg text-muted-foreground">
            Les sessions terminées de tous les surfeurs, toute l'année.
          </p>
        </div>
        <Button variant="buoy" size="xl" className="sm:w-auto" disabled={count === 0} onClick={exportCsv}>
          <Download aria-hidden="true" />
          Exporter en CSV
        </Button>
      </div>

      <section aria-labelledby="filters-title" className={`mt-6 ${cardClass}`}>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <h2 id="filters-title" className={cardTitleClass}>
            Filtres
          </h2>
          {hasFilters ? (
            <Button
              variant="ghost"
              className="h-14 px-4 text-lg font-bold text-primary"
              onClick={() => void navigate({ to: ".", replace: true, search: {} })}
            >
              Tout afficher
            </Button>
          ) : null}
        </div>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="grid gap-1.5">
            <label htmlFor="filter-from" className={fieldLabelClass}>
              Du
            </label>
            <Input
              id="filter-from"
              type="date"
              className={fieldInputClass}
              value={search.du ?? ""}
              {...(search.au ? { max: search.au } : {})}
              onChange={(event) => setFilter("du", event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="filter-to" className={fieldLabelClass}>
              Au
            </label>
            <Input
              id="filter-to"
              type="date"
              className={fieldInputClass}
              value={search.au ?? ""}
              {...(search.du ? { min: search.du } : {})}
              onChange={(event) => setFilter("au", event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="filter-spot" className={fieldLabelClass}>
              Spot
            </label>
            <Select value={search.spot ?? ALL} onValueChange={(value) => setFilter("spot", value)}>
              <SelectTrigger id="filter-spot" className={selectTriggerClass}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL} className="py-3 text-lg">
                  Tous les spots
                </SelectItem>
                {spots.map((spot) => (
                  <SelectItem key={spot.id} value={spot.id} className="py-3 text-lg">
                    {spot.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="filter-practice" className={fieldLabelClass}>
              Type de pratique
            </label>
            <Select
              value={search.pratique ?? ALL}
              onValueChange={(value) => setFilter("pratique", value)}
            >
              <SelectTrigger id="filter-practice" className={selectTriggerClass}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL} className="py-3 text-lg">
                  Toutes les pratiques
                </SelectItem>
                {PRACTICE_TYPES.map((practice) => (
                  <SelectItem key={practice} value={practice} className="py-3 text-lg">
                    {PRACTICE_LABELS[practice]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {invalidPeriod ? (
          <p role="alert" className="mt-3 text-base font-bold text-destructive">
            La date de fin est avant la date de début : aucune session ne peut correspondre.
          </p>
        ) : null}
      </section>

      <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {indicators.map((indicator, index) => (
          <div
            key={indicator.label}
            className={
              index === 0
                ? "bg-ocean col-span-2 rounded-3xl p-4 text-primary-foreground lg:col-span-1"
                : "min-w-0 rounded-3xl border-2 border-border bg-card p-4"
            }
          >
            <dt
              className={
                index === 0
                  ? "text-base font-bold text-primary-foreground/90"
                  : "text-base font-bold text-muted-foreground"
              }
            >
              {indicator.label}
            </dt>
            <dd className="mt-1 font-display text-4xl leading-none font-extrabold tabular-nums">
              {indicator.value}
            </dd>
            {indicator.hint ? (
              <p className="mt-1 text-sm font-semibold text-muted-foreground">{indicator.hint}</p>
            ) : null}
          </div>
        ))}
      </dl>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section aria-labelledby="monthly-title" className={`lg:col-span-2 ${cardClass}`}>
          <h2 id="monthly-title" className={cardTitleClass}>
            Sessions par mois
          </h2>
          <p className="text-base text-muted-foreground">
            D'octobre à mai, les eaux de baignade ne sont pas surveillées officiellement.
          </p>
          <div className="mt-2">
            <MonthlyChart months={monthlySessions(sessions)} />
          </div>
        </section>

        <section aria-labelledby="symptoms-title" className={cardClass}>
          <h2 id="symptoms-title" className={cardTitleClass}>
            Répartition des symptômes
          </h2>
          <p className="text-base text-muted-foreground">Nombre de sessions par symptôme déclaré</p>
          <div className="mt-3">
            <CountChart rows={countByCode(sessions.map((s) => s.symptoms), SYMPTOMS, NO_SYMPTOM)} />
          </div>
        </section>

        <section aria-labelledby="pollutions-title" className={cardClass}>
          <h2 id="pollutions-title" className={cardTitleClass}>
            Pollutions les plus signalées
          </h2>
          <p className="text-base text-muted-foreground">Nombre de sessions par pollution</p>
          <div className="mt-3">
            <CountChart
              rows={countByCode(sessions.map((s) => s.report?.pollution), POLLUTIONS, NO_POLLUTION)}
            />
          </div>
        </section>

        <section aria-labelledby="map-title" className={`lg:col-span-2 ${cardClass}`}>
          <h2 id="map-title" className={cardTitleClass}>
            Carte des spots
          </h2>
          <p className="text-base text-muted-foreground">
            Taille du cercle : nombre de sessions. Couleur : part des sessions avec pollution
            signalée.
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-base font-bold">
            {LEGEND.map((item) => (
              <li key={item.level} className="flex items-center gap-2">
                <span className={`size-4 rounded-full ${item.swatch}`} aria-hidden="true" />
                {item.label}
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <Suspense fallback={<div className="h-80 rounded-2xl bg-secondary lg:h-[28rem]" />}>
              <AdminMap spots={bySpot} />
            </Suspense>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-base">
              <caption className="sr-only">Sessions et pollution signalée par spot</caption>
              <thead>
                <tr className="border-b-2 border-border text-muted-foreground">
                  <th scope="col" className="py-2 pr-3 font-bold">
                    Spot
                  </th>
                  <th scope="col" className="py-2 pr-3 text-right font-bold">
                    Sessions
                  </th>
                  <th scope="col" className="py-2 text-right font-bold">
                    Pollution
                  </th>
                </tr>
              </thead>
              <tbody>
                {bySpot.map((spot) => (
                  <tr key={spot.spotId} className="border-b border-border last:border-0">
                    <th scope="row" className="py-2 pr-3 font-bold">
                      {spot.name}
                    </th>
                    <td className="py-2 pr-3 text-right font-extrabold tabular-nums">
                      {spot.count}
                    </td>
                    <td className="py-2 text-right font-extrabold tabular-nums">
                      {spot.count > 0 ? formatPercent(spot.pollutionRate) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
