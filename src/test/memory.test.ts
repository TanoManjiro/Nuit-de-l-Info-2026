import { describe, expect, it } from "vitest";

import {
  bestMoves,
  flipCard,
  formatDuration,
  hasMismatch,
  hideMismatch,
  isFaceUp,
  isWon,
  makeDeck,
  familyPairs,
  memoryStars,
  MEMORY_FAMILIES,
  MEMORY_FAMILY_IDS,
  MEMORY_PAIR_COUNT,
  newMemoryGame,
  parseBestMoves,
  pickFamily,
  type MemoryState,
} from "@/lib/memory";

const indexOf = (state: MemoryState, key: string) => state.deck.findIndex((c) => c.key === key);

describe("familles", () => {
  it("propose les animaux aquatiques et les sports nautiques, 8 paires chacune", () => {
    expect(MEMORY_FAMILY_IDS.sort()).toEqual(["animals", "sports"]);
    for (const family of MEMORY_FAMILY_IDS) {
      const pairs = familyPairs(family);
      expect(pairs).toHaveLength(MEMORY_PAIR_COUNT);
      expect(new Set(pairs.map((p) => p.id)).size).toBe(MEMORY_PAIR_COUNT);
    }
  });

  it("tire les deux familles selon la graine", () => {
    const drawn = new Set(Array.from({ length: 40 }, (_, seed) => pickFamily(seed)));
    expect(drawn).toEqual(new Set(["animals", "sports"]));
    expect(pickFamily(5)).toBe(pickFamily(5));
  });

  it("une partie utilise les cartes de sa famille", () => {
    const game = newMemoryGame(1, "sports");
    expect(game.family).toBe("sports");
    const ids = new Set<string>(MEMORY_FAMILIES.sports.map((p) => p.id));
    expect(game.deck.every((card) => ids.has(card.pairId))).toBe(true);
  });
});

describe("makeDeck", () => {
  it("contient 16 cartes : chaque mot en français et en anglais", () => {
    for (const family of MEMORY_FAMILY_IDS) {
      const deck = makeDeck(1, family);
      expect(deck).toHaveLength(16);
      for (const pair of familyPairs(family)) {
        expect(
          deck
            .filter((c) => c.pairId === pair.id)
            .map((c) => c.side)
            .sort(),
        ).toEqual(["en", "fr"]);
      }
    }
  });

  it("mélange de façon reproductible avec une graine", () => {
    expect(makeDeck(42, "animals")).toEqual(makeDeck(42, "animals"));
    expect(makeDeck(42, "animals")).not.toEqual(makeDeck(43, "animals"));
  });
});

describe("flipCard", () => {
  it("garde une paire trouvée visible et compte un coup", () => {
    let state = newMemoryGame(7, "animals");
    state = flipCard(state, indexOf(state, "fish-fr"));
    state = flipCard(state, indexOf(state, "fish-en"));
    expect(state.matched).toEqual(["fish"]);
    expect(state.flipped).toEqual([]);
    expect(state.moves).toBe(1);
    expect(isFaceUp(state, indexOf(state, "fish-en"))).toBe(true);
  });

  it("laisse deux cartes différentes visibles jusqu'à ce qu'on les cache", () => {
    let state = newMemoryGame(7, "animals");
    state = flipCard(state, indexOf(state, "fish-fr"));
    state = flipCard(state, indexOf(state, "crab-en"));
    expect(hasMismatch(state)).toBe(true);
    expect(state.moves).toBe(1);

    // Une troisième carte est ignorée tant que les deux autres sont visibles.
    const blocked = flipCard(state, indexOf(state, "whale-fr"));
    expect(blocked).toBe(state);

    state = hideMismatch(state);
    expect(state.flipped).toEqual([]);
    expect(isFaceUp(state, indexOf(state, "fish-fr"))).toBe(false);
  });

  it("ignore une carte déjà visible ou hors du paquet", () => {
    let state = newMemoryGame(3);
    state = flipCard(state, 0);
    expect(flipCard(state, 0)).toBe(state);
    expect(flipCard(state, 99)).toBe(state);
  });

  it("gagne quand les huit paires sont trouvées", () => {
    let state = newMemoryGame(11, "sports");
    for (const pair of familyPairs("sports")) {
      expect(isWon(state)).toBe(false);
      state = flipCard(state, indexOf(state, `${pair.id}-fr`));
      state = flipCard(state, indexOf(state, `${pair.id}-en`));
    }
    expect(isWon(state)).toBe(true);
    expect(state.moves).toBe(8);
  });
});

describe("scores", () => {
  it("donne des étoiles selon les coups", () => {
    expect(memoryStars(8)).toBe(3);
    expect(memoryStars(14)).toBe(3);
    expect(memoryStars(15)).toBe(2);
    expect(memoryStars(30)).toBe(1);
  });

  it("garde le plus petit nombre de coups", () => {
    expect(bestMoves(null, 20)).toBe(20);
    expect(bestMoves(12, 20)).toBe(12);
    expect(bestMoves(12, 10)).toBe(10);
  });

  it("relit un record valide seulement", () => {
    expect(parseBestMoves("12")).toBe(12);
    expect(parseBestMoves("3")).toBeNull();
    expect(parseBestMoves("abc")).toBeNull();
    expect(parseBestMoves(null)).toBeNull();
  });

  it("formate la durée en minutes:secondes", () => {
    expect(formatDuration(65)).toBe("1:05");
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(-4)).toBe("0:00");
  });
});
