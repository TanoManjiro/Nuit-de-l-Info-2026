import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

/** Adresse de contact affichée dans les pages légales : À COMPLÉTER par l'équipe. */
export const LEGAL_CONTACT = "cnerbo66@gmail.com, aurelien.verrier2006@gmail.com";

const linkClass = "underline underline-offset-4 hover:text-foreground";

/** Liens vers les mentions légales et la politique de confidentialité. */
export function LegalLinks({ className }: { className?: string }) {
  return (
    <nav
      aria-label="Informations légales"
      className={cn("flex flex-wrap gap-x-5 gap-y-2 text-base text-muted-foreground", className)}
    >
      <Link to="/mentions-legales" className={linkClass}>
        Mentions légales
      </Link>
      <Link to="/confidentialite" className={linkClass}>
        Confidentialité et cookies
      </Link>
    </nav>
  );
}

/** Gabarit commun aux deux pages légales. */
export function LegalLayout({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      <main className="mx-auto max-w-2xl px-5 py-10 text-base leading-relaxed [&_a]:font-bold [&_a]:underline [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-3xl [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        <Link to="/" className="text-lg">
          ← Écume
        </Link>
        <h1 className="mt-6 font-display text-5xl leading-none">{title}</h1>
        {children}
        <p className="mt-10 text-sm text-muted-foreground">Mise à jour : 4 décembre 2026.</p>
      </main>
    </div>
  );
}
