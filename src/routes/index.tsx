import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ClipboardList, Timer, Waves } from "lucide-react";
import { useEffect } from "react";

import { BrandMark } from "@/components/brand-mark";
import { OceanEffects } from "@/components/ocean-effects";
import { SurfriderSection } from "@/components/surfrider-section";
import { Button } from "@/components/ui/button";
import { WaveDivider } from "@/components/wave-divider";
import { supabase } from "@/integrations/supabase/client";
import { HOW_STEPS, WHY_FACTS } from "@/lib/landing";
import { LegalLinks } from "@/components/legal-links";

const DESCRIPTION =
  "Houle, chrono et carnet de sessions surf. Après chaque session, signale ce que tu as vu dans l'eau : Surfrider s'en sert pour demander une surveillance toute l'année.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Écume — ton carnet de sessions surf" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Écume — ton carnet de sessions surf" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const STEP_ICONS = [Waves, Timer, ClipboardList] as const;

function Index() {
  const navigate = useNavigate();

  // Un surfeur déjà connecté (ou qui revient du lien de confirmation) va droit dans l'app.
  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) void navigate({ to: "/spots", replace: true });
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <div className="min-h-dvh bg-background">
      <OceanEffects />
      {/* Bandeau d'accroche */}
      <header className="bg-ocean relative text-primary-foreground">
        <div className="mx-auto max-w-5xl px-5 pt-6 pb-20">
          <nav className="flex items-center justify-between gap-4" aria-label="Accueil">
            <Link to="/" className="inline-flex items-center gap-3" aria-label="Écume, accueil">
              <BrandMark onDark className="size-10" />
              <span className="font-display text-4xl leading-none">Écume</span>
            </Link>
            <div className="flex items-center gap-1">
              <Link
                to="/boutique"
                className="inline-flex h-12 items-center rounded-2xl px-4 text-lg font-bold hover:bg-primary-foreground/10 focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:outline-hidden"
              >
                Boutique
              </Link>
              <Link
                to="/auth"
                className="inline-flex h-12 items-center rounded-2xl px-4 text-lg font-bold hover:bg-primary-foreground/10 focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:outline-hidden"
              >
                Se connecter
              </Link>
            </div>
          </nav>

          <div className="mt-12 max-w-2xl">
            <a
              href="#surfrider"
              className="inline-flex items-center rounded-full bg-primary-foreground/15 px-4 py-1.5 text-sm font-bold hover:bg-primary-foreground/25 focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:outline-hidden"
            >
              Défi Surfrider Foundation Europe · Nuit de l'Info
            </a>
            <h1 className="mt-5 font-display text-6xl leading-[0.95] text-balance sm:text-7xl">
              Chaque session compte pour l'océan.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-primary-foreground/90 sm:text-xl">
              Écume, c'est ton carnet de surf : conditions du spot, chrono, historique et badges.
              Après chaque session, prends 30 secondes pour dire ce que tu as vu dans l'eau. Ces
              observations aident Surfrider à obtenir une eau surveillée toute l'année.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild variant="buoy" size="xl" className="sm:w-auto">
                <Link to="/inscription">Créer mon compte</Link>
              </Button>
              <Button
                asChild
                size="xl"
                className="bg-primary-foreground text-foreground hover:bg-primary-foreground/90 sm:w-auto"
              >
                <Link to="/auth">J'ai déjà un compte</Link>
              </Button>
            </div>
          </div>
        </div>
        <WaveDivider />
      </header>

      <main>
        {/* Pourquoi l'app existe */}
        <section aria-labelledby="why-title" className="px-5 py-16">
          <div className="mx-auto max-w-5xl">
            <p className="text-sm font-bold tracking-widest text-primary uppercase">
              Pourquoi Écume
            </p>
            <h2 id="why-title" className="mt-2 font-display text-5xl leading-none text-balance">
              Les surfeurs sont à l'eau toute l'année. La surveillance, non.
            </h2>
            <ul className="mt-8 grid gap-4 md:grid-cols-3">
              {WHY_FACTS.map((fact) => (
                <li key={fact.title} className="rounded-3xl border-2 border-border bg-card p-6">
                  <p className="font-display text-6xl leading-none text-primary">{fact.figure}</p>
                  <p className="mt-3 text-xl font-extrabold">{fact.title}</p>
                  <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                    {fact.text}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Comment ça marche */}
        <section aria-labelledby="how-title" className="bg-secondary px-5 py-16">
          <div className="mx-auto max-w-5xl">
            <p className="text-sm font-bold tracking-widest text-primary uppercase">
              Comment ça marche
            </p>
            <h2 id="how-title" className="mt-2 font-display text-5xl leading-none text-balance">
              Avant, pendant, après ta session
            </h2>
            <ol className="mt-8 grid gap-4 md:grid-cols-3">
              {HOW_STEPS.map((step, index) => {
                const Icon = STEP_ICONS[index] ?? Waves;
                return (
                  <li key={step.title} className="rounded-3xl bg-card p-6">
                    <div className="flex items-center gap-3">
                      <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                        <Icon className="size-6" strokeWidth={2.25} aria-hidden="true" />
                      </span>
                      <span className="font-display text-4xl leading-none text-primary">
                        {index + 1}
                      </span>
                    </div>
                    <p className="mt-4 text-xl font-extrabold">{step.title}</p>
                    <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                      {step.text}
                    </p>
                  </li>
                );
              })}
            </ol>
            <p className="mt-6 text-lg font-semibold">
              <span aria-hidden="true">🔥 </span>
              En prime : des séries de semaines et des badges à débloquer.
            </p>
          </div>
        </section>

        <SurfriderSection />

        {/* Dernier appel */}
        <section aria-labelledby="cta-title" className="px-5 py-16">
          <div className="mx-auto max-w-5xl rounded-3xl bg-ocean p-8 text-primary-foreground sm:p-12">
            <h2 id="cta-title" className="font-display text-5xl leading-none text-balance">
              Ta prochaine session peut faire avancer les choses.
            </h2>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild variant="buoy" size="xl" className="sm:w-auto">
                <Link to="/inscription">Créer mon compte</Link>
              </Button>
              <Button
                asChild
                size="xl"
                className="bg-primary-foreground text-foreground hover:bg-primary-foreground/90 sm:w-auto"
              >
                <Link to="/auth">Se connecter</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <footer className="px-5 pb-10">
        <LegalLinks className="mx-auto max-w-5xl" />
      </footer>
    </div>
  );
}
