import { CloudOff } from "lucide-react";

import { Button } from "@/components/ui/button";

export function ConditionsError({ onRetry, retrying }: { onRetry: () => void; retrying: boolean }) {
  return (
    <div
      role="alert"
      className="rounded-3xl border-2 border-destructive bg-destructive/10 p-5 text-center"
    >
      <CloudOff className="mx-auto size-10 text-destructive" strokeWidth={2.25} aria-hidden="true" />
      <p className="mt-3 font-display text-2xl font-extrabold">Conditions indisponibles</p>
      <p className="mt-1 text-lg text-foreground">
        Le service de prévisions ne répond pas. Vérifie ta connexion puis réessaie.
      </p>
      <Button size="xl" className="mt-4" onClick={onRetry} disabled={retrying}>
        {retrying ? "Nouvel essai…" : "Réessayer"}
      </Button>
    </div>
  );
}
