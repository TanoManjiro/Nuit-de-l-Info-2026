import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { AuthShell, fieldInputClass, fieldLabelClass } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { authErrorMessage } from "@/lib/auth-errors";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Connexion — Écume" },
      { name: "description", content: "Connecte-toi à Écume pour retrouver tes sessions." },
      { property: "og:title", content: "Connexion — Écume" },
      { property: "og:description", content: "Connecte-toi à Écume pour retrouver tes sessions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    setReady(true);
    void supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) void navigate({ to: "/spots", replace: true });
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setPending(false);
    if (signInError) {
      setError(authErrorMessage(signInError.message));
      return;
    }
    void navigate({ to: "/spots", replace: true });
  }

  return (
    <AuthShell title="Connexion" subtitle="Content de te revoir à l'eau.">
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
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
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={fieldInputClass}
          />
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
          {pending ? "Connexion…" : "Se connecter"}
        </Button>
      </form>

      <p className="mt-8 text-center text-lg">
        Pas encore de compte ?{" "}
        <Link to="/inscription" className="font-bold text-primary underline underline-offset-4">
          Créer mon compte
        </Link>
      </p>
    </AuthShell>
  );
}
