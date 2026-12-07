import { describe, expect, it } from "vitest";

import {
  catalogErrors,
  discountPercent,
  formatPrice,
  formatRating,
  getProduct,
  pageProfile,
  percentOn,
  PRODUCTS,
  rangeFit,
  relatedProducts,
  riderWeightVerdict,
  sliderBounds,
  waterTempVerdict,
  type Product,
} from "@/lib/products";

function product(id: string): Product {
  const found = getProduct(id);
  if (!found) throw new Error(`produit manquant : ${id}`);
  return found;
}

describe("catalogue", () => {
  it("contient les 6 produits et reste cohérent", () => {
    expect(PRODUCTS).toHaveLength(6);
    expect(catalogErrors(PRODUCTS)).toEqual([]);
  });

  it("signale un produit associé inconnu et une composition qui ne fait pas 100 %", () => {
    const base = product("boite-wax-peigne");
    const broken: Product = {
      ...base,
      relatedIds: ["fantome"],
      composition: [{ part: "Boîte", materials: [{ name: "PP", percent: 90 }] }],
    };
    expect(catalogErrors([broken])).toEqual([
      "boite-wax-peigne : produit associé inconnu fantome",
      "boite-wax-peigne : Boîte totalise 90 %",
    ]);
  });

  it("ignore les pourcentages absents dans le total", () => {
    expect(catalogErrors([product("wax-eau-froide"), product("boite-wax-peigne"), product("planche-mid-length-7-4"), product("combinaison-900-5-4-cagoule"), product("chaussons-yulex-3mm")])).toEqual([]);
  });

  it("résout les produits associés dans l'ordre et saute les inconnus", () => {
    const board = product("planche-mid-length-7-4");
    expect(relatedProducts(board).map((p) => p.id)).toEqual([
      "wax-eau-froide",
      "combinaison-900-5-4-cagoule",
      "boite-wax-peigne",
    ]);
    expect(relatedProducts({ ...board, relatedIds: ["inconnu", board.id] })).toEqual([]);
  });
});

describe("prix et note", () => {
  it("formate en euros à la française", () => {
    expect(formatPrice(319.99).replace(/\s/g, " ")).toBe("319,99 €");
  });

  it("calcule la réduction seulement avec un prix barré supérieur", () => {
    expect(discountPercent({ current: 199.99, initial: 239.99, unitPrice: null, promo: null })).toBe(17);
    expect(discountPercent({ current: 2.99, initial: null, unitPrice: null, promo: null })).toBeNull();
    expect(discountPercent({ current: 10, initial: 10, unitPrice: null, promo: null })).toBeNull();
  });

  it("affiche la note sur 5 avec une virgule", () => {
    expect(formatRating(4.56)).toBe("4,6/5");
  });
});

describe("pageProfile (fiche caméléon)", () => {
  it("produit simple : mode express, avantages limités, détails repliés", () => {
    const profile = pageProfile(product("wax-eau-froide"));
    expect(profile.mode).toBe("express");
    expect(profile.benefitsLimit).toBe(3);
    expect(profile.detailsOpen).toBe(false);
    expect(profile.modules[0]).toBe("benefits");
    expect(profile.modules).toContain("waterTemp");
    expect(profile.modules).toContain("ocean");
    expect(profile.modules).not.toContain("riderWeight");
  });

  it("produit technique : mode atelier, fiche technique en tête puis calcul du gabarit", () => {
    const profile = pageProfile(product("planche-mid-length-7-4"));
    expect(profile.mode).toBe("atelier");
    expect(profile.detailsOpen).toBe(true);
    expect(profile.modules.slice(0, 2)).toEqual(["specs", "riderWeight"]);
    expect(profile.modules).not.toContain("waterTemp");
  });

  it("produit intermédiaire : mode guide, aide à la température et à la pointure", () => {
    const profile = pageProfile(product("chaussons-yulex-3mm"));
    expect(profile.mode).toBe("guide");
    expect(profile.modules.slice(0, 3)).toEqual(["benefits", "waterTemp", "sizes"]);
  });

  it("n'affiche que les blocs dont le produit a les données", () => {
    const fin = pageProfile(product("aileron-weed-powerbox"));
    expect(fin.modules).not.toContain("sizes"); // une seule taille
    expect(fin.modules).not.toContain("composition");
    expect(fin.modules).not.toContain("care");
    expect(fin.modules).not.toContain("related");
    expect(fin.modules).toContain("specs");
  });
});

describe("aide au choix", () => {
  it("rangeFit borne incluse", () => {
    const range = { min: 7, max: 12 };
    expect(rangeFit(range, 6.9)).toBe("below");
    expect(rangeFit(range, 7)).toBe("ok");
    expect(rangeFit(range, 12)).toBe("ok");
    expect(rangeFit(range, 12.5)).toBe("above");
  });

  it("verdict de température pour la combinaison", () => {
    const suit = product("combinaison-900-5-4-cagoule");
    expect(waterTempVerdict(suit, 10)?.fit).toBe("ok");
    expect(waterTempVerdict(suit, 5)?.title).toBe("Trop froid pour ce modèle");
    expect(waterTempVerdict(suit, 18)?.text).toContain("plus fin");
  });

  it("verdict de température propre à la wax", () => {
    const wax = product("wax-eau-froide");
    expect(waterTempVerdict(wax, 22)?.text).toContain("wax plus chaude");
    expect(waterTempVerdict(wax, 8)?.text).toContain("wax plus froide");
  });

  it("pas de verdict sans plage", () => {
    expect(waterTempVerdict(product("planche-mid-length-7-4"), 15)).toBeNull();
    expect(riderWeightVerdict(product("wax-eau-froide"), 80)).toBeNull();
  });

  it("verdict de gabarit pour la planche", () => {
    const board = product("planche-mid-length-7-4");
    expect(riderWeightVerdict(board, 80)?.fit).toBe("ok");
    expect(riderWeightVerdict(board, 60)?.title).toBe("Beaucoup de volume pour toi");
    expect(riderWeightVerdict(board, 100)?.title).toBe("Volume un peu juste");
  });

  it("curseur : bornes avec marge et position bornée", () => {
    expect(sliderBounds({ min: 7, max: 12 }, 8)).toEqual({ min: 0, max: 20 });
    expect(percentOn({ min: 0, max: 20 }, 10)).toBe(50);
    expect(percentOn({ min: 0, max: 20 }, 30)).toBe(100);
    expect(percentOn({ min: 5, max: 5 }, 5)).toBe(0);
  });
});
