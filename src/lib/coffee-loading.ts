import spriteUrl from "chargement-litha-equipe-papy2code/coffee-sprite.webp?url";
import { open } from "chargement-litha-equipe-papy2code";

import { createLoadingController } from "./loading-controller";

// Machine à café du défi Litha : paquet npm chargement-litha-equipe-papy2code (équipe Papy2Code).
// L'image est importée par Vite avec ?url pour rester servie aussi en développement ; les
// couleurs reprennent les jetons d'Écume, les retouches de mise en page sont dans styles.css.
export const coffeeLoading = createLoadingController((title) =>
  open({
    title,
    doneText: "C’est prêt !",
    messages: ["Ton café coule…", "Encore un instant…"],
    showPercent: false,
    readyDelay: 350,
    spriteUrl,
    theme: {
      overlay: "var(--loading-overlay)",
      surface: "var(--card)",
      text: "var(--foreground)",
      accent: "var(--buoy)",
      radius: "var(--radius)",
      font: "var(--font-sans)",
    },
  }),
);

/** Only wraps explicit user writes, never background queries. */
export async function withCoffeeLoading<T>(title: string, task: () => Promise<T>): Promise<T> {
  const token = coffeeLoading.begin(title);
  try {
    const result = await task();
    await coffeeLoading.end(token);
    return result;
  } catch (error) {
    await coffeeLoading.end(token, false);
    throw error;
  }
}
