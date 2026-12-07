/**
 * Effets décoratifs de la page d'accueil : bulles d'écume qui remontent sur les côtés et
 * planches qui tombent de temps en temps. Tout le hasard passe par un générateur à graine,
 * pour que le rendu serveur et le rendu navigateur des bulles soient identiques.
 */

/** Générateur pseudo-aléatoire à graine (mulberry32) : renvoie des nombres dans [0, 1[. */
export function seededRandom(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (rand: () => number, min: number, max: number) => min + rand() * (max - min);

export type Bubble = {
  id: number;
  /** Position dans la colonne, en %. */
  left: number;
  /** Diamètre en px. */
  size: number;
  /** Durée de la remontée, en s. */
  duration: number;
  /** Délai négatif : la bulle est déjà en route au chargement. */
  delay: number;
  /** Balancement horizontal, en px. */
  drift: number;
};

export const BUBBLE_LIMITS = {
  left: [0, 80],
  size: [6, 22],
  duration: [7, 15],
  drift: [-14, 14],
} as const;

export function makeBubbles(count: number, seed: number): Bubble[] {
  const rand = seededRandom(seed);
  return Array.from({ length: Math.max(0, count) }, (_, id) => {
    const duration = between(rand, ...BUBBLE_LIMITS.duration);
    return {
      id,
      left: between(rand, ...BUBBLE_LIMITS.left),
      size: Math.round(between(rand, ...BUBBLE_LIMITS.size)),
      duration,
      delay: -between(rand, 0, duration),
      drift: between(rand, ...BUBBLE_LIMITS.drift),
    };
  });
}

export const BOARD_KINDS = [
  "surf",
  "longboard",
  "bodyboard",
  "windsurf",
  "paddle",
  "kitesurf",
] as const;
export type BoardKind = (typeof BOARD_KINDS)[number];

/** Les planches tombent uniquement dans les colonnes de bulles, jamais au milieu. */
export const BOARD_SIDES = ["left", "right"] as const;
export type BoardSide = (typeof BOARD_SIDES)[number];

export type FallingBoard = {
  id: number;
  kind: BoardKind;
  /** Colonne de bulles dans laquelle la planche tombe. */
  side: BoardSide;
  /** Durée de la chute, en s. */
  duration: number;
  /** Balancement maximal pendant la chute, en degrés : assez faible pour rester dans la colonne. */
  spin: number;
  scale: number;
};

export const BOARD_LIMITS = {
  duration: [5, 9],
  spin: [-25, 25],
  scale: [0.85, 1],
} as const;

export function makeBoard(rand: () => number, id: number): FallingBoard {
  const kind = BOARD_KINDS[Math.floor(rand() * BOARD_KINDS.length)] ?? "surf";
  return {
    id,
    kind,
    side: rand() < 0.5 ? "left" : "right",
    duration: between(rand, ...BOARD_LIMITS.duration),
    spin: between(rand, ...BOARD_LIMITS.spin),
    scale: between(rand, ...BOARD_LIMITS.scale),
  };
}

/** Attente avant la planche suivante : de temps en temps, pas en continu. */
export const BOARD_DELAY_MS = [6000, 14000] as const;

export function nextBoardDelayMs(rand: () => number): number {
  return Math.round(between(rand, ...BOARD_DELAY_MS));
}

/** Au plus quelques planches à l'écran en même temps. */
export const MAX_BOARDS = 3;

export function addBoard(boards: ReadonlyArray<FallingBoard>, board: FallingBoard): FallingBoard[] {
  return [...boards, board].slice(-MAX_BOARDS);
}

/** Écume de secousse : des bulles sur toute la largeur, qui remontent du bas vers le haut. */
export type FoamBubble = {
  id: number;
  /** Position horizontale sur l'écran, en %. */
  left: number;
  size: number;
  /** Durée de la remontée, en s. */
  duration: number;
  /** Départ échelonné, en s. */
  delay: number;
  drift: number;
};

export const FOAM_LIMITS = {
  left: [0, 96],
  size: [10, 46],
  duration: [1.6, 2.8],
  delay: [0, 0.6],
  drift: [-30, 30],
} as const;

/** Durée maximale d'une écume, pour la retirer de l'écran ensuite. */
export const FOAM_TOTAL_MS = (FOAM_LIMITS.duration[1] + FOAM_LIMITS.delay[1]) * 1000;

export function makeFoam(count: number, seed: number): FoamBubble[] {
  const rand = seededRandom(seed);
  return Array.from({ length: Math.max(0, count) }, (_, id) => ({
    id,
    left: between(rand, ...FOAM_LIMITS.left),
    size: Math.round(between(rand, ...FOAM_LIMITS.size)),
    duration: between(rand, ...FOAM_LIMITS.duration),
    delay: between(rand, ...FOAM_LIMITS.delay),
    drift: between(rand, ...FOAM_LIMITS.drift),
  }));
}

/** Monde aquatique : poissons qui traversent l'écran à différentes hauteurs. */
export const FISH_KINDS = ["clown", "blue", "coral", "puffer", "stripe"] as const;
export type FishKind = (typeof FISH_KINDS)[number];

export type Fish = {
  id: number;
  kind: FishKind;
  /** Hauteur sur l'écran, en %. */
  top: number;
  /** Largeur en px. */
  size: number;
  /** Durée d'une traversée, en s. */
  duration: number;
  /** Délai négatif : le poisson est déjà en route à l'apparition. */
  delay: number;
  /** Sens de nage. */
  direction: "left" | "right";
  /** Ondulation verticale, en px. */
  wiggle: number;
};

export const FISH_LIMITS = {
  top: [8, 82],
  size: [34, 70],
  duration: [11, 22],
  wiggle: [6, 18],
} as const;

export function makeFish(count: number, seed: number): Fish[] {
  const rand = seededRandom(seed);
  return Array.from({ length: Math.max(0, count) }, (_, id) => {
    const duration = between(rand, ...FISH_LIMITS.duration);
    return {
      id,
      kind: FISH_KINDS[Math.floor(rand() * FISH_KINDS.length)] ?? "blue",
      top: between(rand, ...FISH_LIMITS.top),
      size: Math.round(between(rand, ...FISH_LIMITS.size)),
      duration,
      delay: -between(rand, 0, duration),
      direction: rand() < 0.5 ? "left" : "right",
      wiggle: between(rand, ...FISH_LIMITS.wiggle),
    };
  });
}
