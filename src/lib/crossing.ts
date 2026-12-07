/**
 * Mode « Traversée sous la Manche » (défi Getlink Eurotunnel) : l'état de l'interface pendant
 * la traversée et les cinq évènements qui le font changer. Fonctions pures, sans navigateur.
 */

export type Lang = "fr" | "en";

export type CrossingState = {
  /** Langue de l'interface : passe en anglais au contrôle britannique. */
  lang: Lang;
  /** Mode tunnel : l'interface passe en sombre. */
  tunnel: boolean;
  /** Monde aquatique : fond bleu et poissons qui se baladent. */
  aquatic: boolean;
};

export const DEFAULT_CROSSING_STATE: CrossingState = { lang: "fr", tunnel: false, aquatic: false };

/** Les évènements, dans l'ordre d'une traversée. */
export const CROSSING_EVENTS = [
  "remous",
  "tunnel",
  "aquatic-world",
  "uk-control",
  "france-return",
  "family-break",
] as const;
export type CrossingEvent = (typeof CROSSING_EVENTS)[number];

export function isCrossingEvent(value: unknown): value is CrossingEvent {
  return typeof value === "string" && (CROSSING_EVENTS as readonly string[]).includes(value);
}

/**
 * Nouvel état après un évènement. Le retour côté français remet tout à zéro :
 * on est sorti du tunnel et remonté à la surface.
 */
export function applyCrossingEvent(state: CrossingState, event: CrossingEvent): CrossingState {
  switch (event) {
    case "tunnel":
      return { ...state, tunnel: true };
    case "aquatic-world":
      return { ...state, aquatic: true };
    case "uk-control":
      return { ...state, lang: "en" };
    case "france-return":
      return { ...DEFAULT_CROSSING_STATE };
    case "remous":
    case "family-break":
      return state;
  }
}

/** Lit l'état gardé dans le navigateur ; toute valeur inattendue redonne l'état par défaut. */
export function parseCrossingState(raw: string | null | undefined): CrossingState {
  if (!raw) return { ...DEFAULT_CROSSING_STATE };
  try {
    const value = JSON.parse(raw) as Partial<CrossingState> | null;
    return {
      lang: value?.lang === "en" ? "en" : "fr",
      tunnel: value?.tunnel === true,
      aquatic: value?.aquatic === true,
    };
  } catch {
    return { ...DEFAULT_CROSSING_STATE };
  }
}

/** Démo de la traversée complète : chaque évènement et le délai avant le suivant, en ms. */
export const CROSSING_DEMO: ReadonlyArray<{ event: CrossingEvent; waitMs: number }> = [
  { event: "remous", waitMs: 3500 },
  { event: "tunnel", waitMs: 4500 },
  { event: "aquatic-world", waitMs: 5500 },
  { event: "uk-control", waitMs: 4500 },
  { event: "france-return", waitMs: 4500 },
  { event: "family-break", waitMs: 0 },
];

export type Motion = { x: number; y: number; z: number };

/** Variation d'accélération (m/s²) au-delà de laquelle on parle de secousse. */
export const SHAKE_THRESHOLD = 22;
/** Une seule écume par secousse : on attend un peu avant d'en relancer une. */
export const SHAKE_COOLDOWN_MS = 1500;

/**
 * Vrai quand deux mesures successives de l'accéléromètre traduisent une secousse franche
 * et que la précédente secousse est assez loin.
 */
export function isShake(
  previous: Motion | null,
  current: Motion,
  lastShakeAt: number,
  now: number,
): boolean {
  if (!previous) return false;
  if (now - lastShakeAt < SHAKE_COOLDOWN_MS) return false;
  const delta =
    Math.abs(current.x - previous.x) +
    Math.abs(current.y - previous.y) +
    Math.abs(current.z - previous.z);
  return delta > SHAKE_THRESHOLD;
}
