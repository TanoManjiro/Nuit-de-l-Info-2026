import { describe, expect, it } from "vitest";

import { LEVELS, isLevel } from "@/lib/levels";

describe("levels", () => {
  it("expose exactement les 4 paliers, dans l'ordre", () => {
    expect(LEVELS).toEqual(["0", "1-5", "6-20", "20+"]);
  });

  it("refuse une valeur hors paliers", () => {
    expect(isLevel("6-20")).toBe(true);
    expect(isLevel("5-10")).toBe(false);
    expect(isLevel(0)).toBe(false);
  });
});
