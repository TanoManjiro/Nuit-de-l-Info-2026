import { createFileRoute, Link } from "@tanstack/react-router";

import { LEGAL_CONTACT, LegalLayout } from "@/components/legal-links";

export const Route = createFileRoute("/mentions-legales")({
  head: () => ({ meta: [{ title: "Mentions légales — Écume" }] }),
  component: LegalNotice,
});

function LegalNotice() {
  return (
    <LegalLayout title="Mentions légales">
      <h2>Éditeur</h2>
      <p>
        Écume (scannavis.fr) est édité par l'Équipe Papy2Code, équipe d'étudiants participant à la
        Nuit de l'Info 2026, à titre non commercial. Directeur de la publication : le capitaine de
        l'équipe. Contact : <a href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a>.
      </p>

      <h2>Hébergeur</h2>
      <p>
        Lovable Labs Sweden AB, Regeringsgatan 25, 111 53 Stockholm, Suède (
        <a href="mailto:privacy@lovable.dev">privacy@lovable.dev</a>) : site, base de données et
        fichiers (Lovable Cloud).
      </p>

      <h2>Contenus et crédits</h2>
      <p>
        Données météo-marines : Open-Meteo (CC BY 4.0). Carte : © contributeurs OpenStreetMap.
        Produits et photos de la boutique : Decathlon, à titre de démonstration (aucune vente sur
        Écume). Pour signaler un contenu, écris à l'adresse de contact.
      </p>

      <h2>Données personnelles</h2>
      <p>
        Voir la <Link to="/confidentialite">politique de confidentialité et cookies</Link>.
      </p>
    </LegalLayout>
  );
}
