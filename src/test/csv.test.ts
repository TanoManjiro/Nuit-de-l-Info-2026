import { describe, expect, it } from "vitest";

import type { AdminSession } from "@/lib/adminStats";
import { buildSessionsCsv, csvLevel, CSV_HEADERS, escapeCsvField } from "@/lib/csv";

const BASE: AdminSession = {
  id: "s1",
  userId: "u1",
  displayName: "Maïté",
  practiceType: "surf",
  spotId: "spot-1",
  spotName: "Biarritz Côte des Basques",
  city: "Biarritz",
  // 10:00 → 11:35 à Paris en hiver (UTC+1)
  startedAt: "2026-12-02T09:00:00Z",
  endedAt: "2026-12-02T10:35:00Z",
  durationMinutes: 95,
  report: {
    products: ["creme_solaire", "essence"],
    pollution: ["dechets_plastiques", "mousse"],
    swimmers_level: "6-20",
    water_users_level: "1-5",
    boats_fishing_level: "0",
    boats_leisure_level: "20+",
    boats_sail_level: "0",
  },
  symptoms: ["otite", "gastro"],
};

const lines = (csv: string) => csv.slice(1).split("\r\n");

describe("buildSessionsCsv", () => {
  it("commence par le BOM UTF-8", () => {
    expect(buildSessionsCsv([]).charCodeAt(0)).toBe(0xfeff);
    expect(buildSessionsCsv([BASE]).startsWith("\uFEFF")).toBe(true);
  });

  it("écrit les en-têtes exacts, séparés par des points-virgules", () => {
    expect(lines(buildSessionsCsv([]))[0]).toBe(
      "Ville;Spot;Nom du waterman;Date;Heure de début;Heure de fin;Durée (hh:mm);Produits;Baigneurs;Pratiquants;Bateaux de pêche;Bateaux de loisir;Voiliers;Pollutions;Symptômes",
    );
    expect(CSV_HEADERS).toHaveLength(15);
  });

  it("écrit une ligne par session, tableaux joints par « | »", () => {
    const csv = lines(buildSessionsCsv([BASE, { ...BASE, id: "s2" }]));
    expect(csv).toHaveLength(4); // en-têtes + 2 sessions + fin de fichier
    expect(csv[3]).toBe("");
    expect(csv[1]).toBe(
      "Biarritz;Biarritz Côte des Basques;Maïté;02/12/2026;10:00;11:35;01:35;Crème solaire|Essence;6 à 20;1 à 5;0;20+;0;Déchets plastiques|Mousse;Otite|Gastro",
    );
  });

  it("laisse vides les champs du questionnaire et des symptômes non remplis", () => {
    const csv = lines(buildSessionsCsv([{ ...BASE, report: null, symptoms: null }]));
    expect(csv[1]).toBe("Biarritz;Biarritz Côte des Basques;Maïté;02/12/2026;10:00;11:35;01:35;;;;;;;;");
    expect(csv[1]?.split(";")).toHaveLength(15);
  });

  it("distingue « rien à signaler » d'une absence de réponse", () => {
    const csv = lines(
      buildSessionsCsv([
        { ...BASE, report: { ...BASE.report!, products: ["aucun"], pollution: ["aucune"] }, symptoms: ["aucun"] },
      ]),
    );
    expect(csv[1]).toContain(";Aucun;");
    expect(csv[1]?.endsWith(";Aucune;Rien à signaler")).toBe(true);
  });

  it("échappe les points-virgules et les guillemets", () => {
    const csv = lines(
      buildSessionsCsv([{ ...BASE, displayName: 'Jo "la vague"; Dupont', city: "Saint-Jean; Luz" }]),
    );
    expect(csv[1]?.startsWith('"Saint-Jean; Luz";Biarritz Côte des Basques;"Jo ""la vague""; Dupont";')).toBe(true);
  });

  it("garde une session sur une seule ligne même avec un retour à la ligne dans un nom", () => {
    const csv = buildSessionsCsv([{ ...BASE, displayName: "Jo\nDupont" }]);
    expect(csv).toContain('"Jo\nDupont"');
  });

  it("laisse la fin et la durée vides si elles manquent", () => {
    const csv = lines(buildSessionsCsv([{ ...BASE, endedAt: null, durationMinutes: null }]));
    expect(csv[1]).toContain(";02/12/2026;10:00;;;Crème solaire");
  });

  it("utilise l'heure d'été de Paris en juillet", () => {
    const csv = lines(
      buildSessionsCsv([{ ...BASE, startedAt: "2026-07-14T22:30:00Z", endedAt: "2026-07-14T23:30:00Z" }]),
    );
    expect(csv[1]).toContain(";15/07/2026;00:30;01:30;");
  });
});

describe("escapeCsvField", () => {
  it("ne touche pas un texte simple, accents compris", () => {
    expect(escapeCsvField("Côte des Basques")).toBe("Côte des Basques");
  });

  it("neutralise un nom qui ressemble à une formule", () => {
    expect(escapeCsvField("=SOMME(A1)")).toBe("'=SOMME(A1)");
    expect(escapeCsvField("@jo")).toBe("'@jo");
  });
});

describe("csvLevel", () => {
  it("écrit les paliers sans tiret pour qu'Excel n'en fasse pas des dates", () => {
    expect(["0", "1-5", "6-20", "20+"].map(csvLevel)).toEqual(["0", "1 à 5", "6 à 20", "20+"]);
    expect(csvLevel(null)).toBe("");
  });
});
