/**
 * Contenu de la page d'accueil publique.
 * Sources : sujet Nuit de l'Info porté par Surfrider Foundation Europe et https://surfrider.eu/.
 * Écume n'est pas une application officielle : on cite l'association et on renvoie vers son
 * site, sans reprendre son logo (son usage demande une convention de partenariat).
 */

export const SURFRIDER_URL = "https://surfrider.eu/";
export const SURFRIDER_WATER_URL = "https://surfrider.eu/what-we-do/water-quality-health/";

export const UNOFFICIAL_NOTICE =
  "Écume est un projet étudiant réalisé pour le défi proposé par Surfrider Foundation Europe lors de la Nuit de l'Info. Ce n'est pas une application officielle de l'association.";

export type LandingFact = { figure: string; title: string; text: string };

/** Pourquoi l'app existe : trois constats du sujet. */
export const WHY_FACTS: ReadonlyArray<LandingFact> = [
  {
    figure: "1 sur 3",
    title: "Malade après une session",
    text: "Un surfeur sur trois dit avoir déjà eu une otite, une gastro ou une irritation de la peau après être allé à l'eau.",
  },
  {
    figure: "L'été",
    title: "Seule saison surveillée",
    text: "En Europe, le contrôle obligatoire de l'eau de baignade ne couvre que l'été. Les surfeurs, eux, sont à l'eau toute l'année.",
  },
  {
    figure: "Papier",
    title: "Des fiches trop lentes",
    text: "Surfrider recueillait jusqu'ici les observations des surfeurs sur papier : impossible à suivre à grande échelle.",
  },
];

export type LandingStep = { title: string; text: string };

/** Comment ça marche, en trois temps : avant, pendant, après la session. */
export const HOW_STEPS: ReadonlyArray<LandingStep> = [
  {
    title: "Check ton spot",
    text: "Houle, vent, marée et webcam au même endroit, avant de partir.",
  },
  {
    title: "Lance le chrono",
    text: "Un appui en entrant dans l'eau, un autre en sortant : date, heure, durée et spot sont notés pour toi.",
  },
  {
    title: "Raconte en 30 secondes",
    text: "Ce que tu as vu dans l'eau, qui était là, et comment tu te sens les jours suivants. Que des boutons, rien à écrire.",
  },
];

export type SurfriderFight = { title: string; text: string };

/** Les trois combats de Surfrider Foundation Europe. */
export const SURFRIDER_FIGHTS: ReadonlyArray<SurfriderFight> = [
  {
    title: "Déchets aquatiques",
    text: "Plastiques, mégots, microplastiques : du ramassage sur les plages jusqu'aux lois qui les limitent.",
  },
  {
    title: "Qualité de l'eau et santé",
    text: "Analyses de l'eau toute l'année et suivi de la santé de celles et ceux qui la pratiquent.",
  },
  {
    title: "Littoral et climat",
    text: "Protéger les côtes face à l'érosion, à la montée des eaux et aux projets qui les abîment.",
  },
];

/** Vrai si l'adresse est un lien https vers le site de Surfrider. */
export function isSurfriderLink(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname === "surfrider.eu";
  } catch {
    return false;
  }
}
