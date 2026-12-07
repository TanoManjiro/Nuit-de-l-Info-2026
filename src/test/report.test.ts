import { describe, expect, it } from "vitest";

import {
  emptyReport,
  isSymptomPromptDue,
  photoPath,
  PRODUCTS,
  POLLUTIONS,
  reportToValues,
  toggleChoice,
  validateReport,
  validateSymptoms,
  type ReportValues,
} from "@/lib/report";

const HOUR = 60 * 60 * 1000;
const report = (patch: Partial<ReportValues>): ReportValues => ({ ...emptyReport(), ...patch });

describe("listes du questionnaire", () => {
  it("propose les 10 produits et les 7 pollutions du cahier des charges", () => {
    expect(PRODUCTS.map((p) => p.label)).toEqual([
      "Crème solaire",
      "Parfum / déodorant",
      "Crème hydratante",
      "Maquillage",
      "Essence",
      "Cigarette",
      "Engrais / pesticides",
      "Peintures",
      "Autre",
      "Aucun",
    ]);
    expect(POLLUTIONS.map((p) => p.label)).toEqual([
      "Déchets plastiques",
      "Gros déchets",
      "Mousse",
      "Odeur",
      "Eau trouble / colorée",
      "Hydrocarbures",
      "Aucune",
    ]);
  });

  it("démarre avec tous les paliers à 0 et rien de coché", () => {
    expect(emptyReport()).toEqual({
      products: [],
      pollution: [],
      comment: "",
      swimmers_level: "0",
      water_users_level: "0",
      boats_fishing_level: "0",
      boats_leisure_level: "0",
      boats_sail_level: "0",
    });
  });
});

describe("toggleChoice", () => {
  it("cocher « aucun » décoche les autres produits", () => {
    expect(toggleChoice(["creme_solaire", "essence"], "aucun", "aucun")).toEqual(["aucun"]);
  });

  it("cocher un produit décoche « aucun »", () => {
    expect(toggleChoice(["aucun"], "essence", "aucun")).toEqual(["essence"]);
  });

  it("coche et décoche normalement les autres puces", () => {
    expect(toggleChoice(["essence"], "cigarette", "aucun")).toEqual(["essence", "cigarette"]);
    expect(toggleChoice(["essence", "cigarette"], "essence", "aucun")).toEqual(["cigarette"]);
    expect(toggleChoice(["aucun"], "aucun", "aucun")).toEqual([]);
  });
});

describe("validateReport", () => {
  it("accepte un questionnaire vide ou rempli correctement", () => {
    expect(validateReport(emptyReport())).toEqual([]);
    expect(
      validateReport(
        report({
          products: ["creme_solaire", "essence"],
          pollution: ["mousse", "odeur"],
          swimmers_level: "20+",
          boats_sail_level: "1-5",
          comment: "Mousse brune près de la digue",
        }),
      ),
    ).toEqual([]);
    expect(validateReport(report({ products: ["aucun"], pollution: ["aucune"] }))).toEqual([]);
  });

  it("refuse « aucun » avec d'autres produits", () => {
    expect(validateReport(report({ products: ["aucun", "essence"] }))).toEqual([
      "« Aucun » ne peut pas être coché avec d'autres produits.",
    ]);
  });

  it("refuse « aucune » avec d'autres pollutions", () => {
    expect(validateReport(report({ pollution: ["mousse", "aucune"] }))).toEqual([
      "« Aucune » ne peut pas être cochée avec d'autres pollutions.",
    ]);
  });

  it("refuse un palier hors liste", () => {
    const errors = validateReport(report({ swimmers_level: "5-10" as never }));
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("Baigneurs");
  });

  it("refuse un produit ou une pollution inconnus et un commentaire trop long", () => {
    expect(validateReport(report({ products: ["dentifrice"] }))).toHaveLength(1);
    expect(validateReport(report({ pollution: ["algues"] }))).toHaveLength(1);
    expect(validateReport(report({ comment: "a".repeat(501) }))).toHaveLength(1);
  });
});

describe("reportToValues", () => {
  it("reprend une fiche enregistrée et corrige les paliers inattendus", () => {
    const values = reportToValues({
      products: ["essence"],
      pollution: null,
      comment: null,
      swimmers_level: "6-20",
      boats_sail_level: "beaucoup",
    });
    expect(values.products).toEqual(["essence"]);
    expect(values.pollution).toEqual([]);
    expect(values.comment).toBe("");
    expect(values.swimmers_level).toBe("6-20");
    expect(values.boats_sail_level).toBe("0");
    expect(reportToValues(null)).toEqual(emptyReport());
  });
});

describe("validateSymptoms", () => {
  it("accepte un ou plusieurs symptômes, ou « rien à signaler » seul", () => {
    expect(validateSymptoms(["otite", "gastro"])).toEqual([]);
    expect(validateSymptoms(["aucun"])).toEqual([]);
  });

  it("refuse une réponse vide, inconnue ou « rien à signaler » avec un symptôme", () => {
    expect(validateSymptoms([])).toHaveLength(1);
    expect(validateSymptoms(["fièvre"])).toHaveLength(1);
    expect(validateSymptoms(["aucun", "otite"])).toHaveLength(1);
  });
});

describe("isSymptomPromptDue", () => {
  const ended = new Date("2026-12-01T10:00:00Z");
  const after = (hours: number) => new Date(ended.getTime() + hours * HOUR);

  it("est vrai entre 0 et 72 h après la fin", () => {
    expect(isSymptomPromptDue(ended, after(0), false)).toBe(true);
    expect(isSymptomPromptDue(ended, after(24), false)).toBe(true);
    expect(isSymptomPromptDue(ended, after(71.9), false)).toBe(true);
    expect(isSymptomPromptDue(ended.toISOString(), after(1).getTime(), false)).toBe(true);
  });

  it("est faux à partir de 72 h", () => {
    expect(isSymptomPromptDue(ended, after(72), false)).toBe(false);
    expect(isSymptomPromptDue(ended, after(100), false)).toBe(false);
  });

  it("est faux si les symptômes sont déjà renseignés", () => {
    expect(isSymptomPromptDue(ended, after(1), true)).toBe(false);
  });

  it("est faux sans fin de session, avant la fin ou avec une date invalide", () => {
    expect(isSymptomPromptDue(null, after(1), false)).toBe(false);
    expect(isSymptomPromptDue(ended, after(-1), false)).toBe(false);
    expect(isSymptomPromptDue("pas une date", after(1), false)).toBe(false);
  });
});

describe("photoPath", () => {
  it("range la photo dans le dossier du surfeur", () => {
    expect(photoPath("user-1", "session-9", "image/png")).toBe("user-1/session-9.png");
    expect(photoPath("user-1", "session-9", "image/inconnu")).toBe("user-1/session-9.jpg");
  });
});

describe("pictos de l'historique", () => {
  it("signale une pollution seulement si autre chose que « aucune » est coché", async () => {
    const { hasPollution } = await import("@/lib/report");
    expect(hasPollution(["mousse"])).toBe(true);
    expect(hasPollution(["aucune"])).toBe(false);
    expect(hasPollution([])).toBe(false);
    expect(hasPollution(null)).toBe(false);
  });

  it("signale des symptômes seulement si autre chose que « rien à signaler » est coché", async () => {
    const { hasSymptoms } = await import("@/lib/report");
    expect(hasSymptoms(["otite", "gastro"])).toBe(true);
    expect(hasSymptoms(["aucun"])).toBe(false);
    expect(hasSymptoms(undefined)).toBe(false);
  });

  it("traduit les codes en libellés et garde un code inconnu tel quel", async () => {
    const { choiceLabels, POLLUTIONS } = await import("@/lib/report");
    expect(choiceLabels(POLLUTIONS, ["eau_trouble", "inconnu"])).toEqual([
      "Eau trouble / colorée",
      "inconnu",
    ]);
    expect(choiceLabels(POLLUTIONS, null)).toEqual([]);
  });
});
