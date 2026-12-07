import { createFileRoute } from "@tanstack/react-router";

import { MODE_LABELS, ProductCard, ShopHeader } from "@/components/product/product-view";
import { WaveDivider } from "@/components/wave-divider";
import { PRODUCTS } from "@/lib/products";

const DESCRIPTION =
  "Six équipements Decathlon pour l'eau froide, chacun avec une fiche qui s'adapte : express pour une wax, atelier pour une planche.";

export const Route = createFileRoute("/boutique/")({
  head: () => ({
    meta: [
      { title: "Boutique — Écume" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Boutique — Écume" },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: Shop,
});

function Shop() {
  return (
    <div className="min-h-dvh bg-background">
      <header className="relative bg-ocean text-primary-foreground">
        <ShopHeader onDark />
        <div className="mx-auto max-w-5xl px-5 pt-10 pb-20">
          <p className="inline-flex rounded-full bg-primary-foreground/15 px-4 py-1.5 text-sm font-bold">
            Défi Decathlon · Fiche produit caméléon
          </p>
          <h1 className="mt-5 font-display text-6xl leading-[0.95] text-balance sm:text-7xl">
            L'équipement de ta session d'hiver.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-primary-foreground/90">
            Chaque fiche change de forme selon le produit. Une wax va droit au but, une planche
            ouvre son atelier et calcule si elle te correspond.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2 text-sm font-bold">
            {Object.values(MODE_LABELS).map((mode) => (
              <li key={mode.name} className="rounded-full bg-primary-foreground/15 px-3 py-1">
                Mode {mode.name}
              </li>
            ))}
          </ul>
        </div>
        <WaveDivider />
      </header>
      <main className="px-5 py-10">
        <ul className="mx-auto grid max-w-5xl grid-cols-2 gap-4 md:grid-cols-3">
          {PRODUCTS.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
        <p className="mx-auto mt-8 max-w-5xl text-sm text-muted-foreground">
          Démonstration Nuit de l'Info : prix relevés sur decathlon.fr le 4 décembre 2026. L'achat se
          fait sur decathlon.fr.
        </p>
      </main>
    </div>
  );
}
