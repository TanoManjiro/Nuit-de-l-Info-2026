import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  notFound,
  useNavigate,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { ArrowLeft, Camera, Trash2 } from "lucide-react";
import { useEffect, useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import { useBadgeCheck } from "@/components/badge-celebration";
import { ChoiceChips } from "@/components/choice-chips";
import { LevelPicker } from "@/components/level-picker";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  COMMENT_MAX,
  CROWD_FIELDS,
  NO_POLLUTION,
  NO_PRODUCT,
  POLLUTIONS,
  PRODUCTS,
  reportToValues,
  toggleChoice,
  validateReport,
} from "@/lib/report";
import { PHOTO_MAX_BYTES, reportQueryOptions, saveReport } from "@/lib/report-data";
import { withCoffeeLoading } from "@/lib/coffee-loading";
import { sessionQueryOptions } from "@/lib/session-data";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DESCRIPTION = "Trois écrans, uniquement des boutons : moins de 30 secondes après ta session.";
const STEP_TITLES = [
  "Produits utilisés aujourd'hui",
  "Fréquentation du spot",
  "Pollution visible",
] as const;

export const Route = createFileRoute("/_authenticated/session/$sessionId/questionnaire")({
  // ?retour=historique : ouvert depuis l'historique, on y revient après l'envoi ou « Passer ».
  validateSearch: (search: Record<string, unknown>): { retour?: "historique" } =>
    search["retour"] === "historique" ? { retour: "historique" } : {},
  head: () => ({
    meta: [
      { title: "Questionnaire express — Écume" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Questionnaire express — Écume" },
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
    if (!session || session.status !== "completed") throw notFound();
  },
  errorComponent: QuestionnaireError,
  notFoundComponent: QuestionnaireNotFound,
  component: QuestionnairePage,
});

function QuestionnaireNotFound() {
  return (
    <div className="px-5 pt-8">
      <h1 className="font-display text-3xl font-extrabold">Session introuvable</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        Cette session n'existe pas, n'est pas terminée ou ne t'appartient pas.
      </p>
      <Button asChild size="xl" className="mt-6">
        <Link to="/session">Retour à Session</Link>
      </Button>
    </div>
  );
}

function QuestionnaireError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="px-5 pt-8">
      <h1 className="font-display text-3xl font-extrabold">Questionnaire indisponible</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        Impossible de charger le questionnaire pour le moment.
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

function QuestionnairePage() {
  const { sessionId } = Route.useParams();
  const { retour } = Route.useSearch();
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: session } = useSuspenseQuery(sessionQueryOptions(sessionId));
  const { data: existing } = useSuspenseQuery(reportQueryOptions(sessionId));

  const [step, setStep] = useState(0);
  const [values, setValues] = useState(() => reportToValues(existing));
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!photo) {
      setPhotoPreview(null);
      return;
    }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const checkBadges = useBadgeCheck();
  const save = useMutation({
    mutationFn: () =>
      withCoffeeLoading("Envoi de ton questionnaire…", () => saveReport({
        userId: user.id,
        sessionId,
        values,
        photo,
        existingPhotoPath: existing?.photo_url ?? null,
      })),
    onSuccess: async (report) => {
      queryClient.setQueryData(reportQueryOptions(sessionId).queryKey, report);
      void checkBadges();
      if (retour === "historique") {
        await navigate({ to: "/historique/$sessionId", params: { sessionId } });
        toast.success("Tes réponses sont enregistrées.");
      } else {
        await navigate({ to: "/session/$sessionId/enregistree", params: { sessionId } });
      }
      void queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
    onError: () => {
      toast.error("L'envoi a échoué. Vérifie ta connexion et réessaie.");
    },
  });

  function goTo(next: number) {
    setStep(next);
    window.scrollTo({ top: 0 });
  }

  function handleNext() {
    if (step < 2) {
      goTo(step + 1);
      return;
    }
    const errors = validateReport(values);
    const firstError = errors[0];
    if (firstError) {
      toast.error(firstError);
      return;
    }
    save.mutate();
  }

  function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Choisis une image.");
      return;
    }
    if (file.size > PHOTO_MAX_BYTES) {
      toast.error("Cette photo dépasse 10 Mo.");
      return;
    }
    setPhoto(file);
  }

  const title = STEP_TITLES[step] ?? STEP_TITLES[0];
  const backClass =
    "inline-flex h-14 cursor-pointer items-center gap-2 rounded-2xl pr-3 text-lg font-bold text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-50";
  const backContent = (
    <>
      <ArrowLeft className="size-6" aria-hidden="true" />
      Retour
    </>
  );

  return (
    <div className="px-5 pt-6">
      {/* Flèche de retour : écran précédent du questionnaire, sinon la page d'où l'on vient. */}
      {step > 0 ? (
        <button
          type="button"
          className={backClass}
          onClick={() => goTo(step - 1)}
          disabled={save.isPending}
        >
          {backContent}
        </button>
      ) : retour === "historique" ? (
        <Link to="/historique/$sessionId" params={{ sessionId }} className={backClass}>
          {backContent}
        </Link>
      ) : (
        <Link to="/session" className={backClass}>
          {backContent}
        </Link>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <p className="truncate text-base font-bold text-muted-foreground">
          {session?.spots?.name ?? "Ta session"}
        </p>
        <Button asChild variant="ghost" className="h-14 px-4 text-lg font-bold text-primary">
          {retour === "historique" ? (
            <Link to="/historique/$sessionId" params={{ sessionId }}>
              Passer
            </Link>
          ) : (
            <Link to="/session/$sessionId/enregistree" params={{ sessionId }}>
              Passer
            </Link>
          )}
        </Button>
      </div>

      <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div
          role="progressbar"
          aria-label="Avancement du questionnaire"
          aria-valuemin={1}
          aria-valuemax={3}
          aria-valuenow={step + 1}
          aria-valuetext={`Écran ${step + 1} sur 3`}
          className="h-3 rounded-full bg-secondary"
        >
          <div
            className="h-3 rounded-full bg-primary transition-[width]"
            style={{ width: `${((step + 1) / 3) * 100}%` }}
          />
        </div>
        <span className="font-display text-xl font-extrabold tabular-nums">{step + 1}/3</span>
      </div>

      <h1 className="mt-5 font-display text-3xl leading-tight font-extrabold text-balance">
        {title}
      </h1>

      <div className="mt-5">
        {step === 0 ? (
          <ChoiceChips
            label={title}
            choices={PRODUCTS}
            selected={values.products}
            onToggle={(value) =>
              setValues((v) => ({ ...v, products: toggleChoice(v.products, value, NO_PRODUCT) }))
            }
          />
        ) : null}

        {step === 1 ? (
          <div className="space-y-4">
            {CROWD_FIELDS.map(({ field, label }) => (
              <LevelPicker
                key={field}
                label={label}
                value={values[field]}
                onChange={(level) => setValues((v) => ({ ...v, [field]: level }))}
              />
            ))}
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-5">
            <ChoiceChips
              label={title}
              choices={POLLUTIONS}
              selected={values.pollution}
              onToggle={(value) =>
                setValues((v) => ({
                  ...v,
                  pollution: toggleChoice(v.pollution, value, NO_POLLUTION),
                }))
              }
            />

            <div>
              <p className="text-lg font-bold">
                Photo <span className="font-semibold text-muted-foreground">(facultatif)</span>
              </p>
              {photoPreview ? (
                <div className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border-2 border-border bg-card p-3">
                  <img
                    src={photoPreview}
                    alt="Aperçu de la photo choisie"
                    width={80}
                    height={80}
                    className="size-20 rounded-xl object-cover"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-14 border-2 border-input text-lg font-bold"
                    onClick={() => setPhoto(null)}
                  >
                    <Trash2 aria-hidden="true" />
                    Retirer la photo
                  </Button>
                </div>
              ) : (
                <>
                  <label
                    htmlFor="report-photo"
                    className="mt-2 flex h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-input bg-card text-lg font-bold focus-within:ring-2 focus-within:ring-ring"
                  >
                    <Camera className="size-6 text-primary" aria-hidden="true" />
                    {existing?.photo_url ? "Remplacer la photo" : "Ajouter une photo"}
                  </label>
                  <input
                    id="report-photo"
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={handlePhoto}
                  />
                </>
              )}
            </div>

            <div>
              <label htmlFor="report-comment" className="text-lg font-bold">
                Commentaire{" "}
                <span className="font-semibold text-muted-foreground">(facultatif)</span>
              </label>
              <Textarea
                id="report-comment"
                rows={3}
                maxLength={COMMENT_MAX}
                value={values.comment}
                onChange={(e) => setValues((v) => ({ ...v, comment: e.target.value }))}
                className="mt-2 rounded-2xl border-2 border-input bg-card px-4 py-3 text-lg md:text-lg"
              />
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] gap-3">
        {step > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="xl"
            className="w-auto border-2 border-input px-5"
            onClick={() => goTo(step - 1)}
            disabled={save.isPending}
          >
            Retour
          </Button>
        ) : (
          <span />
        )}
        <Button
          type="button"
          variant="buoy"
          size="xl"
          onClick={handleNext}
          disabled={save.isPending}
        >
          {step < 2 ? "Suivant" : save.isPending ? "Envoi…" : "Terminer"}
        </Button>
      </div>
    </div>
  );
}
