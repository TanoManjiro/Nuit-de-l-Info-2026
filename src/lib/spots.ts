/** Trie les spots par nom, le spot favori en premier. Ne modifie pas la liste reçue. */
export function sortSpotsFavoriteFirst<T extends { id: string; name: string }>(
  spots: ReadonlyArray<T>,
  favoriteSpotId: string | null | undefined,
): T[] {
  return [...spots].sort((a, b) => {
    if (a.id === favoriteSpotId && b.id !== favoriteSpotId) return -1;
    if (b.id === favoriteSpotId && a.id !== favoriteSpotId) return 1;
    return a.name.localeCompare(b.name, "fr");
  });
}
