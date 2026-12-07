import { createFileRoute, notFound } from "@tanstack/react-router";

import { ProductView } from "@/components/product/product-view";
import { getProduct, relatedProducts } from "@/lib/products";

export const Route = createFileRoute("/boutique/$productId")({
  loader: ({ params }) => {
    const product = getProduct(params.productId);
    if (!product) throw notFound();
    return { product, related: relatedProducts(product) };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Produit introuvable — Écume" }] };
    const { product } = loaderData;
    const title = `${product.shortName} — Boutique Écume`;
    return {
      meta: [
        { title },
        { name: "description", content: product.tagline },
        { property: "og:title", content: title },
        { property: "og:description", content: product.tagline },
        { property: "og:image", content: product.image },
      ],
    };
  },
  component: ProductPage,
});

function ProductPage() {
  const { product, related } = Route.useLoaderData();
  // `key` : changer de produit depuis la panoplie remet les outils à zéro.
  return <ProductView key={product.id} product={product} related={related} />;
}
