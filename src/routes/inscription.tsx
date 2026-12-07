import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { AuthShell, fieldInputClass, fieldLabelClass } from "@/components/auth-shell";
import { PracticePicker } from "@/components/practice-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { authErrorMessage } from "@/lib/auth-errors";
import type { PracticeType } from "@/lib/practice";
import { DISPLAY_NAME_MAX, normalizeDisplayName, validateDisplayName } from "@/lib/profile-form";

const PASSWORD_MIN = 8;

export const Route = createFileRoute("/inscription")({
  head: () => ({
    meta: [
      { title: "Créer mon compte — Écume" },
      {
        name: "description",
        content: "Crée ton compte Écume pour suivre tes sessions et signaler la qualité de l'eau.",
      },
      { property: "og:title", content: "Créer mon compte — Écume" },
      {
        property: "og:description",
        content: "Crée ton compte Écume pour suivre tes sessions et signaler la qualité de l'eau.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SignUpPage,
});

function SignUpPage() {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState("");
  const [practice, setPractice] = useState<PracticeType>("surf");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [ready, setReady] = useState(false);
  const [confirmationSentTo, setConfirmationSentTo] = useState<string | null>(null);

  useEffect(() => {
    setReady(true);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const nameError = validateDisplayName(displayName);
    if (nameError) {
      setError(nameError);
      return;
    }
    if (password.length < PASSWORD_MIN) {
      setError(`Le mot de passe doit faire au moins ${PASSWORD_MIN} caractères.`);
      return;
    }

    setPending(true);
    const cleanEmail = email.trim();
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { display_name: normalizeDisplayName(displayName), practice_type: practice },
      },
    });
    setPending(false);

    if (signUpError) {
      setError(authErrorMessage(signUpError.message));
      return;
    }
    // Avec la confirmation par e-mail, un e-mail déjà inscrit revient sans identité.
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setError(authErrorMessage("already registered"));
      return;
    }
    if (data.session) {
      void navigate({ to: "/spots", replace: true });
      return;
    }
    setConfirmationSentTo(cleanEmail);
  }

  if (confirmationSentTo) {
    return (
      <AuthShell title="Vérifie tes e-mails" subtitle="Plus qu'une étape avant de te jeter à l'eau.">
        <div className="rounded-3xl border-2 border-border bg-card p-6 text-center">
          <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-secondary text-primary">
            <MailCheck className="size-8" strokeWidth={2.25} aria-hidden="true" />
          </span>
          <p className="mt-5 text-lg">
            Un lien de confirmation vient d'être envoyé à{" "}
            <strong className="break-all">{confirmationSentTo}</strong>. Ouvre-le pour activer ton
            compte.
          </p>
        </div>
        <Button asChild size="xl" className="mt-6">
          <Link to="/auth">Aller à la connexion</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Créer mon compte" subtitle="Une minute, et tu es prêt pour ta session.">
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="display-name" className={fieldLabelClass}>
            Nom du waterman
          </Label>
          <Input
            id="display-name"
            autoComplete="nickname"
            maxLength={DISPLAY_NAME_MAX}
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className={fieldInputClass}
          />
        </div>

        <div className="space-y-2">
          <p className={fieldLabelClass}>Type de pratique</p>
          <PracticePicker value={practice} onChange={setPractice} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email" className={fieldLabelClass}>
            E-mail
          </Label>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={fieldInputClass}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className={fieldLabelClass}>
            Mot de passe
          </Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={PASSWORD_MIN}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby="password-hint"
            className={fieldInputClass}
          />
          <p id="password-hint" className="text-base text-muted-foreground">
            {PASSWORD_MIN} caractères minimum.
          </p>
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-2xl border-2 border-destructive bg-destructive/10 px-4 py-3 text-base font-semibold text-destructive"
          >
            {error}
          </p>
        ) : null}

        <Button
          type="submit"
          variant="buoy"
          size="xl"
          disabled={!ready || pending || email.trim() === "" || password === ""}
        >
          {pending ? "Création…" : "Créer mon compte"}
        </Button>
      </form>

      <p className="mt-8 text-center text-lg">
        Déjà inscrit ?{" "}
        <Link to="/auth" className="font-bold text-primary underline underline-offset-4">
          Se connecter
        </Link>
      </p>
    </AuthShell>
  );
}
