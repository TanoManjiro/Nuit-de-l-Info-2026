/**
 * Memory bilingue de la « Pause en famille » : 16 cartes, 8 paires. Chaque paire associe
 * un mot français à sa traduction anglaise, avec le même dessin pour aider les plus petits.
 * Chaque partie tire une famille au hasard : animaux aquatiques ou sports nautiques.
 * Fonctions pures : tout le jeu tourne sans réseau.
 */

import { seededRandom } from "@/lib/ocean-effects";

export type MemoryPair = { id: string; emoji: string; fr: string; en: string };

export const MEMORY_FAMILIES = {
  animals: [
    { id: "fish", emoji: "🐟", fr: "Poisson", en: "Fish" },
    { id: "crab", emoji: "🦀", fr: "Crabe", en: "Crab" },
    { id: "octopus", emoji: "🐙", fr: "Pieuvre", en: "Octopus" },
    { id: "dolphin", emoji: "🐬", fr: "Dauphin", en: "Dolphin" },
    { id: "whale", emoji: "🐳", fr: "Baleine", en: "Whale" },
    { id: "turtle", emoji: "🐢", fr: "Tortue", en: "Turtle" },
    { id: "shark", emoji: "🦈", fr: "Requin", en: "Shark" },
    { id: "squid", emoji: "🦑", fr: "Calamar", en: "Squid" },
  ],
  sports: [
    { id: "surf", emoji: "🏄", fr: "Surf", en: "Surfing" },
    { id: "diving", emoji: "🤿", fr: "Plongée", en: "Diving" },
    { id: "swimming", emoji: "🏊", fr: "Natation", en: "Swimming" },
    { id: "sailing", emoji: "⛵", fr: "Voile", en: "Sailing" },
    { id: "rowing", emoji: "🚣", fr: "Aviron", en: "Rowing" },
    { id: "waterpolo", emoji: "🤽", fr: "Water-polo", en: "Water polo" },
    { id: "canoe", emoji: "🛶", fr: "Canoë", en: "Canoe" },
    { id: "kitesurf", emoji: "🪁", fr: "Kitesurf", en: "Kitesurfing" },
  ],
} as const satisfies Record<string, readonly MemoryPair[]>;

export type MemoryFamily = keyof typeof MEMORY_FAMILIES;
export const MEMORY_FAMILY_IDS = Object.keys(MEMORY_FAMILIES) as MemoryFamily[];

/** Nombre de paires d'une partie : toutes les familles en ont autant. */
export const MEMORY_PAIR_COUNT = 8;

export function familyPairs(family: MemoryFamily): readonly MemoryPair[] {
  return MEMORY_FAMILIES[family];
}

/** Famille tirée au hasard avec une graine. */
export function pickFamily(seed: number): MemoryFamily {
  const rand = seededRandom(seed);
  return MEMORY_FAMILY_IDS[Math.floor(rand() * MEMORY_FAMILY_IDS.length)] ?? "animals";
}

export type MemoryCard = {
  /** Identifiant unique de la carte dans le paquet. */
  key: string;
  pairId: string;
  side: "fr" | "en";
};

export type MemoryState = {
  family: MemoryFamily;
  deck: MemoryCard[];
  /** Positions des cartes retournées et pas encore appariées (deux au plus). */
  flipped: number[];
  /** Paires trouvées. */
  matched: string[];
  /** Nombre de coups : un coup = deux cartes retournées. */
  moves: number;
};

/** Paquet de 16 cartes mélangé (Fisher-Yates) avec une graine, pour des tests reproductibles. */
export function makeDeck(seed: number, family: MemoryFamily): MemoryCard[] {
  const cards: MemoryCard[] = familyPairs(family).flatMap((pair) => [
    { key: `${pair.id}-fr`, pairId: pair.id, side: "fr" as const },
    { key: `${pair.id}-en`, pairId: pair.id, side: "en" as const },
  ]);
  const rand = seededRandom(seed);
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cards[i], cards[j]] = [cards[j]!, cards[i]!];
  }
  return cards;
}

/** Nouvelle partie ; sans famille imposée, elle est tirée au hasard. */
export function newMemoryGame(seed: number, family: MemoryFamily = pickFamily(seed)): MemoryState {
  return { family, deck: makeDeck(seed, family), flipped: [], matched: [], moves: 0 };
}

export function isFaceUp(state: MemoryState, index: number): boolean {
  const card = state.deck[index];
  if (!card) return false;
  return state.flipped.includes(index) || state.matched.includes(card.pairId);
}

/**
 * Retourne une carte. Sans effet sur une carte déjà visible, hors du paquet, ou quand deux
 * cartes attendent d'être recachées. La deuxième carte compte un coup ; si elle complète la
 * paire, les deux restent visibles.
 */
export function flipCard(state: MemoryState, index: number): MemoryState {
  const card = state.deck[index];
  if (!card || state.flipped.length >= 2 || isFaceUp(state, index)) return state;

  if (state.flipped.length === 0) return { ...state, flipped: [index] };

  const first = state.deck[state.flipped[0]!]!;
  const moves = state.moves + 1;
  if (first.pairId === card.pairId) {
    return { ...state, flipped: [], matched: [...state.matched, card.pairId], moves };
  }
  return { ...state, flipped: [state.flipped[0]!, index], moves };
}

/** Deux cartes différentes sont visibles : il faut les recacher après un court délai. */
export function hasMismatch(state: MemoryState): boolean {
  return state.flipped.length === 2;
}

export function hideMismatch(state: MemoryState): MemoryState {
  return hasMismatch(state) ? { ...state, flipped: [] } : state;
}

export function isWon(state: MemoryState): boolean {
  return state.matched.length === MEMORY_PAIR_COUNT;
}

/** Étoiles selon le nombre de coups : 8 coups est le minimum possible. */
export function memoryStars(moves: number): 1 | 2 | 3 {
  if (moves <= 14) return 3;
  if (moves <= 22) return 2;
  return 1;
}

/** Garde le meilleur score (le moins de coups). */
export function bestMoves(previous: number | null, moves: number): number {
  return previous === null || moves < previous ? moves : previous;
}

export function parseBestMoves(raw: string | null | undefined): number | null {
  const value = Number(raw);
  return raw && Number.isInteger(value) && value >= MEMORY_PAIR_COUNT ? value : null;
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
