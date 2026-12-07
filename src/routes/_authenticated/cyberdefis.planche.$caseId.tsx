import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

import { BackButton, CyberScreen, NothingHere, useCyberProgress } from "@/components/cyber-shared";
import {
  BRUTEFORCE_CELL_VALUE,
  DOOR_BAD_CELL,
  KONAMI_WITHOUT_BA,
  findCell,
  revealNwq,
  type Arrow,
} from "@/lib/cyber";

export const Route = createFileRoute("/_authenticated/cyberdefis/planche/$caseId")({
  head: () => ({
    meta: [{ title: "planche — Écume" }, { name: "robots", content: "noindex" }],
  }),
  component: CasePage,
});

function CasePage() {
  const { caseId } = Route.useParams();
  const cell = findCell(caseId);

  switch (cell?.kind) {
    case "text":
      return <Reveal label={cell.label} value={cell.text ?? ""} />;
    case "bruteforce":
      return <Reveal label={cell.label} value={BRUTEFORCE_CELL_VALUE} />;
    case "konami":
      return <KonamiCombo label={cell.label} />;
    case "nwq":
      return <NwqCell label={cell.label} />;
    case "surf":
      return <WrongDoor />;
    default:
      // Leurres, cases liens ouvertes à la main et cases inconnues.
      return <NothingHere />;
  }
}

function Reveal({ label, value }: { label: string; value: string }) {
  return (
    <CyberScreen>
      <p className="font-mono text-sm font-bold tracking-widest text-primary uppercase">{label}</p>
      <div className="mt-6 rounded-3xl bg-foreground p-8 text-center">
        <p
          className={`font-mono font-extrabold text-background ${
            value.length > 6
              ? "text-2xl leading-snug [overflow-wrap:anywhere]"
              : "text-5xl tracking-[0.3em]"
          }`}
        >
          {value}
        </p>
      </div>
      <BackButton />
    </CyberScreen>
  );
}

const ICONS: Record<Arrow, typeof ArrowUp> = {
  up: ArrowUp,
  down: ArrowDown,
  left: ArrowLeft,
  right: ArrowRight,
};

function KonamiCombo({ label }: { label: string }) {
  return (
    <CyberScreen>
      <p className="font-mono text-sm font-bold tracking-widest text-primary uppercase">{label}</p>
      <h1 className="mt-1 font-display text-3xl font-extrabold">Le combo</h1>
      <ol
        aria-label="Haut, haut, bas, bas, gauche, droite, gauche, droite"
        className="mt-6 grid grid-cols-4 gap-2"
      >
        {KONAMI_WITHOUT_BA.map((arrow, i) => {
          const Icon = ICONS[arrow];
          return (
            <li
              key={i}
              className="flex aspect-square items-center justify-center rounded-2xl bg-foreground text-background"
            >
              <Icon className="size-8" aria-hidden="true" />
            </li>
          );
        })}
      </ol>
      <BackButton />
    </CyberScreen>
  );
}

/** Le début de l'URL, lisible seulement une fois la porte ouverte. */
function NwqCell({ label }: { label: string }) {
  const { user } = Route.useRouteContext();
  const { progress } = useCyberProgress(user.id);
  const [value, setValue] = useState<string | null>(null);

  useEffect(() => {
    if (!progress.enigme3) return;
    let cancelled = false;
    void revealNwq(KONAMI_WITHOUT_BA).then((text) => {
      if (!cancelled) setValue(text);
    });
    return () => {
      cancelled = true;
    };
  }, [progress.enigme3]);

  if (!progress.enigme3) return <NothingHere />;
  if (!value) return <CyberScreen>{null}</CyberScreen>;
  return <Reveal label={label} value={value} />;
}

function WrongDoor() {
  return (
    <CyberScreen>
      <div className="mt-16 rounded-3xl border-2 border-destructive bg-destructive/10 p-8 text-center">
        <p className="font-mono text-3xl">{DOOR_BAD_CELL}</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold">Mauvaise porte</h1>
        <p className="mt-2 text-lg text-muted-foreground">
          La porte t'a envoyé ici parce que le combo était faux.
        </p>
      </div>
      <BackButton />
    </CyberScreen>
  );
}
