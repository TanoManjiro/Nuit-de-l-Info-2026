import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProductView } from "@/components/product/product-view";
import { getProduct, pageProfile, relatedProducts, type Product } from "@/lib/products";

function product(id: string): Product {
  const found = getProduct(id);
  if (!found) throw new Error(`produit manquant : ${id}`);
  return found;
}

/** Monte la fiche dans un routeur minimal (les liens ont besoin d'un routeur). */
async function renderView(item: Product) {
  const rootRoute = createRootRoute({
    component: () => <ProductView product={item} related={relatedProducts(item)} />,
  });
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  const view = render(<RouterProvider router={router as never} />);
  await screen.findByRole("heading", { level: 1 });
  return view;
}

function moduleOrder(container: HTMLElement): string[] {
  return [...container.querySelectorAll("[data-module]")].map((el) => el.getAttribute("data-module") ?? "");
}

describe("ProductView", () => {
  it("affiche les blocs dans l'ordre choisi par pageProfile", async () => {
    for (const id of ["wax-eau-froide", "chaussons-yulex-3mm", "planche-mid-length-7-4"]) {
      const item = product(id);
      const { container, unmount } = await renderView(item);
      expect(container.querySelector("[data-mode]")?.getAttribute("data-mode")).toBe(pageProfile(item).mode);
      expect(moduleOrder(container)).toEqual(pageProfile(item).modules);
      unmount();
    }
  });

  it("mode express : 3 atouts visibles et technique repliée", async () => {
    await renderView(product("wax-eau-froide"));
    expect(screen.getByText("Mode Express")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Fiche technique" })).not.toBeInTheDocument();
    expect(screen.getByText("Caractéristiques")).toBeInTheDocument();
  });

  it("mode atelier : le curseur de poids change le verdict", async () => {
    await renderView(product("planche-mid-length-7-4"));
    expect(screen.getByRole("heading", { name: "Fiche technique" })).toBeInTheDocument();
    const slider = screen.getByRole("slider", { name: /ton poids/i });
    expect(screen.getByText("Bon gabarit")).toBeInTheDocument();
    fireEvent.change(slider, { target: { value: "105" } });
    expect(screen.getByText("Volume un peu juste")).toBeInTheDocument();
    expect(screen.queryByText("Bon gabarit")).not.toBeInTheDocument();
  });

  it("le bouton d'achat ouvre decathlon.fr dans un nouvel onglet sécurisé", async () => {
    const item = product("combinaison-900-5-4-cagoule");
    await renderView(item);
    const links = screen.getAllByRole("link", { name: /voir sur decathlon\.fr/i });
    for (const link of links) {
      expect(link).toHaveAttribute("href", item.url);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
    }
  });

  it("le choix de taille est annoncé", async () => {
    await renderView(product("chaussons-yulex-3mm"));
    fireEvent.click(screen.getByRole("button", { name: "42" }));
    expect(screen.getByRole("button", { name: "42" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/Taille 42 choisie/)).toBeInTheDocument();
  });
});
