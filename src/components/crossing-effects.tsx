import { useMemo, type CSSProperties } from "react";

import { makeBubbles, makeFish, type FishKind } from "@/lib/ocean-effects";

const FISH_COUNT = 9;

/**
 * Monde aquatique : rayons de lumière, poissons qui traversent l'écran et quelques bulles.
 * Purement décoratif : invisible pour les lecteurs d'écran et ne capte aucun clic.
 */
export function AquaticLayer() {
  const fish = useMemo(() => makeFish(FISH_COUNT, 17), []);
  const bubbles = useMemo(() => makeBubbles(10, 41), []);

  return (
    <div
      aria-hidden="true"
      data-testid="aquatic-layer"
      className="aquatic-layer pointer-events-none fixed inset-0 z-20 overflow-hidden"
    >
      <div className="aquatic-rays" />
      {fish.map((f) => (
        <div
          key={f.id}
          className={`fish-swim ${f.direction === "left" ? "fish-swim-left" : ""}`}
          style={
            {
              top: `${f.top}%`,
              width: f.size,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              "--wiggle": `${f.wiggle}px`,
            } as CSSProperties
          }
        >
          <div className="fish-bob" style={{ animationDelay: `${f.delay / 3}s` }}>
            <FishShape kind={f.kind} />
          </div>
        </div>
      ))}
      {bubbles.map((bubble) => (
        <span
          key={bubble.id}
          className="bubble"
          style={
            {
              left: `${bubble.left}%`,
              width: bubble.size,
              height: bubble.size,
              animationDuration: `${bubble.duration}s`,
              animationDelay: `${bubble.delay}s`,
              "--drift": `${bubble.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

const NAVY = "#1A3047";
const CORAL = "#F07143";
const SKY = "#9DCEEE";
const WHITE = "#FFFFFF";
const YELLOW = "#FFC94A";
const BLUE = "#0273BE";

/** Poissons dessinés à la main, tête vers la droite. */
function FishShape({ kind }: { kind: FishKind }) {
  const common = { viewBox: "0 0 80 50", className: "h-auto w-full drop-shadow-md" };
  const eye = (
    <>
      <circle cx="60" cy="21" r="4" fill={WHITE} />
      <circle cx="61" cy="21" r="2" fill={NAVY} />
    </>
  );
  switch (kind) {
    case "clown":
      return (
        <svg {...common}>
          <path d="M4 10L18 25L4 40Z" fill={CORAL} stroke={NAVY} strokeWidth="2" />
          <ellipse cx="44" cy="25" rx="30" ry="17" fill={CORAL} stroke={NAVY} strokeWidth="2" />
          <path d="M30 9Q26 25 30 41" stroke={WHITE} strokeWidth="6" fill="none" />
          <path d="M52 10Q48 25 52 40" stroke={WHITE} strokeWidth="5" fill="none" />
          {eye}
        </svg>
      );
    case "blue":
      return (
        <svg {...common}>
          <path d="M4 8L20 25L4 42Z" fill={NAVY} />
          <ellipse cx="45" cy="25" rx="30" ry="15" fill={BLUE} stroke={NAVY} strokeWidth="2" />
          <path d="M30 15Q44 22 62 18" stroke={NAVY} strokeWidth="4" fill="none" />
          <path d="M40 10L48 4L52 11Z" fill={YELLOW} />
          {eye}
        </svg>
      );
    case "coral":
      return (
        <svg {...common}>
          <path d="M6 12L20 25L6 38Z" fill={YELLOW} stroke={NAVY} strokeWidth="2" />
          <path d="M18 25Q40 0 74 25Q40 50 18 25Z" fill={YELLOW} stroke={NAVY} strokeWidth="2" />
          <path d="M36 14V36M46 12V38" stroke={CORAL} strokeWidth="3" />
          {eye}
        </svg>
      );
    case "puffer":
      return (
        <svg {...common}>
          <path d="M6 16L20 25L6 34Z" fill={SKY} stroke={NAVY} strokeWidth="2" />
          <circle cx="44" cy="25" r="20" fill={SKY} stroke={NAVY} strokeWidth="2" />
          <path
            d="M44 3V0M30 8L27 5M58 8L61 5M24 25H20M44 47V50M30 42L27 45M58 42L61 45"
            stroke={NAVY}
            strokeWidth="2"
          />
          <circle cx="36" cy="30" r="2" fill={WHITE} />
          <circle cx="44" cy="35" r="2" fill={WHITE} />
          <circle cx="54" cy="21" r="4" fill={WHITE} />
          <circle cx="55" cy="21" r="2" fill={NAVY} />
        </svg>
      );
    case "stripe":
      return (
        <svg {...common}>
          <path d="M4 14L18 25L4 36Z" fill={WHITE} stroke={NAVY} strokeWidth="2" />
          <ellipse cx="44" cy="25" rx="31" ry="12" fill={WHITE} stroke={NAVY} strokeWidth="2" />
          <path d="M18 25H72" stroke={CORAL} strokeWidth="4" />
          <path d="M22 20H68" stroke={SKY} strokeWidth="2" />
          {eye}
        </svg>
      );
  }
}

/** Remous : deux vagues qui traversent le bas de l'écran pendant que tout tremble. */
export function RemousOverlay() {
  return (
    <div
      aria-hidden="true"
      data-testid="remous-overlay"
      className="pointer-events-none fixed inset-0 z-[55] overflow-hidden"
    >
      <svg
        className="remous-wave remous-wave-back"
        viewBox="0 0 1200 200"
        preserveAspectRatio="none"
      >
        <path
          d="M0 90Q150 20 300 90T600 90T900 90T1200 90V200H0Z"
          fill="color-mix(in oklab, var(--primary) 55%, transparent)"
        />
      </svg>
      <svg
        className="remous-wave remous-wave-front"
        viewBox="0 0 1200 200"
        preserveAspectRatio="none"
      >
        <path
          d="M0 110Q150 40 300 110T600 110T900 110T1200 110V200H0Z"
          fill="color-mix(in oklab, var(--accent) 80%, transparent)"
        />
        <path
          d="M0 110Q150 40 300 110T600 110T900 110T1200 110"
          fill="none"
          stroke="white"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray="2 22"
        />
      </svg>
    </div>
  );
}
