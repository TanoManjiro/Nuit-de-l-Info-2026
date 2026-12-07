import { describe, expect, it } from "vitest";

import {
  DISPLAY_NAME_MAX,
  NO_SPOT,
  normalizeDisplayName,
  toFavoriteSpotId,
  validateDisplayName,
} from "@/lib/profile-form";

describe("profile form", () => {
  it("nettoie les espaces du nom", () => {
    expect(normalizeDisplayName("  Kai   Lenny ")).toBe("Kai Lenny");
  });

  it("refuse un nom vide ou trop long", () => {
    expect(validateDisplayName("   ")).not.toBeNull();
    expect(validateDisplayName("a".repeat(DISPLAY_NAME_MAX + 1))).not.toBeNull();
    expect(validateDisplayName("a".repeat(DISPLAY_NAME_MAX))).toBeNull();
    expect(validateDisplayName("Kai")).toBeNull();
  });

  it("convertit « aucun spot » en null", () => {
    expect(toFavoriteSpotId(NO_SPOT)).toBeNull();
    expect(toFavoriteSpotId("abc-123")).toBe("abc-123");
  });
});
