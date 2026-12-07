import { ExternalLink } from "lucide-react";

import {
  SURFRIDER_FIGHTS,
  SURFRIDER_URL,
  SURFRIDER_WATER_URL,
  UNOFFICIAL_NOTICE,
} from "@/lib/landing";

/** Lien externe : nouvel onglet, sans transmettre la page d'origine. */
function OutLink({
  href,
  children,
  variant,
}: {
  href: string;
  children: string;
  variant: "solid" | "ghost";
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={
        variant === "solid"
          ? "inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-buoy px-6 text-lg font-bold text-buoy-foreground transition-colors hover:bg-buoy/90 focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:outline-hidden sm:w-auto"
          : "inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-primary-foreground/60 px-6 text-lg font-bold text-primary-foreground transition-colors hover:bg-primary-foreground/10 focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:outline-hidden sm:w-auto"
      }
    >
      {children}
      <ExternalLink className="size-5" aria-hidden="true" />
      <span className="sr-only">(nouvel onglet)</span>
    </a>
  );
}

/** Qui est Surfrider, ce qu'ils font, pourquoi, et le lien vers leur site. */
export function SurfriderSection() {
  return (
    <section
      id="surfrider"
      aria-labelledby="surfrider-title"
      className="bg-foreground px-5 py-16 text-primary-foreground"
    >
      <div className="mx-auto max-w-5xl">
        <p className="text-sm font-bold tracking-widest text-accent uppercase">Le défi</p>
        <h2
          id="surfrider-title"
          className="mt-2 font-display text-5xl leading-none text-balance sm:text-6xl"
        >
          Qui est Surfrider Foundation Europe&nbsp;?
        </h2>

        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <div className="space-y-4 text-lg leading-relaxed text-primary-foreground/90">
            <p>
              Une association loi 1901 née à <strong className="text-primary-foreground">Biarritz en 1990</strong>,
              quand des surfeurs ont vu leur terrain de jeu pollué et leur santé menacée.
            </p>
            <p>
              Aujourd'hui, elle agit dans une douzaine de pays européens grâce à une cinquantaine de
              groupes locaux de bénévoles.
            </p>
          </div>
          <div className="rounded-3xl bg-primary-foreground/10 p-6">
            <h3 className="font-display text-3xl leading-none">Pourquoi ils le font</h3>
            <p className="mt-3 text-lg leading-relaxed text-primary-foreground/90">
              Pour que chacun puisse profiter d'une eau saine. Surfrider demande que l'eau du
              littoral soit surveillée <strong className="text-primary-foreground">toute l'année</strong>,
              pas seulement l'été. Pour convaincre l'Europe, l'association a besoin de chiffres :
              combien de sessions, combien de temps dans l'eau, ce que les surfeurs y voient.
              C'est exactement ce que tu remplis dans Écume.
            </p>
          </div>
        </div>

        <h3 className="mt-12 font-display text-3xl leading-none">Ce qu'ils font</h3>
        <ul className="mt-4 grid gap-4 md:grid-cols-3">
          {SURFRIDER_FIGHTS.map((fight) => (
            <li key={fight.title} className="rounded-3xl border-2 border-primary-foreground/20 p-5">
              <p className="font-display text-2xl leading-tight text-accent">{fight.title}</p>
              <p className="mt-2 text-base leading-relaxed text-primary-foreground/90">{fight.text}</p>
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <OutLink href={SURFRIDER_URL} variant="solid">
            Découvrir Surfrider
          </OutLink>
          <OutLink href={SURFRIDER_WATER_URL} variant="ghost">
            Leur combat pour l'eau
          </OutLink>
        </div>

        <p className="mt-8 text-sm text-primary-foreground/70">{UNOFFICIAL_NOTICE}</p>
      </div>
    </section>
  );
}
