import { describe, expect, it } from "vitest";

import { sortSpotsFavoriteFirst } from "@/lib/spots";

const spots = [
  { id: "c", name: "Lacanau Océan" },
  { id: "a", name: "Anglet Les Cavaliers" },
  { id: "b", name: "Hossegor La Gravière" },
];

describe("sortSpotsFavoriteFirst", () => {
  it("place le spot favori en premier, les autres par nom", () => {
    expect(sortSpotsFavoriteFirst(spots, "c").map((s) => s.id)).toEqual(["c", "a", "b"]);
  });

  it("trie par nom sans favori", () => {
    expect(sortSpotsFavoriteFirst(spots, null).map((s) => s.id)).toEqual(["a", "b", "c"]);
  });

  it("ne modifie pas la liste d'origine", () => {
    sortSpotsFavoriteFirst(spots, "b");
    expect(spots.map((s) => s.id)).toEqual(["c", "a", "b"]);
  });
});
