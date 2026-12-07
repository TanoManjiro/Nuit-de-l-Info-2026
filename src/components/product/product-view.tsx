import { Link } from "@tanstack/react-router";
import {
  ChevronDown,
  ExternalLink,
  Leaf,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Wrench,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { BrandMark } from "@/components/brand-mark";
import { RiderWeightTool, SizePicker, WaterTempTool } from "@/components/product/product-tools";
import { Button } from "@/components/ui/button";
import { WaveDivider } from "@/components/wave-divider";
import { cn } from "@/lib/utils";
import {
  discountPercent,
  formatPrice,
  formatRating,
  pageProfile,
  type PageMode,
  type PageModule,
  type Product,
} from "@/lib/products";

export const MODE_LABELS: Record<PageMode, { name: string; why: string }> = {
  express: {
    name: "Express",
    why: "Produit simple : l'essentiel et le prix d'abord, la technique reste repliée.",
  },
  guide: {
    name: "Guide",
    why: "Produit à bien choisir : la page t'aide à trouver la bonne température et la bonne taille.",
  },
  atelier: {
    name: "Atelier",
    why: "Produit technique : fiche technique et outil de calcul en tête de page.",
  },
};

export function ShopHeader({ onDark = false }: { onDark?: boolean }) {
  return (
    <nav
      className={cn(
        "mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 pt-6",
        onDark ? "text-primary-foreground" : "text-foreground",
      )}
      aria-label="Boutique"
    >
      <Link to="/" className="inline-flex items-center gap-3" aria-label="Écume, accueil">
        <BrandMark onDark={onDark} className="size-10" />
        <span className="font-display text-4xl leading-none">Écume</span>
      </Link>
      <Link
        to="/boutique"
        className={cn(
          "inline-flex h-12 items-center rounded-2xl px-4 text-lg font-bold focus-visible:ring-2 focus-visible:outline-hidden",
          onDark
            ? "hover:bg-primary-foreground/10 focus-visible:ring-primary-foreground"
            : "hover:bg-secondary focus-visible:ring-ring",
        )}
      >
        Boutique
      </Link>
    </nav>
  );
}

function Price({ product, onDark }: { product: Product; onDark: boolean }) {
  const discount = discountPercent(product.price);
  return (
    <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
      <p className="font-display text-6xl leading-none">{formatPrice(product.price.current)}</p>
      {product.price.initial !== null && discount !== null && (
        <>
          <p className={cn("text-xl line-through", onDark ? "text-primary-foreground/70" : "text-muted-foreground")}>
            <span className="sr-only">Prix initial </span>
            {formatPrice(product.price.initial)}
          </p>
          <span className="rounded-full bg-buoy px-3 py-1 text-base font-extrabold text-buoy-foreground">
            −{discount} %
          </span>
        </>
      )}
      {product.price.unitPrice && (
        <p className={cn("w-full text-sm", onDark ? "text-primary-foreground/80" : "text-muted-foreground")}>
          {product.price.unitPrice}
        </p>
      )}
      {product.price.promo && (
        <p className={cn("w-full text-sm", onDark ? "text-primary-foreground/80" : "text-muted-foreground")}>
          Promotion : {product.price.promo}
        </p>
      )}
    </div>
  );
}

function BuyButton({ product, className }: { product: Product; className?: string }) {
  return (
    <Button asChild variant="buoy" size="xl" className={className}>
      <a href={product.url} target="_blank" rel="noopener noreferrer">
        Voir sur decathlon.fr
        <ExternalLink aria-hidden="true" />
        <span className="sr-only">(nouvel onglet)</span>
      </a>
    </Button>
  );
}

function Hero({ product, mode }: { product: Product; mode: PageMode }) {
  const profile = pageProfile(product);
  const dark = mode === "atelier";
  const [colorIndex, setColorIndex] = useState(0);
  const color = product.colors[colorIndex];
  const image = color?.image ?? product.image;

  return (
    <header className={cn("relative", dark ? "bg-ocean text-primary-foreground" : "bg-secondary")}>
      <ShopHeader onDark={dark} />
      <div
        className={cn(
          "mx-auto grid max-w-5xl gap-8 px-5 pt-8 pb-16",
          mode === "express" ? "md:grid-cols-[1fr_1.1fr]" : "md:grid-cols-2",
        )}
      >
        <div className={cn("relative overflow-hidden rounded-3xl bg-card", mode === "express" ? "md:order-2" : "")}>
          <img
            src={image}
            alt={product.name}
            width={800}
            height={800}
            className="aspect-square w-full object-contain p-4"
          />
          <span className="absolute top-4 left-4 rounded-full bg-foreground/85 px-3 py-1 text-sm font-bold text-background">
            Mode {MODE_LABELS[mode].name}
          </span>
        </div>

        <div className="flex flex-col">
          <p
            className={cn(
              "inline-flex w-fit items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold",
              dark ? "bg-primary-foreground/15" : "bg-card text-primary",
            )}
          >
            <Sparkles className="size-4" aria-hidden="true" />
            {profile.kicker}
          </p>
          <p className={cn("mt-5 text-sm font-bold tracking-widest uppercase", dark ? "text-primary-foreground/80" : "text-primary")}>
            {product.brand}
            {product.levels.length > 0 && ` · ${product.levels.join(", ")}`}
          </p>
          <h1 className="mt-2 font-display text-5xl leading-[0.95] text-balance sm:text-6xl">{product.name}</h1>

          {product.rating && (
            <p className="mt-3 flex items-center gap-2 text-base">
              <Star className="size-5 fill-current text-buoy" aria-hidden="true" />
              <span className="font-bold">{formatRating(product.rating.average)}</span>
              <span className={dark ? "text-primary-foreground/80" : "text-muted-foreground"}>
                ({product.rating.count} avis)
              </span>
            </p>
          )}

          <p className={cn("mt-4 text-lg leading-relaxed", dark ? "text-primary-foreground/90" : "")}>
            {product.tagline}
          </p>

          <div className="mt-6">
            <Price product={product} onDark={dark} />
          </div>

          {product.colors.length > 1 && (
            <fieldset className="mt-5">
              <legend className="text-base font-bold">Couleur : {color?.name}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.colors.map((option, index) => (
                  <button
                    key={option.name}
                    type="button"
                    aria-pressed={index === colorIndex}
                    aria-label={option.name}
                    onClick={() => setColorIndex(index)}
                    className={cn(
                      "size-14 cursor-pointer overflow-hidden rounded-2xl border-2 bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
                      index === colorIndex ? "border-primary" : "border-border",
                    )}
                  >
                    {option.image && <img src={option.image} alt="" className="size-full object-contain" />}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <p className={cn("mt-5 text-base font-semibold", dark ? "text-primary-foreground/90" : "")}>
            {product.availability} · vendu par {product.seller}
          </p>
          <BuyButton product={product} className="mt-4 sm:w-auto" />

          <p className={cn("mt-5 text-sm", dark ? "text-primary-foreground/75" : "text-muted-foreground")}>
            Pourquoi cette page ? {MODE_LABELS[mode].why}
          </p>
        </div>
      </div>
      <WaveDivider />
    </header>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="px-5 py-8">
      <div className="mx-auto max-w-5xl">
        <h2 id={id} className="font-display text-4xl leading-none text-balance sm:text-5xl">
          {title}
        </h2>
        <div className="mt-5">{children}</div>
      </div>
    </section>
  );
}

function Benefits({ product, limit, title }: { product: Product; limit: number; title: string }) {
  const [showAll, setShowAll] = useState(false);
  const items = [...product.benefits, ...product.highlights];
  const shown = showAll ? items : items.slice(0, limit);
  return (
    <Section id="benefits-title" title={title}>
      <ul className="grid gap-4 md:grid-cols-3">
        {shown.map((benefit) => (
          <li key={benefit.title} className="rounded-3xl border-2 border-border bg-card p-5">
            <p className="text-xl font-extrabold">{benefit.title}</p>
            <p className="mt-2 text-base leading-relaxed text-muted-foreground">{benefit.text}</p>
          </li>
        ))}
      </ul>
      {items.length > shown.length && (
        <Button variant="outline" className="mt-4 h-12 rounded-2xl px-5 text-base font-bold" onClick={() => setShowAll(true)}>
          Voir les {items.length - shown.length} autres atouts
        </Button>
      )}
    </Section>
  );
}

function Specs({ product, mode }: { product: Product; mode: PageMode }) {
  if (mode === "atelier") {
    return (
      <Section id="specs-title" title="Fiche technique">
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {product.specs.map((spec) => (
            <div key={spec.label} className="rounded-2xl bg-secondary p-4">
              <dt className="text-sm font-bold text-muted-foreground">{spec.label}</dt>
              <dd className="mt-1 text-lg leading-snug font-extrabold">{spec.value}</dd>
            </div>
          ))}
        </dl>
      </Section>
    );
  }
  return (
    <section className="px-5 py-4">
      <details className="group mx-auto max-w-5xl rounded-3xl border-2 border-border bg-card">
        <summary className="flex cursor-pointer list-none items-center justify-between p-5 text-xl font-extrabold">
          Caractéristiques
          <ChevronDown className="size-6 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <dl className="divide-y divide-border px-5 pb-3">
          {product.specs.map((spec) => (
            <div key={spec.label} className="flex justify-between gap-4 py-3 text-base">
              <dt className="text-muted-foreground">{spec.label}</dt>
              <dd className="text-right font-bold">{spec.value}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}

function Details({ product, open }: { product: Product; open: boolean }) {
  if (open) {
    return (
      <Section id="details-title" title="Dans le détail">
        <div className="grid gap-4 md:grid-cols-2">
          {product.details.map((detail) => (
            <article key={detail.title} className="rounded-3xl border-2 border-border bg-card p-5">
              <h3 className="text-lg font-extrabold">{detail.title}</h3>
              <p className="mt-2 text-base leading-relaxed text-muted-foreground">{detail.text}</p>
            </article>
          ))}
        </div>
      </Section>
    );
  }
  return (
    <section className="px-5 py-4">
      <details className="group mx-auto max-w-5xl rounded-3xl border-2 border-border bg-card">
        <summary className="flex cursor-pointer list-none items-center justify-between p-5 text-xl font-extrabold">
          Pour les curieux
          <ChevronDown className="size-6 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="space-y-4 px-5 pb-5">
          {product.details.map((detail) => (
            <div key={detail.title}>
              <h3 className="text-base font-extrabold">{detail.title}</h3>
              <p className="mt-1 text-base leading-relaxed text-muted-foreground">{detail.text}</p>
            </div>
          ))}
        </div>
      </details>
    </section>
  );
}

const BAR_COLORS = ["bg-primary", "bg-accent", "bg-buoy", "bg-chart-2", "bg-muted-foreground"] as const;

function Composition({ product }: { product: Product }) {
  return (
    <Section id="composition-title" title="De quoi c'est fait">
      <div className="space-y-5">
        {product.composition.map((part) => {
          const measured = part.materials.every((m) => m.percent !== null);
          return (
            <div key={part.part}>
              <p className="text-lg font-extrabold">{part.part}</p>
              {measured ? (
                <>
                  <div className="mt-2 flex h-5 overflow-hidden rounded-full" aria-hidden="true">
                    {part.materials.map((material, index) => (
                      <div
                        key={material.name}
                        className={BAR_COLORS[index % BAR_COLORS.length]}
                        style={{ width: `${material.percent ?? 0}%` }}
                      />
                    ))}
                  </div>
                  <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-base">
                    {part.materials.map((material, index) => (
                      <li key={material.name} className="flex items-center gap-2">
                        <span className={cn("size-3 rounded-full", BAR_COLORS[index % BAR_COLORS.length])} aria-hidden="true" />
                        {material.name} <span className="font-bold">{material.percent} %</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {part.materials.map((material) => (
                    <li key={material.name} className="rounded-full bg-secondary px-3 py-1 text-base font-semibold">
                      {material.name}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </Section>
  );
}

function Ocean({ product }: { product: Product }) {
  const share = product.naturalShare;
  if (!share) return null;
  return (
    <section aria-labelledby="ocean-title" className="px-5 py-8">
      <div className="mx-auto grid max-w-5xl gap-6 rounded-3xl bg-ocean p-6 text-primary-foreground sm:p-8 md:grid-cols-[auto_1fr] md:items-center">
        <div className="flex items-center gap-4">
          <Leaf className="size-12" aria-hidden="true" />
          <p className="font-display text-7xl leading-none whitespace-nowrap sm:text-8xl">
            {share.percent} %
          </p>
        </div>
        <div>
          <h2 id="ocean-title" className="text-2xl font-extrabold">
            {share.percent} % {share.label}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-primary-foreground/90">
            Ce que tu mets sur ta planche ou sur ta peau finit en partie dans l'eau. Après ta session,
            dis aussi ce que tu y as vu : tes observations aident Surfrider à demander une eau surveillée
            toute l'année.
          </p>
          <Button asChild variant="buoy" size="xl" className="mt-4 sm:w-auto">
            <Link to="/inscription">Rejoindre Écume</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

function Care({ product }: { product: Product }) {
  return (
    <Section id="care-title" title="Le faire durer">
      <div className="grid gap-4 md:grid-cols-2">
        {product.care.washing && (
          <div className="rounded-3xl bg-secondary p-5">
            <p className="text-lg font-extrabold">Après chaque session</p>
            <p className="mt-2 text-base leading-relaxed">{product.care.washing}</p>
          </div>
        )}
        {product.care.storage && (
          <div className="rounded-3xl bg-secondary p-5">
            <p className="text-lg font-extrabold">Rangement</p>
            <p className="mt-2 text-base leading-relaxed">{product.care.storage}</p>
          </div>
        )}
      </div>
      {product.precautions && (
        <p className="mt-4 flex gap-2 text-base font-semibold">
          <Wrench className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
          {product.precautions}
        </p>
      )}
    </Section>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const mode = pageProfile(product).mode;
  const discount = discountPercent(product.price);
  return (
    <Link
      to="/boutique/$productId"
      params={{ productId: product.id }}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border-2 border-border bg-card transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
    >
      <div className="relative bg-white">
        <img src={product.image} alt="" loading="lazy" className="aspect-square w-full object-contain p-4" />
        {discount !== null && (
          <span className="absolute top-3 right-3 rounded-full bg-buoy px-3 py-1 text-sm font-extrabold text-buoy-foreground">
            −{discount} %
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-bold tracking-widest text-primary uppercase">
          {product.brand} · mode {MODE_LABELS[mode].name}
        </p>
        <p className="mt-1 text-lg leading-snug font-extrabold group-hover:text-primary">{product.shortName}</p>
        <p className="mt-auto pt-3 font-display text-3xl leading-none">{formatPrice(product.price.current)}</p>
      </div>
    </Link>
  );
}

function Related({ related }: { related: Product[] }) {
  return (
    <Section id="related-title" title="Complète ta panoplie">
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {related.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Tools({ children }: { children: ReactNode }) {
  return (
    <section className="px-5 py-4">
      <div className="mx-auto max-w-5xl">{children}</div>
    </section>
  );
}

function Trust({ product }: { product: Product }) {
  return (
    <section className="px-5 pt-4 pb-28 md:pb-12">
      <ul className="mx-auto grid max-w-5xl gap-3 text-base sm:grid-cols-2">
        <li className="flex items-center gap-3 rounded-2xl bg-secondary p-4">
          <RotateCcw className="size-5 shrink-0 text-primary" aria-hidden="true" />
          {product.returns}
        </li>
        {product.warranty && (
          <li className="flex items-center gap-3 rounded-2xl bg-secondary p-4">
            <ShieldCheck className="size-5 shrink-0 text-primary" aria-hidden="true" />
            Garantie {product.warranty}
          </li>
        )}
      </ul>
      <p className="mx-auto mt-6 max-w-5xl text-sm text-muted-foreground">
        Démonstration Nuit de l'Info : prix et descriptions relevés sur decathlon.fr le 4 décembre 2026.
        L'achat se fait sur decathlon.fr.
      </p>
    </section>
  );
}

/** Barre d'achat collée en bas sur mobile, pour les fiches courtes. */
function StickyBuy({ product }: { product: Product }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-border bg-background/95 p-3 shadow-float backdrop-blur md:hidden">
      <div className="mx-auto flex max-w-5xl items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{product.shortName}</p>
          <p className="font-display text-3xl leading-none">{formatPrice(product.price.current)}</p>
        </div>
        <BuyButton product={product} className="w-auto px-4 text-base" />
      </div>
    </div>
  );
}

/** Fiche produit caméléon : l'ordre et la forme des blocs viennent de `pageProfile`. */
export function ProductView({ product, related }: { product: Product; related: Product[] }) {
  const profile = pageProfile(product);

  const render: Record<PageModule, () => ReactNode> = {
    benefits: () => (
      <Benefits product={product} limit={profile.benefitsLimit} title={profile.benefitsTitle} />
    ),
    waterTemp: () => (
      <Tools>
        <WaterTempTool product={product} />
      </Tools>
    ),
    riderWeight: () => (
      <Tools>
        <RiderWeightTool product={product} />
      </Tools>
    ),
    sizes: () => (
      <Tools>
        <SizePicker product={product} />
      </Tools>
    ),
    specs: () => <Specs product={product} mode={profile.mode} />,
    details: () => <Details product={product} open={profile.detailsOpen} />,
    composition: () => <Composition product={product} />,
    ocean: () => <Ocean product={product} />,
    care: () => <Care product={product} />,
    related: () => (related.length > 0 ? <Related related={related} /> : null),
  };

  return (
    <div className="min-h-dvh bg-background" data-mode={profile.mode}>
      <Hero product={product} mode={profile.mode} />
      <main>
        {profile.modules.map((module) => (
          <div key={module} data-module={module}>
            {render[module]()}
          </div>
        ))}
        <Trust product={product} />
      </main>
      <StickyBuy product={product} />
    </div>
  );
}
