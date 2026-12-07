import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  useNavigate,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { fieldInputClass, fieldLabelClass } from "@/components/auth-shell";
import { BadgeGrid } from "@/components/badge-grid";
import { PracticePicker } from "@/components/practice-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toPracticeType, type PracticeType } from "@/lib/practice";
import { profileQueryOptions, spotsQueryOptions, updateProfile } from "@/lib/profile-data";
import {
  DISPLAY_NAME_MAX,
  NO_SPOT,
  normalizeDisplayName,
  toFavoriteSpotId,
  validateDisplayName,
} from "@/lib/profile-form";
import { LegalLinks } from "@/components/legal-links";

export const Route = createFileRoute("/_authenticated/profil")({
  head: () => ({
    meta: [
      { title: "Profil — Écume" },
      { name: "description", content: "Ton nom de waterman, ta pratique et ton spot favori." },
      { property: "og:title", content: "Profil — Écume" },
      {
        property: "og:description",
        content: "Ton nom de waterman, ta pratique et ton spot favori.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(profileQueryOptions(context.user.id)),
      context.queryClient.ensureQueryData(spotsQueryOptions()),
    ]);
  },
  errorComponent: ProfilError,
  notFoundComponent: () => <p className="px-5 pt-8 text-lg">Ce profil est introuvable.</p>,
  component: ProfilPage,
});

function ProfilError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="px-5 pt-8">
      <h1 className="font-display text-3xl font-extrabold">Profil indisponible</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        Impossible de charger ton profil pour le moment.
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

function ProfilPage() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: profile } = useSuspenseQuery(profileQueryOptions(user.id));
  const { data: spots } = useSuspenseQuery(spotsQueryOptions());

  const [displayName, setDisplayName] = useState(profile.display_name);
  const [practice, setPractice] = useState<PracticeType>(toPracticeType(profile.practice_type));
  const [spotValue, setSpotValue] = useState(profile.favorite_spot_id ?? NO_SPOT);
  const [signingOut, setSigningOut] = useState(false);

  const nameError = validateDisplayName(displayName);
  const dirty =
    normalizeDisplayName(displayName) !== profile.display_name ||
    practice !== profile.practice_type ||
    toFavoriteSpotId(spotValue) !== profile.favorite_spot_id;

  const save = useMutation({
    mutationFn: () =>
      updateProfile(user.id, {
        display_name: normalizeDisplayName(displayName),
        practice_type: practice,
        favorite_spot_id: toFavoriteSpotId(spotValue),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(profileQueryOptions(user.id).queryKey, updated);
      setDisplayName(updated.display_name);
      toast.success("Profil enregistré");
    },
    onError: () => {
      toast.error("L'enregistrement a échoué. Réessaie.");
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (nameError) return;
    save.mutate();
  }

  async function handleSignOut() {
    setSigningOut(true);
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="px-5 pt-8">
      <h1 className="font-display text-4xl font-extrabold">Profil</h1>
      <p className="mt-1 truncate text-lg text-muted-foreground">{user.email}</p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-6" noValidate>
        <div className="space-y-2">
          <Label htmlFor="display-name" className={fieldLabelClass}>
            Nom du waterman
          </Label>
          <Input
            id="display-name"
            autoComplete="nickname"
            maxLength={DISPLAY_NAME_MAX}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            aria-invalid={nameError !== null}
            aria-describedby={nameError ? "display-name-error" : undefined}
            className={fieldInputClass}
          />
          {nameError ? (
            <p id="display-name-error" className="text-base font-semibold text-destructive">
              {nameError}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <p className={fieldLabelClass}>Type de pratique</p>
          <PracticePicker value={practice} onChange={setPractice} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="favorite-spot" className={fieldLabelClass}>
            Spot favori
          </Label>
          <Select value={spotValue} onValueChange={setSpotValue}>
            <SelectTrigger
              id="favorite-spot"
              className="h-14 rounded-2xl border-2 border-input bg-card px-4 text-lg font-semibold"
            >
              <SelectValue placeholder="Choisir un spot" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_SPOT} className="py-3 text-lg">
                Aucun pour l'instant
              </SelectItem>
              {spots.map((spot) => (
                <SelectItem key={spot.id} value={spot.id} className="py-3 text-lg">
                  {spot.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          type="submit"
          variant="buoy"
          size="xl"
          disabled={!dirty || nameError !== null || save.isPending}
        >
          {save.isPending ? "Enregistrement…" : "Enregistrer"}
        </Button>
      </form>

      <div className="mt-10">
        <BadgeGrid userId={user.id} />
      </div>

      <Button
        type="button"
        variant="outline"
        size="xl"
        className="mt-10 border-2 border-input"
        onClick={handleSignOut}
        disabled={signingOut}
      >
        <LogOut aria-hidden="true" />
        Se déconnecter
      </Button>

      <LegalLinks className="mt-8" />
    </div>
  );
}
