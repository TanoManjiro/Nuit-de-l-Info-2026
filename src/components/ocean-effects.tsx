import { useEffect, useMemo, useState, type CSSProperties } from "react";

import {
  addBoard,
  makeBoard,
  makeBubbles,
  nextBoardDelayMs,
  seededRandom,
  type BoardKind,
  type BoardSide,
  type Bubble,
  type FallingBoard,
} from "@/lib/ocean-effects";

const BUBBLES_PER_COLUMN = 14;
const FIRST_BOARD_MS = 3000;

/**
 * Décor animé : une colonne de bulles d'écume de chaque côté de l'écran et, de temps en temps,
 * une planche qui tombe. Purement décoratif : invisible pour les lecteurs d'écran, ne capte
 * aucun clic, et désactivé quand l'appareil demande moins d'animations.
 */
export function OceanEffects() {
  const left = useMemo(() => makeBubbles(BUBBLES_PER_COLUMN, 11), []);
  const right = useMemo(() => makeBubbles(BUBBLES_PER_COLUMN, 29), []);
  const [boards, setBoards] = useState<FallingBoard[]>([]);

  // Les planches ne démarrent que dans le navigateur, après l'affichage.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rand = seededRandom(Date.now());
    let id = 0;
    let timer = 0;
    const schedule = (delay: number) => {
      timer = window.setTimeout(() => {
        if (!document.hidden) setBoards((current) => addBoard(current, makeBoard(rand, ++id)));
        schedule(nextBoardDelayMs(rand));
      }, delay);
    };
    schedule(FIRST_BOARD_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      aria-hidden="true"
      data-testid="ocean-effects"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden motion-reduce:hidden"
    >
      {(["left", "right"] as const).map((side) => (
        <BubbleColumn
          key={side}
          side={side}
          bubbles={side === "left" ? left : right}
          boards={boards.filter((board) => board.side === side)}
          onBoardLanded={(id) => setBoards((current) => current.filter((b) => b.id !== id))}
        />
      ))}
    </div>
  );
}

function BubbleColumn({
  side,
  bubbles,
  boards,
  onBoardLanded,
}: {
  side: BoardSide;
  bubbles: Bubble[];
  boards: FallingBoard[];
  onBoardLanded: (id: number) => void;
}) {
  return (
    <div
      data-column={side}
      className={`absolute inset-y-0 w-7 sm:w-16 lg:w-28 ${side === "left" ? "left-0" : "right-0"}`}
    >
      {boards.map((board) => (
        <div
          key={board.id}
          className="board-fall absolute inset-x-0 top-0 flex justify-center"
          style={
            {
              animationDuration: `${board.duration}s`,
              "--spin": `${board.spin}deg`,
              "--board-scale": board.scale,
            } as CSSProperties
          }
          onAnimationEnd={() => onBoardLanded(board.id)}
        >
          <BoardShape kind={board.kind} />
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

// Couleurs de la charte : marine, bleu, corail, ciel, blanc.
const NAVY = "#1A3047";
const BLUE = "#0273BE";
const CORAL = "#F07143";
const SKY = "#9DCEEE";
const WHITE = "#FFFFFF";

/** Planches dessinées à la main, nez vers le haut. */
export function BoardShape({ kind }: { kind: BoardKind }) {
  const common = {
    viewBox: "0 0 60 160",
    // La planche prend la largeur de sa colonne, sans dépasser 56 px.
    className: "h-auto w-full max-w-14 drop-shadow-md",
    "data-board": kind,
  };
  switch (kind) {
    case "surf":
      return (
        <svg {...common}>
          <path d="M30 4C45 40 46 92 40 140Q30 152 20 140C14 92 15 40 30 4Z" fill={CORAL} stroke={WHITE} strokeWidth="2.5" />
          <path d="M30 10V144" stroke={NAVY} strokeWidth="1.5" />
          <path d="M30 128l-4 14h8z" fill={NAVY} />
        </svg>
      );
    case "longboard":
      return (
        <svg {...common}>
          <path d="M30 2C49 18 49 122 43 150Q30 159 17 150C11 122 11 18 30 2Z" fill={SKY} stroke={WHITE} strokeWidth="2.5" />
          <path d="M30 6V152" stroke={BLUE} strokeWidth="2" />
          <path d="M14 40H46" stroke={CORAL} strokeWidth="4" />
        </svg>
      );
    case "bodyboard":
      return (
        <svg {...common}>
          <rect x="10" y="38" width="40" height="84" rx="14" fill={NAVY} stroke={WHITE} strokeWidth="2.5" />
          <path d="M10 104H50" stroke={CORAL} strokeWidth="6" />
          <path d="M18 50H42" stroke={SKY} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "windsurf":
      return (
        <svg {...common}>
          <path d="M31 12L56 92L31 96Z" fill={WHITE} stroke={BLUE} strokeWidth="2" />
          <path d="M31 30L48 82L31 84Z" fill={CORAL} />
          <path d="M30 8V104" stroke={NAVY} strokeWidth="3" strokeLinecap="round" />
          <path d="M30 98C42 106 42 146 37 154Q30 159 23 154C18 146 18 106 30 98Z" fill={BLUE} stroke={WHITE} strokeWidth="2" />
        </svg>
      );
    case "paddle":
      return (
        <svg {...common}>
          <path d="M30 6C48 24 48 124 42 150Q30 158 18 150C12 124 12 24 30 6Z" fill={BLUE} stroke={WHITE} strokeWidth="2.5" />
          <path d="M22 70H38V96H22Z" fill={SKY} opacity="0.8" />
          <path d="M52 14L8 120" stroke={NAVY} strokeWidth="3" strokeLinecap="round" />
          <path d="M8 120l-3 18 10-14z" fill={CORAL} />
        </svg>
      );
    case "kitesurf":
      return (
        <svg {...common}>
          <rect x="15" y="24" width="30" height="112" rx="15" fill={CORAL} stroke={WHITE} strokeWidth="2.5" />
          <rect x="21" y="46" width="18" height="8" rx="4" fill={NAVY} />
          <rect x="21" y="106" width="18" height="8" rx="4" fill={NAVY} />
          <path d="M30 28V132" stroke={WHITE} strokeWidth="1.5" strokeDasharray="4 4" />
        </svg>
      );
  }
}
