/**
 * Mission CyberDéfis (défi « Cyber Escape Challenge ») : toutes les règles en fonctions pures.
 *
 * Les bonnes réponses ne sont jamais écrites en clair : on compare des empreintes SHA-256, et les
 * messages secrets sont chiffrés (XOR) avec une clé dérivée de la réponse qui les débloque. Lire
 * le code de l'application ne suffit donc pas à finir la mission.
 */

/** Texte chiffré de l'énigme 1 : César ← 3 sur les lettres, puis hexadécimal → UTF-8. */
export const ENIGME_1_CIPHER =
  "4D 65 20 73 75 69 73 20 74 72 F3 D8 73 20 75 74 69 6F 65 20 70 6I 75 72 20 6F 65 73 20 73 75 72 66 65 75 72 73 2H 0D 4I 6H 20 6G 65 20 6H 6I 69 65 20 73 6I 75 76 65 6H 74 2F 0D 4D 65 20 6G 65 20 72 65 74 72 6I 75 76 65 20 73 61 6F 65 20 61 70 72 65 73 20 75 6H 20 63 65 72 74 61 69 6H 20 74 65 6G 70 73 0D 4G 61 69 73 20 6D 65 20 64 65 6G 61 6H 64 65 20 75 6H 20 74 65 6G 70 20 64 65 20 6H 65 74 74 6I 79 61 67 65 20 61 73 73 65 7D 20 63 6I 6H 73 F3 D9 71 75 65 6H 74 0D 51 75 69 20 73 75 69 73 2G 6D 65 F2 D0 3I 20";

export type CyberStep = "enigme1" | "enigme2" | "enigme3" | "final";

export const CYBER_STEPS: ReadonlyArray<CyberStep> = ["enigme1", "enigme2", "enigme3", "final"];

/** Les trois énigmes comptées dans la progression (la page finale n'en fait pas partie). */
export const ENIGME_STEPS: ReadonlyArray<CyberStep> = ["enigme1", "enigme2", "enigme3"];

/** Empreintes SHA-256 des réponses attendues, après `normalizeAnswer`. */
const ANSWER_HASHES: Record<Exclude<CyberStep, "enigme3">, string> = {
  enigme1: "ced09c27768478f2df255b3d530df46f944c17f4c06454c4a4bb0d05bf49e5f2",
  enigme2: "3bcc1340d90b3d55accb9a57998b69708fea2a63c39f7369047469f952ccad4f",
  final: "7eaeae65958dab3f5344beae252e8ae826e84e62fc414f82101ea4916426e7c0",
};

/** Ce que révèle le bon code de l'énigme 2 (la case « 182 » du tableau), chiffré avec ce code. */
const ENIGME_2_SECRET = "0af421";
/** Contenu de la case NWQ¤, chiffré avec la séquence Konami. */
const NWQ_SECRET = "a53f05b143720b11c2a8c5546262ddf82dbf91";

/** Minuscules, sans accents, sans espaces autour ni « / » au début ou à la fin. */
export function normalizeAnswer(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, "");
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Bytes(text: string): Promise<Uint8Array> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return new Uint8Array(digest);
}

export async function sha256Hex(text: string): Promise<string> {
  return toHex(await sha256Bytes(text));
}

/** XOR avec l'empreinte SHA-256 de la clé : chiffre et déchiffre (même opération). */
export async function xorWithKey(hex: string, key: string): Promise<string> {
  const keyBytes = await sha256Bytes(key);
  const data = hex.match(/../g)?.map((pair) => parseInt(pair, 16)) ?? [];
  const out = Uint8Array.from(data, (byte, i) => byte ^ (keyBytes[i % keyBytes.length] ?? 0));
  return new TextDecoder().decode(out);
}

export async function encryptWithKey(text: string, key: string): Promise<string> {
  const keyBytes = await sha256Bytes(key);
  const data = new TextEncoder().encode(text);
  return toHex(Uint8Array.from(data, (byte, i) => byte ^ (keyBytes[i % keyBytes.length] ?? 0)));
}

/** Réponse à l'énigme 1 (« Qui suis-je ? »). */
export async function checkEnigme1(answer: string): Promise<boolean> {
  return (await sha256Hex(normalizeAnswer(answer))) === ANSWER_HASHES.enigme1;
}

/** Code à 3 chiffres de l'énigme 2. Le bruteforce est autorisé : 1000 essais au plus. */
export function isThreeDigitCode(value: string): boolean {
  return /^\d{3}$/.test(value);
}

export async function checkEnigme2(code: string): Promise<boolean> {
  if (!isThreeDigitCode(code)) return false;
  return (await sha256Hex(code)) === ANSWER_HASHES.enigme2;
}

/** Indice débloqué par le bon code ; à n'appeler qu'après `checkEnigme2`. */
export function revealEnigme2(code: string): Promise<string> {
  return xorWithKey(ENIGME_2_SECRET, code);
}

/** URL finale : le domaine (scannavis…) puis le chemin ; on garde la partie après le domaine. */
export function finalPathOf(value: string): string | null {
  const path = normalizeAnswer(value)
    .replace(/^https?:?\/*/, "")
    .replace(/^.*?(?=scannavis[^/]*\/)/, "");
  const match = /^scannavis[^/]*\/(.+)$/.exec(path);
  return match?.[1] ? match[1].replace(/\/+$/, "") : null;
}

/** Chemin de la page finale sans le domaine, ex. « ndi/papy2code ». */
export async function isFinalSplat(splat: string): Promise<boolean> {
  return (await sha256Hex(normalizeAnswer(splat))) === ANSWER_HASHES.final;
}

export async function checkFinalUrl(value: string): Promise<boolean> {
  const splat = finalPathOf(value);
  return splat !== null && isFinalSplat(splat);
}

// ---------- Énigme 3 : la porte Konami (sans B ni A) ----------

export type Arrow = "up" | "down" | "left" | "right";

export const KONAMI_WITHOUT_BA: ReadonlyArray<Arrow> = [
  "up",
  "up",
  "down",
  "down",
  "left",
  "right",
  "left",
  "right",
];

export const KONAMI_LENGTH = KONAMI_WITHOUT_BA.length;

/** Cases du tableau désignées par la porte. */
export const DOOR_GOOD_CELL = "NWQ¤";
export const DOOR_BAD_CELL = "ᛊᚢᚱᚠ";

const KEY_TO_ARROW: Record<string, Arrow> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

export function arrowFromKey(key: string): Arrow | null {
  return KEY_TO_ARROW[key] ?? null;
}

/** Ajoute une flèche ; la séquence ne dépasse jamais 8 flèches (on repart de zéro après). */
export function pushArrow(sequence: ReadonlyArray<Arrow>, arrow: Arrow): Arrow[] {
  const base = sequence.length >= KONAMI_LENGTH ? [] : sequence;
  return [...base, arrow];
}

export function isKonami(sequence: ReadonlyArray<Arrow>): boolean {
  return (
    sequence.length === KONAMI_LENGTH &&
    sequence.every((arrow, i) => arrow === KONAMI_WITHOUT_BA[i])
  );
}

/** Verdict de la porte une fois les 8 flèches saisies ; null tant que la séquence est incomplète. */
export function doorVerdict(sequence: ReadonlyArray<Arrow>): string | null {
  if (sequence.length < KONAMI_LENGTH) return null;
  return isKonami(sequence) ? DOOR_GOOD_CELL : DOOR_BAD_CELL;
}

/** Contenu de la case NWQ¤, déchiffré avec la séquence saisie à la porte. */
export function revealNwq(sequence: ReadonlyArray<Arrow>): Promise<string> {
  return xorWithKey(NWQ_SECRET, sequence.join(","));
}

// ---------- Le tableau caché (/cyberdefis/planche) ----------

/**
 * decoy : page « Il n'y a rien ici » ; link : ouvre un site externe ; konami : montre le combo ;
 * text : affiche un texte ; bruteforce : montre le code ; nwq : début de l'URL (si la porte est ouverte) ; surf : mauvaise case.
 */
export type CellKind = "decoy" | "link" | "konami" | "text" | "bruteforce" | "nwq" | "surf";

export interface CyberCell {
  /** Segment d'URL de la case (ou identifiant pour une case lien). */
  id: string;
  label: string;
  kind: CellKind;
  /** Pour `link` uniquement. */
  href?: string;
  /** Pour `text` uniquement. */
  text?: string;
}

/** Le tableau, ligne par ligne (4 × 4). */
export const CYBER_TABLE: ReadonlyArray<ReadonlyArray<CyberCell>> = [
  [
    { id: "planche", label: "planche", kind: "decoy" },
    { id: "competion", label: "compétion", kind: "decoy" },
    {
      id: "plastique",
      label: "plastique",
      kind: "link",
      href: "https://fr.wikipedia.org/wiki/Code_Konami",
    },
    { id: "nwq", label: "NWQ¤", kind: "nwq" },
  ],
  [
    { id: "surfrider", label: "Surfrider", kind: "link", href: "https://surfrider.fr" },
    { id: "182", label: "182", kind: "text", text: "ça finira par /papy2code" },
    { id: "bruteforce", label: "Bruteforce", kind: "bruteforce" },
    {
      id: "plage",
      label: "plage",
      kind: "link",
      href: "https://www.youtube.com/watch?v=SHy8AAbAXXI",
    },
  ],
  [
    {
      id: "runes",
      label: "ᚲᛟᛞᛖᛗᛁᛏᛁᛟᚾ",
      kind: "link",
      href: "https://fr.wikipedia.org/wiki/Mat%C3%A9riel_de_surf",
    },
    { id: "wax", label: "wax", kind: "konami" },
    { id: "interrogation", label: "?????", kind: "decoy" },
    {
      id: "katakana",
      label: "サーフ",
      kind: "link",
      href: "https://www.youtube.com/watch?v=95PaVPyUncM",
    },
  ],
  [
    {
      id: "tortue",
      label: "tortue",
      kind: "link",
      href: "https://www.youtube.com/watch?v=Jb0C68YbwwM",
    },
    {
      id: "galactique",
      label: "ᔑᑎ⚍⚍",
      kind: "link",
      href: "https://www.youtube.com/watch?v=9TGlc0Fufgk&list=RD9TGlc0Fufgk&start_radio=1",
    },
    {
      id: "voile",
      label: "Voile",
      kind: "link",
      href: "https://www.youtube.com/watch?v=Aq5WXmQQooo&pp=ygUJcmljayByb2xs",
    },
    { id: "surf", label: "ᛊᚢᚱᚠ", kind: "surf" },
  ],
];

export function findCell(id: string): CyberCell | null {
  return CYBER_TABLE.flat().find((cell) => cell.id === id) ?? null;
}

/** Ce qu'affiche la case Bruteforce. */
export const BRUTEFORCE_CELL_VALUE = "632";

// ---------- Progression (gardée dans le navigateur, par surfeur) ----------

export type CyberProgress = Record<CyberStep, boolean>;

export const EMPTY_PROGRESS: CyberProgress = {
  enigme1: false,
  enigme2: false,
  enigme3: false,
  final: false,
};

export function parseProgress(raw: string | null): CyberProgress {
  if (!raw) return { ...EMPTY_PROGRESS };
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return { ...EMPTY_PROGRESS };
    const record = value as Record<string, unknown>;
    return Object.fromEntries(
      CYBER_STEPS.map((step) => [step, record[step] === true]),
    ) as CyberProgress;
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

export function solvedCount(progress: CyberProgress): number {
  return ENIGME_STEPS.filter((step) => progress[step]).length;
}
