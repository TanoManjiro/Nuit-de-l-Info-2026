export const DISPLAY_NAME_MAX = 40;

/** Valeur du sélecteur quand aucun spot favori n'est choisi. */
export const NO_SPOT = "none";

/** Retire les espaces en trop autour et à l'intérieur du nom. */
export function normalizeDisplayName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

/** Renvoie le message d'erreur à afficher, ou null si le nom est valide. */
export function validateDisplayName(raw: string): string | null {
  const name = normalizeDisplayName(raw);
  if (name.length === 0) return "Indique ton nom de waterman.";
  if (name.length > DISPLAY_NAME_MAX) return `${DISPLAY_NAME_MAX} caractères maximum.`;
  return null;
}

/** Convertit la valeur du sélecteur en identifiant de spot (ou null). */
export function toFavoriteSpotId(value: string): string | null {
  return value === NO_SPOT || value === "" ? null : value;
}
