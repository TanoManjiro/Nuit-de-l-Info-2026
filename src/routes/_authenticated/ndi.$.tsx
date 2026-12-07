import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useCelebrateBadges } from "@/components/badge-celebration";
import { CyberScreen, NothingHere, useCyberProgress } from "@/components/cyber-shared";
import { Button } from "@/components/ui/button";
import { awardCyberBadge } from "@/lib/badges-data";
import { isFinalSplat } from "@/lib/cyber";

/**
 * /ndi/* (sur le domaine scannavis) : seule l'URL finale de la mission ouvre la page. Le bon chemin n'est pas écrit dans
 * le code (comparaison d'empreinte), toute autre adresse affiche le leurre.
 */
export const Route = createFileRoute("/_authenticated/ndi/$")({
  head: () => ({
    meta: [{ title: "Mission — Écume" }, { name: "robots", content: "noindex" }],
  }),
  component: FinalPage,
});

function FinalPage() {
  const { _splat } = Route.useParams();
  const [status, setStatus] = useState<"checking" | "ok" | "nope">("checking");

  useEffect(() => {
    let cancelled = false;
    setStatus("checking");
    void isFinalSplat(`ndi/${_splat ?? ""}`).then((ok) => {
      if (!cancelled) setStatus(ok ? "ok" : "nope");
    });
    return () => {
      cancelled = true;
    };
  }, [_splat]);

  if (status === "checking") return <CyberScreen>{null}</CyberScreen>;
  if (status === "nope") return <NothingHere />;
  return <MissionComplete />;
}

function MissionComplete() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const celebrate = useCelebrateBadges();
  const { markSolved } = useCyberProgress(user.id);
  const awarded = useRef(false);

  useEffect(() => {
    markSolved("final");
    if (awarded.current) return;
    awarded.current = true;
    void awardCyberBadge(queryClient, user.id)
      .then(celebrate)
      .catch(() => {
        // Le badge sera retenté à la prochaine visite de cette page.
        awarded.current = false;
      });
  }, [celebrate, markSolved, queryClient, user.id]);

  return (
    <CyberScreen>
      <div className="mt-8 rounded-3xl bg-foreground p-6 text-center text-background">
        <p className="font-mono text-sm tracking-widest text-background/70 uppercase">
          accès autorisé
        </p>
        <ShieldCheck className="mx-auto mt-4 size-20 text-buoy" aria-hidden="true" />
        <h1 className="mt-4 font-display text-4xl leading-tight font-extrabold text-balance">
          Mission accomplie
        </h1>
        <p className="mt-3 text-lg text-background/80 text-balance">
          Tu as déjoué le pirate : les relevés de la côte sont de nouveau entre les mains des
          surfeurs.
        </p>
      </div>
      <Button asChild variant="buoy" size="xl" className="mt-6">
        <Link to="/profil">Voir mon badge</Link>
      </Button>
      <Button asChild variant="outline" size="xl" className="mt-3">
        <Link to="/cyberdefis">Retour aux CyberDéfis</Link>
      </Button>
    </CyberScreen>
  );
}
