/**
 * Boutique « fiche caméléon » (défi Decathlon) : catalogue typé et logique pure.
 * Les données viennent de `src/data/products.json` ; la page s'adapte au produit
 * à partir de `pageProfile` (ton, ordre et nature des blocs).
 */
import catalogJson from "@/data/products.json";

export type Complexity = "simple" | "intermediate" | "technical";
export type ProductKind = "board" | "wax" | "accessory" | "wetsuit" | "fin" | "booties";

export interface Range {
  min: number;
  max: number;
}

export interface TitledText {
  title: string;
  text: string;
}

export interface Material {
  name: string;
  /** null quand la fiche ne donne pas de pourcentage */
  percent: number | null;
}

export interface Product {
  id: string;
  ref: string;
  name: string;
  shortName: string;
  brand: string;
  seller: string;
  url: string;
  image: string;
  breadcrumb: string[];
  kind: ProductKind;
  complexity: Complexity;
  levels: string[];
  price: { current: number; initial: number | null; unitPrice: string | null; promo: string | null };
  rating: { average: number; count: number } | null;
  availability: string;
  colors: { name: string; image: string | null }[];
  sizes: string[];
  sizeAdvice: string | null;
  tagline: string;
  benefits: TitledText[];
  highlights: TitledText[];
  details: TitledText[];
  specs: { label: string; value: string }[];
  composition: { part: string; materials: Material[] }[];
  care: { storage: string | null; washing: string | null };
  precautions: string | null;
  warranty: string | null;
  returns: string;
  waterTempC: Range | null;
  riderWeightKg: Range | null;
  naturalShare: { percent: number; label: string } | null;
  relatedIds: string[];
}

export interface Catalog {
  source: string;
  products: Product[];
}

export const CATALOG = catalogJson as unknown as Catalog;
export const PRODUCTS: readonly Product[] = CATALOG.products;

export function getProduct(id: string, products: readonly Product[] = PRODUCTS): Product | undefined {
  return products.find((product) => product.id === id);
}

/** Produits associés, dans l'ordre de la fiche ; les identifiants inconnus sont ignorés. */
export function relatedProducts(product: Product, products: readonly Product[] = PRODUCTS): Product[] {
  return product.relatedIds
    .map((id) => getProduct(id, products))
    .filter((p): p is Product => p !== undefined && p.id !== product.id);
}

const PRICE_FORMAT = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

export function formatPrice(value: number): string {
  return PRICE_FORMAT.format(value);
}

/** Réduction en % arrondie, ou null sans prix barré valable. */
export function discountPercent(price: Product["price"]): number | null {
  if (price.initial === null || price.initial <= price.current || price.initial <= 0) return null;
  return Math.round(((price.initial - price.current) / price.initial) * 100);
}

export function formatRating(average: number): string {
  return `${average.toFixed(1).replace(".", ",")}/5`;
}

// ---------------------------------------------------------------------------
// Fiche caméléon : le profil décide du ton et des blocs affichés.
// ---------------------------------------------------------------------------

export type PageMode = "express" | "guide" | "atelier";

export type PageModule =
  | "benefits"
  | "waterTemp"
  | "riderWeight"
  | "sizes"
  | "specs"
  | "details"
  | "composition"
  | "ocean"
  | "care"
  | "related";

export interface PageProfile {
  mode: PageMode;
  /** Sur-titre du bandeau */
  kicker: string;
  /** Titre de la section avantages */
  benefitsTitle: string;
  /** Nombre d'avantages affichés avant « Voir plus » */
  benefitsLimit: number;
  /** Détails de conception dépliés d'office */
  detailsOpen: boolean;
  modules: PageModule[];
}

const MODE_BY_COMPLEXITY: Record<Complexity, PageMode> = {
  simple: "express",
  intermediate: "guide",
  technical: "atelier",
};

/**
 * Choisit la mise en page d'après le produit :
 * - express (produit simple) : l'essentiel, puis l'achat ; la technique reste repliée ;
 * - guide (intermédiaire) : aide au choix (température, pointure) avant la fiche ;
 * - atelier (technique) : fiche technique et outils de calcul en tête.
 * Un bloc n'apparaît que si le produit a les données qu'il affiche.
 */
export function pageProfile(product: Product): PageProfile {
  const mode = MODE_BY_COMPLEXITY[product.complexity];
  const has: Record<PageModule, boolean> = {
    benefits: product.benefits.length > 0,
    waterTemp: product.waterTempC !== null,
    riderWeight: product.riderWeightKg !== null,
    sizes: product.sizes.length > 1,
    specs: product.specs.length > 0,
    details: product.details.length > 0,
    composition: product.composition.some((part) => part.materials.length > 0),
    ocean: product.naturalShare !== null,
    care: product.care.storage !== null || product.care.washing !== null,
    related: product.relatedIds.length > 0,
  };

  const order: Record<PageMode, PageModule[]> = {
    express: ["benefits", "waterTemp", "ocean", "care", "details", "specs", "related"],
    guide: [
      "benefits",
      "waterTemp",
      "sizes",
      "ocean",
      "specs",
      "details",
      "composition",
      "care",
      "related",
    ],
    atelier: [
      "specs",
      "riderWeight",
      "waterTemp",
      "sizes",
      "benefits",
      "details",
      "composition",
      "ocean",
      "care",
      "related",
    ],
  };

  const copy: Record<PageMode, Pick<PageProfile, "kicker" | "benefitsTitle" | "benefitsLimit" | "detailsOpen">> = {
    express: {
      kicker: "L'essentiel en 10 secondes",
      benefitsTitle: "Pourquoi tu vas l'aimer",
      benefitsLimit: 3,
      detailsOpen: false,
    },
    guide: {
      kicker: "On t'aide à bien choisir",
      benefitsTitle: "Ce qui fait la différence",
      benefitsLimit: 4,
      detailsOpen: false,
    },
    atelier: {
      kicker: "Fiche atelier",
      benefitsTitle: "Les choix de conception",
      benefitsLimit: Number.POSITIVE_INFINITY,
      detailsOpen: true,
    },
  };

  return { mode, ...copy[mode], modules: order[mode].filter((module) => has[module]) };
}

// ---------------------------------------------------------------------------
// Outils d'aide au choix
// ---------------------------------------------------------------------------

export type Fit = "below" | "ok" | "above";

export function rangeFit(range: Range, value: number): Fit {
  if (value < range.min) return "below";
  if (value > range.max) return "above";
  return "ok";
}

export interface Verdict {
  fit: Fit;
  title: string;
  text: string;
}

const formatNumber = (n: number) => String(n).replace(".", ",");

/** Température de l'eau du spot comparée à la plage prévue par le produit. */
export function waterTempVerdict(product: Product, tempC: number): Verdict | null {
  const range = product.waterTempC;
  if (!range) return null;
  const fit = rangeFit(range, tempC);
  const span = `${range.min} à ${range.max} °C`;
  if (fit === "ok") {
    return { fit, title: "Pile dans sa plage", text: `À ${formatNumber(tempC)} °C, c'est fait pour ça (${span}).` };
  }
  if (product.kind === "wax") {
    return fit === "below"
      ? { fit, title: "Eau plus froide que prévu", text: `Prévue pour ${span} : en dessous, elle accroche moins. Prends une wax plus froide.` }
      : { fit, title: "Eau plus chaude que prévu", text: `Prévue pour ${span} : au-dessus, elle devient molle. Prends une wax plus chaude.` };
  }
  return fit === "below"
    ? { fit, title: "Trop froid pour ce modèle", text: `Prévu pour ${span} : à ${formatNumber(tempC)} °C, il te faudra plus épais.` }
    : { fit, title: "Trop chaud pour ce modèle", text: `Prévu pour ${span} : à ${formatNumber(tempC)} °C, tu auras chaud, un modèle plus fin suffit.` };
}

/** Poids du surfeur comparé à la plage conseillée pour la planche. */
export function riderWeightVerdict(product: Product, weightKg: number): Verdict | null {
  const range = product.riderWeightKg;
  if (!range) return null;
  const fit = rangeFit(range, weightKg);
  if (fit === "ok") {
    return { fit, title: "Bon gabarit", text: `Conseillée de ${range.min} à ${range.max} kg : tu es dans la cible.` };
  }
  return fit === "below"
    ? { fit, title: "Beaucoup de volume pour toi", text: `Conseillée à partir de ${range.min} kg : elle rame facilement mais sera moins maniable.` }
    : { fit, title: "Volume un peu juste", text: `Conseillée jusqu'à ${range.max} kg : la rame et le take off seront plus durs.` };
}

/** Bornes d'un curseur autour d'une plage, avec une marge de chaque côté. */
export function sliderBounds(range: Range, margin: number): Range {
  return { min: Math.max(0, range.min - margin), max: range.max + margin };
}

export function midpoint(range: Range): number {
  return Math.round((range.min + range.max) / 2);
}

/** Position (0–100 %) d'une valeur sur un curseur, bornée. */
export function percentOn(bounds: Range, value: number): number {
  const width = bounds.max - bounds.min;
  if (width <= 0) return 0;
  return Math.min(100, Math.max(0, ((value - bounds.min) / width) * 100));
}

/** Vérifie la cohérence du catalogue (identifiants, liens, plages, pourcentages). */
export function catalogErrors(products: readonly Product[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const product of products) {
    if (ids.has(product.id)) errors.push(`${product.id} : identifiant en double`);
    ids.add(product.id);
  }
  for (const product of products) {
    for (const id of product.relatedIds) {
      if (!ids.has(id)) errors.push(`${product.id} : produit associé inconnu ${id}`);
      if (id === product.id) errors.push(`${product.id} : se cite lui-même`);
    }
    for (const range of [product.waterTempC, product.riderWeightKg]) {
      if (range && range.min >= range.max) errors.push(`${product.id} : plage invalide`);
    }
    for (const part of product.composition) {
      const percents = part.materials.map((m) => m.percent);
      if (percents.every((p) => p !== null)) {
        const total = percents.reduce<number>((sum, p) => sum + (p ?? 0), 0);
        if (total !== 100) errors.push(`${product.id} : ${part.part} totalise ${total} %`);
      }
    }
    if (product.price.current <= 0) errors.push(`${product.id} : prix invalide`);
  }
  return errors;
}
