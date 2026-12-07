/** Logique pure du questionnaire express et du suivi des symptômes. */
import { LEVELS, isLevel, type Level } from "@/lib/levels";

export interface Choice<T extends string = string> {
  value: T;
  label: string;
}

export const NO_PRODUCT = "aucun";
export const NO_POLLUTION = "aucune";
export const NO_SYMPTOM = "aucun";

export const PRODUCTS: ReadonlyArray<Choice> = [
  { value: "creme_solaire", label: "Crème solaire" },
  { value: "parfum_deodorant", label: "Parfum / déodorant" },
  { value: "creme_hydratante", label: "Crème hydratante" },
  { value: "maquillage", label: "Maquillage" },
  { value: "essence", label: "Essence" },
  { value: "cigarette", label: "Cigarette" },
  { value: "engrais_pesticides", label: "Engrais / pesticides" },
  { value: "peintures", label: "Peintures" },
  { value: "autre", label: "Autre" },
  { value: NO_PRODUCT, label: "Aucun" },
];

export const POLLUTIONS: ReadonlyArray<Choice> = [
  { value: "dechets_plastiques", label: "Déchets plastiques" },
  { value: "gros_dechets", label: "Gros déchets" },
  { value: "mousse", label: "Mousse" },
  { value: "odeur", label: "Odeur" },
  { value: "eau_trouble", label: "Eau trouble / colorée" },
  { value: "hydrocarbures", label: "Hydrocarbures" },
  { value: NO_POLLUTION, label: "Aucune" },
];

export const SYMPTOMS: ReadonlyArray<Choice> = [
  { value: "otite", label: "Otite" },
  { value: "gastro", label: "Gastro" },
  { value: "irritation_peau", label: "Irritation de la peau" },
  { value: NO_SYMPTOM, label: "Rien à signaler" },
];

export const CROWD_FIELDS = [
  { field: "swimmers_level", label: "Baigneurs" },
  { field: "water_users_level", label: "Autres pratiquants" },
  { field: "boats_fishing_level", label: "Bateaux de pêche" },
  { field: "boats_leisure_level", label: "Bateaux de loisir" },
  { field: "boats_sail_level", label: "Voiliers" },
] as const;

export type CrowdField = (typeof CROWD_FIELDS)[number]["field"];

export const COMMENT_MAX = 500;
export const SYMPTOM_WINDOW_HOURS = 72;
const HOUR_MS = 60 * 60 * 1000;

export type ReportValues = {
  products: string[];
  pollution: string[];
  comment: string;
} & Record<CrowdField, Level>;

/** Questionnaire vierge : rien de coché, tous les paliers à 0. */
export function emptyReport(): ReportValues {
  return {
    products: [],
    pollution: [],
    comment: "",
    swimmers_level: "0",
    water_users_level: "0",
    boats_fishing_level: "0",
    boats_leisure_level: "0",
    boats_sail_level: "0",
  };
}

/** Reprend une fiche déjà enregistrée ; toute valeur inattendue retombe sur le défaut. */
export function reportToValues(
  report: (Partial<Record<CrowdField, string>> & {
    products?: string[] | null;
    pollution?: string[] | null;
    comment?: string | null;
  }) | null | undefined,
): ReportValues {
  const values = emptyReport();
  if (!report) return values;
  values.products = [...(report.products ?? [])];
  values.pollution = [...(report.pollution ?? [])];
  values.comment = report.comment ?? "";
  for (const { field } of CROWD_FIELDS) {
    const level = report[field];
    if (isLevel(level)) values[field] = level;
  }
  return values;
}

/**
 * Coche ou décoche une puce. La puce exclusive (« aucun », « aucune ») décoche toutes les
 * autres ; cocher une autre puce décoche la puce exclusive.
 */
export function toggleChoice(
  selected: ReadonlyArray<string>,
  value: string,
  exclusive: string,
): string[] {
  if (selected.includes(value)) return selected.filter((v) => v !== value);
  if (value === exclusive) return [value];
  return [...selected.filter((v) => v !== exclusive), value];
}

function checkChoices(
  selected: ReadonlyArray<string>,
  allowed: ReadonlyArray<Choice>,
  exclusive: string,
  messages: { unknown: string; exclusive: string },
): string[] {
  const errors: string[] = [];
  const known = allowed.map((c) => c.value);
  if (selected.some((v) => !known.includes(v))) errors.push(messages.unknown);
  if (selected.includes(exclusive) && selected.length > 1) errors.push(messages.exclusive);
  return errors;
}

/** Liste des erreurs du questionnaire ; une liste vide signifie qu'il est valide. */
export function validateReport(values: ReportValues): string[] {
  const errors = [
    ...checkChoices(values.products, PRODUCTS, NO_PRODUCT, {
      unknown: "Un produit coché n'existe pas dans la liste.",
      exclusive: "« Aucun » ne peut pas être coché avec d'autres produits.",
    }),
    ...checkChoices(values.pollution, POLLUTIONS, NO_POLLUTION, {
      unknown: "Une pollution cochée n'existe pas dans la liste.",
      exclusive: "« Aucune » ne peut pas être cochée avec d'autres pollutions.",
    }),
  ];
  for (const { field, label } of CROWD_FIELDS) {
    if (!isLevel(values[field])) {
      errors.push(`${label} : choisis un palier parmi ${LEVELS.join(", ")}.`);
    }
  }
  if (values.comment.length > COMMENT_MAX) {
    errors.push(`Le commentaire dépasse ${COMMENT_MAX} caractères.`);
  }
  return errors;
}

/** Liste des erreurs d'une déclaration de symptômes ; vide si elle est valide. */
export function validateSymptoms(selected: ReadonlyArray<string>): string[] {
  if (selected.length === 0) return ["Choisis au moins une réponse."];
  return checkChoices(selected, SYMPTOMS, NO_SYMPTOM, {
    unknown: "Un symptôme coché n'existe pas dans la liste.",
    exclusive: "« Rien à signaler » ne peut pas être coché avec un symptôme.",
  });
}

/**
 * Faut-il demander « Comment tu te sens ? » — vrai de la fin de session jusqu'à 72 h après,
 * faux ensuite, faux si les symptômes sont déjà renseignés ou si la session n'est pas finie.
 */
export function isSymptomPromptDue(
  endedAt: Date | string | null | undefined,
  now: Date | number,
  hasSymptoms: boolean,
): boolean {
  if (hasSymptoms || endedAt === null || endedAt === undefined) return false;
  const ended = new Date(endedAt).getTime();
  const current = now instanceof Date ? now.getTime() : now;
  if (!Number.isFinite(ended) || !Number.isFinite(current)) return false;
  const elapsed = current - ended;
  return elapsed >= 0 && elapsed < SYMPTOM_WINDOW_HOURS * HOUR_MS;
}

const PHOTO_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};

/** Emplacement d'une photo de session : un dossier par surfeur, une photo par session. */
export function photoPath(userId: string, sessionId: string, mimeType: string): string {
  return `${userId}/${sessionId}.${PHOTO_EXTENSIONS[mimeType] ?? "jpg"}`;
}

/** Vrai si au moins une pollution a été cochée (« aucune » ne compte pas). */
export function hasPollution(pollution: ReadonlyArray<string> | null | undefined): boolean {
  return (pollution ?? []).some((value) => value !== NO_POLLUTION);
}

/** Vrai si au moins un symptôme a été déclaré (« rien à signaler » ne compte pas). */
export function hasSymptoms(symptoms: ReadonlyArray<string> | null | undefined): boolean {
  return (symptoms ?? []).some((value) => value !== NO_SYMPTOM);
}

/** Libellés français d'une liste de codes ; un code inconnu est affiché tel quel. */
export function choiceLabels(
  choices: ReadonlyArray<Choice>,
  values: ReadonlyArray<string> | null | undefined,
): string[] {
  return (values ?? []).map(
    (value) => choices.find((choice) => choice.value === value)?.label ?? value,
  );
}
