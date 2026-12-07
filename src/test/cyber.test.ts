import { describe, expect, it } from "vitest";

import {
  BRUTEFORCE_CELL_VALUE,
  CYBER_TABLE,
  DOOR_BAD_CELL,
  DOOR_GOOD_CELL,
  ENIGME_1_CIPHER,
  KONAMI_WITHOUT_BA,
  arrowFromKey,
  checkEnigme1,
  checkEnigme2,
  checkFinalUrl,
  doorVerdict,
  encryptWithKey,
  findCell,
  finalPathOf,
  isFinalSplat,
  isKonami,
  normalizeAnswer,
  parseProgress,
  pushArrow,
  revealEnigme2,
  revealNwq,
  solvedCount,
  xorWithKey,
  type Arrow,
} from "@/lib/cyber";

/** Résout l'énigme 1 comme un joueur : César ← 3 sur les lettres, puis hexadécimal. */
function solveCipher(cipher: string): string {
  const hex = cipher
    .split(" ")
    .map((pair) =>
      pair.replace(/[A-Z]/g, (c) =>
        String.fromCharCode(((c.charCodeAt(0) - 65 - 3 + 26) % 26) + 65),
      ),
    );
  return new TextDecoder().decode(Uint8Array.from(hex, (pair) => parseInt(pair, 16)));
}

describe("énigme 1", () => {
  it("le texte chiffré donne bien la devinette", () => {
    const riddle = solveCipher(ENIGME_1_CIPHER);
    expect(riddle).toContain("Je suis très utile pour les surfeurs.");
    expect(riddle).toContain("Qui suis-je");
  });

  it("accepte « planche » quelle que soit la casse ou les espaces", async () => {
    expect(await checkEnigme1("planche")).toBe(true);
    expect(await checkEnigme1("  PLANCHE ")).toBe(true);
    expect(await checkEnigme1("/planche")).toBe(true);
    expect(await checkEnigme1("plage")).toBe(false);
  });
});

describe("énigme 2", () => {
  it("n'accepte que le bon code à 3 chiffres", async () => {
    expect(await checkEnigme2(BRUTEFORCE_CELL_VALUE)).toBe(true);
    expect(await checkEnigme2("232")).toBe(false);
    expect(await checkEnigme2("63")).toBe(false);
    expect(await checkEnigme2("6320")).toBe(false);
  });

  it("le bruteforce trouve un seul code", async () => {
    const codes = Array.from({ length: 1000 }, (_, i) => String(i).padStart(3, "0"));
    const found: string[] = [];
    for (const code of codes) if (await checkEnigme2(code)) found.push(code);
    expect(found).toEqual(["632"]);
  });

  it("révèle le numéro de la case qui donne la fin de l'URL", async () => {
    expect(await revealEnigme2("632")).toBe("182");
    expect(findCell("182")).toMatchObject({ kind: "text", text: "ça finira par /papy2code" });
  });
});

describe("énigme 3 : porte Konami", () => {
  const typeAll = (arrows: ReadonlyArray<Arrow>) =>
    arrows.reduce<Arrow[]>((seq, arrow) => pushArrow(seq, arrow), []);

  it("traduit les touches fléchées", () => {
    expect(arrowFromKey("ArrowUp")).toBe("up");
    expect(arrowFromKey("b")).toBeNull();
  });

  it("donne la bonne case pour ↑↑↓↓←→←→", () => {
    const seq = typeAll(KONAMI_WITHOUT_BA);
    expect(isKonami(seq)).toBe(true);
    expect(doorVerdict(seq)).toBe(DOOR_GOOD_CELL);
  });

  it("donne la mauvaise case sinon, rien tant que c'est incomplet", () => {
    expect(doorVerdict(typeAll(["up", "up", "down"]))).toBeNull();
    expect(
      doorVerdict(typeAll(["up", "up", "down", "down", "left", "right", "right", "left"])),
    ).toBe(DOOR_BAD_CELL);
  });

  it("repart de zéro après 8 flèches", () => {
    const seq = pushArrow(typeAll(KONAMI_WITHOUT_BA), "down");
    expect(seq).toEqual(["down"]);
  });

  it("la séquence Konami déchiffre la case NWQ¤", async () => {
    expect(await revealNwq(KONAMI_WITHOUT_BA)).toBe("https/scannavis/ndi");
  });
});

describe("URL finale", () => {
  it("extrait la partie après scannavis/", () => {
    expect(finalPathOf("https/scannavis/ndi/papy2code")).toBe("ndi/papy2code");
    expect(finalPathOf("https://scannavis.fr/ndi/papy2code")).toBe("ndi/papy2code");
    expect(finalPathOf("/papy2code")).toBeNull();
  });

  it("accepte l'URL assemblée, refuse les morceaux", async () => {
    expect(await checkFinalUrl("https/scannavis/ndi/papy2code")).toBe(true);
    expect(await checkFinalUrl("https/scannavis/ndi")).toBe(false);
    expect(await isFinalSplat("ndi/papy2code")).toBe(true);
    expect(await isFinalSplat("ndi")).toBe(false);
  });
});

describe("tableau caché", () => {
  it("a 16 cases aux identifiants uniques", () => {
    const ids = CYBER_TABLE.flat().map((cell) => cell.id);
    expect(ids).toHaveLength(16);
    expect(new Set(ids).size).toBe(16);
  });

  it("retrouve les cases spéciales", () => {
    expect(findCell("bruteforce")?.kind).toBe("bruteforce");
    expect(findCell("nwq")?.label).toBe(DOOR_GOOD_CELL);
    expect(findCell("surf")?.label).toBe(DOOR_BAD_CELL);
    expect(findCell("inconnue")).toBeNull();
    expect(findCell("wax")?.kind).toBe("konami");
  });

  it("chaque case lien a une URL https, les autres n'en ont pas", () => {
    for (const cell of CYBER_TABLE.flat()) {
      if (cell.kind === "link") expect(cell.href).toMatch(/^https:\/\//);
      else expect(cell.href).toBeUndefined();
    }
  });
});

describe("outils", () => {
  it("normalise les réponses", () => {
    expect(normalizeAnswer("  Plânche/ ")).toBe("planche");
  });

  it("chiffrer puis déchiffrer rend le texte", async () => {
    const hex = await encryptWithKey("Écume ✓", "clé");
    expect(await xorWithKey(hex, "clé")).toBe("Écume ✓");
  });

  it("lit une progression abîmée sans planter", () => {
    expect(parseProgress("pas du json")).toEqual({
      enigme1: false,
      enigme2: false,
      enigme3: false,
      final: false,
    });
    const progress = parseProgress('{"enigme1":true,"enigme2":"oui"}');
    expect(progress.enigme1).toBe(true);
    expect(progress.enigme2).toBe(false);
    expect(solvedCount(progress)).toBe(1);
    // La page finale ne compte pas dans les 3 énigmes.
    expect(solvedCount({ ...progress, final: true })).toBe(1);
  });
});
