import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BoardShape, OceanEffects } from "@/components/ocean-effects";
import {
  addBoard,
  BOARD_DELAY_MS,
  BOARD_KINDS,
  BOARD_LIMITS,
  BOARD_SIDES,
  BUBBLE_LIMITS,
  makeBoard,
  makeBubbles,
  MAX_BOARDS,
  nextBoardDelayMs,
  seededRandom,
} from "@/lib/ocean-effects";

const inRange = (value: number, [min, max]: readonly [number, number]) =>
  value >= min && value <= max;

describe("seededRandom", () => {
  it("donne la même suite pour la même graine", () => {
    const a = seededRandom(42);
    const b = seededRandom(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("reste dans [0, 1[", () => {
    const rand = seededRandom(7);
    for (let i = 0; i < 1000; i++) {
      const value = rand();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe("makeBubbles", () => {
  it("est identique d'un rendu à l'autre (serveur puis navigateur)", () => {
    expect(makeBubbles(14, 11)).toEqual(makeBubbles(14, 11));
  });

  it("respecte le nombre demandé et refuse un nombre négatif", () => {
    expect(makeBubbles(14, 1)).toHaveLength(14);
    expect(makeBubbles(-3, 1)).toEqual([]);
  });

  it("garde chaque bulle dans ses bornes, déjà en route au chargement", () => {
    for (const bubble of makeBubbles(300, 5)) {
      expect(inRange(bubble.left, BUBBLE_LIMITS.left)).toBe(true);
      expect(inRange(bubble.size, BUBBLE_LIMITS.size)).toBe(true);
      expect(inRange(bubble.duration, BUBBLE_LIMITS.duration)).toBe(true);
      expect(inRange(bubble.drift, BUBBLE_LIMITS.drift)).toBe(true);
      expect(bubble.delay).toBeLessThanOrEqual(0);
      expect(bubble.delay).toBeGreaterThanOrEqual(-bubble.duration);
    }
  });
});

describe("planches qui tombent", () => {
  it("tire une planche connue, dans ses bornes", () => {
    const rand = seededRandom(3);
    for (let id = 0; id < 300; id++) {
      const board = makeBoard(rand, id);
      expect(BOARD_KINDS).toContain(board.kind);
      expect(BOARD_SIDES).toContain(board.side);
      expect(inRange(board.duration, BOARD_LIMITS.duration)).toBe(true);
      expect(inRange(board.spin, BOARD_LIMITS.spin)).toBe(true);
      expect(inRange(board.scale, BOARD_LIMITS.scale)).toBe(true);
    }
  });

  it("finit par tirer chaque type de planche", () => {
    const rand = seededRandom(9);
    const kinds = new Set(Array.from({ length: 300 }, (_, id) => makeBoard(rand, id).kind));
    expect(kinds.size).toBe(BOARD_KINDS.length);
  });

  it("attend entre deux planches de 6 à 14 secondes", () => {
    const rand = seededRandom(1);
    for (let i = 0; i < 300; i++) {
      expect(inRange(nextBoardDelayMs(rand), BOARD_DELAY_MS)).toBe(true);
    }
  });

  it("n'affiche jamais plus de planches que la limite et garde les plus récentes", () => {
    const rand = seededRandom(4);
    let boards = addBoard([], makeBoard(rand, 1));
    for (let id = 2; id <= 6; id++) boards = addBoard(boards, makeBoard(rand, id));
    expect(boards).toHaveLength(MAX_BOARDS);
    expect(boards.map((b) => b.id)).toEqual([4, 5, 6]);
  });
});

describe("OceanEffects", () => {
  it("est caché aux lecteurs d'écran et affiche deux colonnes de bulles", () => {
    render(<OceanEffects />);
    const layer = screen.getByTestId("ocean-effects");
    expect(layer).toHaveAttribute("aria-hidden", "true");
    expect(layer.className).toContain("pointer-events-none");
    expect(layer.querySelectorAll(".bubble")).toHaveLength(28);
  });

  it("sait dessiner chaque type de planche", () => {
    for (const kind of BOARD_KINDS) {
      const { container, unmount } = render(<BoardShape kind={kind} />);
      expect(container.querySelector(`svg[data-board="${kind}"]`)).not.toBeNull();
      unmount();
    }
  });
});
