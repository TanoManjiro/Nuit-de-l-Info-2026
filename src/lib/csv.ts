/** Export CSV des sessions pour Surfrider : point-virgule, UTF-8 avec BOM (Excel). */
import type { AdminSession } from "@/lib/adminStats";
import { formatParisDate, formatParisTime } from "@/lib/paris-time";
import { choiceLabels, CROWD_FIELDS, POLLUTIONS, PRODUCTS, SYMPTOMS } from "@/lib/report";
import { formatHHMM } from "@/lib/session";

export const CSV_BOM = "\uFEFF";
export const CSV_SEPARATOR = ";";
export const CSV_LIST_SEPARATOR = "|";

export const CSV_HEADERS = [
  "Ville",
  "Spot",
  "Nom du waterman",
  "Date",
  "Heure de début",
  "Heure de fin",
  "Durée (hh:mm)",
  "Produits",
  "Baigneurs",
  "Pratiquants",
  "Bateaux de pêche",
  "Bateaux de loisir",
  "Voiliers",
  "Pollutions",
  "Symptômes",
] as const;

/**
 * Échappe un champ : guillemets autour s'il contient ; " ou un retour à la ligne, guillemets doublés.
 * Un texte commençant par = + - @ est précédé d'une apostrophe pour qu'Excel ne l'exécute pas
 * comme une formule (le nom du waterman est saisi librement).
 */
export function escapeCsvField(value: string): string {
  let field = value;
  if (/^[=+\-@\t\r]/.test(field)) field = `'${field}`;
  if (/[;"\r\n]/.test(field)) field = `"${field.replaceAll('"', '""')}"`;
  return field;
}

/** « 1-5 » → « 1 à 5 » : Excel transformerait « 1-5 » en date (1er mai). */
export function csvLevel(level: string | null | undefined): string {
  return (level ?? "").replace("-", " à ");
}

const joinList = (labels: string[]): string => labels.join(CSV_LIST_SEPARATOR);

/** Une ligne par session ; champs du questionnaire et des symptômes vides s'ils n'ont pas été remplis. */
export function buildSessionsCsv(sessions: ReadonlyArray<AdminSession>): string {
  const rows: string[][] = [[...CSV_HEADERS]];
  for (const session of sessions) {
    const report = session.report;
    rows.push([
      session.city,
      session.spotName,
      session.displayName,
      formatParisDate(session.startedAt),
      formatParisTime(session.startedAt),
      formatParisTime(session.endedAt),
      session.durationMinutes === null ? "" : formatHHMM(session.durationMinutes),
      report ? joinList(choiceLabels(PRODUCTS, report.products)) : "",
      ...CROWD_FIELDS.map(({ field }) => (report ? csvLevel(report[field]) : "")),
      report ? joinList(choiceLabels(POLLUTIONS, report.pollution)) : "",
      session.symptoms ? joinList(choiceLabels(SYMPTOMS, session.symptoms)) : "",
    ]);
  }
  return (
    CSV_BOM + rows.map((row) => row.map(escapeCsvField).join(CSV_SEPARATOR)).join("\r\n") + "\r\n"
  );
}
