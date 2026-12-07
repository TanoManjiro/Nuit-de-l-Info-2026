import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SurfriderSection } from "@/components/surfrider-section";
import {
  HOW_STEPS,
  isSurfriderLink,
  SURFRIDER_FIGHTS,
  SURFRIDER_URL,
  SURFRIDER_WATER_URL,
  UNOFFICIAL_NOTICE,
  WHY_FACTS,
} from "@/lib/landing";

describe("isSurfriderLink", () => {
  it("accepte les liens https vers surfrider.eu", () => {
    expect(isSurfriderLink(SURFRIDER_URL)).toBe(true);
    expect(isSurfriderLink(SURFRIDER_WATER_URL)).toBe(true);
  });

  it("refuse http, un autre site ou une adresse invalide", () => {
    expect(isSurfriderLink("http://surfrider.eu/")).toBe(false);
    expect(isSurfriderLink("https://surfrider.eu.example.com/")).toBe(false);
    expect(isSurfriderLink("pas une adresse")).toBe(false);
  });
});

describe("contenu de la page d'accueil", () => {
  it("présente trois constats, trois étapes et trois combats, tous remplis", () => {
    for (const list of [WHY_FACTS, HOW_STEPS, SURFRIDER_FIGHTS]) {
      expect(list).toHaveLength(3);
      for (const item of list) {
        expect(item.title.trim()).not.toBe("");
        expect(item.text.trim()).not.toBe("");
      }
    }
  });

  it("précise que l'app n'est pas officielle", () => {
    expect(UNOFFICIAL_NOTICE).toMatch(/pas une application officielle/);
  });
});

describe("SurfriderSection", () => {
  it("renvoie vers le site de Surfrider dans un nouvel onglet sécurisé", () => {
    render(<SurfriderSection />);
    const section = screen.getByRole("region", { name: /qui est surfrider/i });
    const links = within(section).getAllByRole("link");

    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      SURFRIDER_URL,
      SURFRIDER_WATER_URL,
    ]);
    for (const link of links) {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
      expect(link).toHaveTextContent("(nouvel onglet)");
    }
  });

  it("affiche les trois combats et la mention non officielle", () => {
    render(<SurfriderSection />);
    for (const fight of SURFRIDER_FIGHTS) {
      expect(screen.getByText(fight.title)).toBeInTheDocument();
    }
    expect(screen.getByText(UNOFFICIAL_NOTICE)).toBeInTheDocument();
  });
});
