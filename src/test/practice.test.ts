import { describe, expect, it } from "vitest";

import { PRACTICE_LABELS, PRACTICE_TYPES, toPracticeType } from "@/lib/practice";

describe("practice types", () => {
  it("liste les 6 pratiques du cahier des charges", () => {
    expect(PRACTICE_TYPES).toEqual(["surf", "bodyboard", "kitesurf", "windsurf", "paddle", "autre"]);
  });

  it("a un libellé pour chaque pratique", () => {
    for (const type of PRACTICE_TYPES) expect(PRACTICE_LABELS[type]).not.toBe("");
  });

  it("retombe sur surf pour une valeur inconnue", () => {
    expect(toPracticeType("kitesurf")).toBe("kitesurf");
    expect(toPracticeType("ski")).toBe("surf");
    expect(toPracticeType(null)).toBe("surf");
  });
});
