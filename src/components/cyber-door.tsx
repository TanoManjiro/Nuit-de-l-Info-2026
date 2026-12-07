import type { CSSProperties } from "react";

import type { Arrow } from "@/lib/cyber";

/** Charnière et rotation de la porte pour chaque flèche : elle s'ouvre du côté choisi. */
const SWING: Record<Arrow, { origin: string; transform: string }> = {
  left: { origin: "left center", transform: "rotateY(-80deg)" },
  right: { origin: "right center", transform: "rotateY(80deg)" },
  up: { origin: "center top", transform: "rotateX(80deg)" },
  down: { origin: "center bottom", transform: "rotateX(-80deg)" },
};

interface Door3DProps {
  /** Flèche en cours d'animation (ou de la porte restée ouverte) ; null : porte fermée. */
  swing: Arrow | null;
  /** Ce qu'on voit derrière la porte quand elle s'ouvre. */
  behind: string | null;
  /** Le verdict : true bonne case, false mauvaise case, null en cours de saisie. */
  good: boolean | null;
}

/** Une porte en CSS 3D : chaque flèche l'entrouvre de son côté, le bon combo la laisse ouverte. */
export function Door3D({ swing, behind, good }: Door3DProps) {
  const pose = swing ? SWING[swing] : null;
  const doorStyle: CSSProperties = {
    transformOrigin: pose?.origin ?? "left center",
    transform: pose?.transform ?? "rotateY(0deg) rotateX(0deg)",
    transformStyle: "preserve-3d",
  };

  return (
    <div className="mx-auto mt-4 w-36" aria-hidden="true">
      <div className="relative h-52 w-36" style={{ perspective: "600px" }}>
        {/* Le passage derrière la porte */}
        <div
          className={`absolute inset-0 flex items-center justify-center rounded-t-[2.5rem] border-4 border-foreground/80 ${
            good === true
              ? "bg-buoy text-buoy-foreground shadow-[0_0_40px_var(--buoy)]"
              : good === false
                ? "bg-destructive/80 text-white"
                : "bg-foreground text-background"
          } transition-colors duration-500`}
        >
          <span className="px-2 text-center font-mono text-2xl font-extrabold break-all">
            {behind ?? "?"}
          </span>
        </div>

        {/* La porte */}
        <div
          className="absolute inset-0 rounded-t-[2.5rem] border-4 border-foreground/80 bg-primary shadow-lg transition-transform duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] motion-reduce:transition-none"
          style={doorStyle}
        >
          <div className="absolute inset-x-4 top-5 h-[38%] rounded-t-[1.75rem] border-2 border-primary-foreground/30" />
          <div className="absolute inset-x-4 bottom-4 h-[38%] rounded-md border-2 border-primary-foreground/30" />
          <div className="absolute top-1/2 right-3 size-4 -translate-y-1/2 rounded-full bg-buoy shadow" />
        </div>
      </div>
      {/* Le seuil */}
      <div className="mx-auto h-2 w-44 -translate-x-4 rounded-full bg-foreground/80" />
    </div>
  );
}
