import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  notFound,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { ArrowLeft, ClipboardList } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useBadgeCheck } from "@/components/badge-celebration";
import { ChoiceChips } from "@/components/choice-chips";
import { Button } from "@/components/ui/button";
import { photoUrlQueryOptions, symptomsQueryOptions } from "@/lib/history-data";
import {
  choiceLabels,
  CROWD_FIELDS,
  NO_SYMPTOM,
  POLLUTIONS,
  PRODUCTS,
  SYMPTOMS,
  toggleChoice,
  validateSymptoms,
} from "@/lib/report";
import { reportQueryOptions, saveSymptoms, type SessionReport } from "@/lib/report-data";
import { formatHHMM } from "@/lib/session";
import { sessionQueryOptions } from "@/lib/session-data";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DESCRIPTION = "Le détail d'une session : spot, durée, réponses au questionnaire et symptômes.";

export const Route = createFileRoute("/_authenticated/historique/$sessionId")({
  head: () => ({
    meta: [
      { title: "Détail de la session — Écume" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Détail de la session — Écume" },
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
      context.queryClient.ensureQueryData(symptomsQueryOptions(params.sessionId)),
    ]);
    if (!session || session.status !== "completed") throw notFound();
  },
  errorComponent: DetailError,
  notFoundComponent: DetailNotFound,
  component: SessionDetailPage,
});

function DetailNotFound() {
  return (
    <div className="px-5 pt-8">
      <h1 className="font-display text-3xl font-extrabold">Session introuvable</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        Cette session n'existe pas, n'est pas terminée ou ne t'appartient pas.
      </p>
      <Button asChild size="xl" className="mt-6">
        <Link to="/historique">Retour à l'historique</Link>
      </Button>
    </div>
  );
}

function DetailError({ reset }: ErrorComponentProps) {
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

const cardClass = "mt-5 rounded-3xl border-2 border-border bg-card p-5";
const cardTitleClass = "font-display text-2xl leading-tight font-extrabold";

function SessionDetailPage() {
  const { sessionId } = Route.useParams();
  const { data: session } = useSuspenseQuery(sessionQueryOptions(sessionId));
  const { data: report } = useSuspenseQuery(reportQueryOptions(sessionId));
  const { data: symptoms } = useSuspenseQuery(symptomsQueryOptions(sessionId));
  if (!session) return <DetailNotFound />;

  const date = new Date(session.started_at).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="px-5 pt-6">
      <Link
        to="/historique"
        className="inline-flex h-14 items-center gap-2 rounded-xl text-lg font-bold text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
      >
        <ArrowLeft className="size-5" aria-hidden="true" />
        Historique
      </Link>

      <div className="bg-ocean mt-2 rounded-3xl px-5 py-6 text-primary-foreground">
        <h1 className="font-display text-3xl leading-tight font-extrabold text-balance">
          {session.spots?.name ?? session.city ?? "Spot inconnu"}
        </h1>
        <p className="mt-1 text-lg text-primary-foreground/90 first-letter:uppercase">{date}</p>
        <p className="mt-4 font-display text-6xl leading-none font-extrabold tabular-nums">
          <span className="sr-only">Durée </span>
          {formatHHMM(session.duration_minutes)}
        </p>
        <p className="mt-2 text-lg font-bold text-primary-foreground/90">
          {time(session.started_at)} → {time(session.ended_at)}
          {session.city ? ` · ${session.city}` : ""}
        </p>
      </div>

      {report ? (
        <ReportAnswers report={report} sessionId={sessionId} />
      ) : (
        <section aria-labelledby="report-title" className={cardClass}>
          <h2 id="report-title" className={cardTitleClass}>
            Questionnaire
          </h2>
          <p className="mt-1 text-lg text-muted-foreground">
            Pas encore rempli pour cette session. Trois écrans, moins de 30 secondes.
          </p>
          <Button asChild variant="buoy" size="xl" className="mt-4">
            <Link
              to="/session/$sessionId/questionnaire"
              params={{ sessionId }}
              search={{ retour: "historique" }}
            >
              <ClipboardList aria-hidden="true" />
              Compléter le questionnaire
            </Link>
          </Button>
        </section>
      )}

      {symptoms ? (
        <section aria-labelledby="symptoms-title" className={cardClass}>
          <h2 id="symptoms-title" className={cardTitleClass}>
            Symptômes
          </h2>
          <TagList labels={choiceLabels(SYMPTOMS, symptoms)} empty="Rien à signaler" />
        </section>
      ) : (
        <SymptomForm sessionId={sessionId} />
      )}
    </div>
  );
}

function TagList({ labels, empty }: { labels: string[]; empty: string }) {
  if (labels.length === 0) return <p className="mt-2 text-lg text-muted-foreground">{empty}</p>;
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {labels.map((label) => (
        <li
          key={label}
          className="rounded-full bg-secondary px-3 py-1.5 text-base font-bold text-secondary-foreground"
        >
          {label}
        </li>
      ))}
    </ul>
  );
}

function ReportAnswers({ report, sessionId }: { report: SessionReport; sessionId: string }) {
  return (
    <section aria-labelledby="report-title" className={cardClass}>
      <h2 id="report-title" className={cardTitleClass}>
        Questionnaire
      </h2>

      <h3 className="mt-4 text-lg font-extrabold">Produits utilisés</h3>
      <TagList labels={choiceLabels(PRODUCTS, report.products)} empty="Non renseigné" />

      <h3 className="mt-5 text-lg font-extrabold">Fréquentation du spot</h3>
      <dl className="mt-2 divide-y-2 divide-border rounded-2xl border-2 border-border">
        {CROWD_FIELDS.map(({ field, label }) => (
          <div
            key={field}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 px-3 py-2.5"
          >
            <dt className="text-base font-bold text-muted-foreground">{label}</dt>
            <dd className="text-lg font-extrabold tabular-nums">{report[field]}</dd>
          </div>
        ))}
      </dl>

      <h3 className="mt-5 text-lg font-extrabold">Pollution visible</h3>
      <TagList labels={choiceLabels(POLLUTIONS, report.pollution)} empty="Non renseigné" />

      {report.photo_url ? <ReportPhoto path={report.photo_url} /> : null}

      {report.comment ? (
        <>
          <h3 className="mt-5 text-lg font-extrabold">Commentaire</h3>
          <p className="mt-1 text-lg whitespace-pre-wrap">{report.comment}</p>
        </>
      ) : null}

      <Button asChild variant="outline" size="xl" className="mt-5 border-2 border-input">
        <Link
          to="/session/$sessionId/questionnaire"
          params={{ sessionId }}
          search={{ retour: "historique" }}
        >
          Modifier mes réponses
        </Link>
      </Button>
    </section>
  );
}

function ReportPhoto({ path }: { path: string }) {
  const { data: url, isError } = useQuery(photoUrlQueryOptions(path));
  return (
    <>
      <h3 className="mt-5 text-lg font-extrabold">Photo</h3>
      {isError ? (
        <p className="mt-1 text-base text-muted-foreground">
          La photo ne peut pas être affichée pour le moment.
        </p>
      ) : (
        <div className="mt-2 aspect-4/3 overflow-hidden rounded-2xl bg-secondary">
          {url ? (
            <img
              src={url}
              alt="Photo prise pendant la session"
              loading="lazy"
              className="size-full object-cover"
            />
          ) : null}
        </div>
      )}
    </>
  );
}

function SymptomForm({ sessionId }: { sessionId: string }) {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<string[]>([]);

  const checkBadges = useBadgeCheck();
  const save = useMutation({
    mutationFn: () => saveSymptoms(sessionId, selected),
    onSuccess: async () => {
      void checkBadges();
      await queryClient.invalidateQueries({ queryKey: ["sessions"] });
      toast.success("Merci, c'est noté.");
    },
    onError: () => {
      toast.error("L'enregistrement a échoué. Réessaie.");
    },
  });

  return (
    <section aria-labelledby="symptoms-title" className={cardClass}>
      <h2 id="symptoms-title" className={cardTitleClass}>
        Symptômes
      </h2>
      <p className="mt-1 text-lg text-muted-foreground">
        Comment tu t'es senti après cette session ?
      </p>
      <div className="mt-4">
        <ChoiceChips
          label="Symptômes depuis la session"
          choices={SYMPTOMS}
          selected={selected}
          onToggle={(value) => setSelected((current) => toggleChoice(current, value, NO_SYMPTOM))}
        />
      </div>
      <Button
        size="xl"
        className="mt-4"
        disabled={validateSymptoms(selected).length > 0 || save.isPending}
        onClick={() => save.mutate()}
      >
        {save.isPending ? "Envoi…" : "Enregistrer mes symptômes"}
      </Button>
    </section>
  );
}
