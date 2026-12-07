import { describe, expect, it } from "vitest";

import { authErrorMessage } from "@/lib/auth-errors";

describe("authErrorMessage", () => {
  it("explique des identifiants incorrects", () => {
    expect(authErrorMessage("Invalid login credentials")).toBe("E-mail ou mot de passe incorrect.");
  });

  it("explique un e-mail non confirmé", () => {
    expect(authErrorMessage("Email not confirmed")).toContain("lien reçu par e-mail");
  });

  it("donne un message générique sinon", () => {
    expect(authErrorMessage(undefined)).toBe("Une erreur est survenue. Réessaie dans un instant.");
  });
});
