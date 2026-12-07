import { createFileRoute } from "@tanstack/react-router";

import { LEGAL_CONTACT, LegalLayout } from "@/components/legal-links";

export const Route = createFileRoute("/confidentialite")({
  head: () => ({ meta: [{ title: "Confidentialité et cookies — Écume" }] }),
  component: Privacy,
});

function Privacy() {
  return (
    <LegalLayout title="Confidentialité et cookies">
      <p>
        Responsable : Équipe Papy2Code (<a href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a>).
        Rien n'est vendu ni utilisé pour de la publicité.
      </p>

      <h2>Ce que nous collectons</h2>
      <ul>
        <li>
          <strong>Compte</strong> : e-mail, mot de passe (haché), nom de waterman, pratique, spot
          favori, badges. But : te connecter et faire fonctionner l'app (exécution du service).
        </li>
        <li>
          <strong>Sessions et observations</strong> : spot, horaires, questionnaire (produits,
          fréquentation, pollution), commentaire, photo facultative. But : ton carnet et les
          statistiques de Surfrider sur la qualité de l'eau (exécution du service).
        </li>
        <li>
          <strong>Symptômes</strong> (donnée de santé, facultative) : uniquement si tu choisis de
          les déclarer ; ce consentement peut être retiré à tout moment.
        </li>
      </ul>
      <p>
        Qui y accède : toi, les comptes Surfrider habilités (lecture seule, espace admin) et notre
        hébergeur Lovable (sous-traitant). Durée : jusqu'à la suppression de ton compte, sur simple
        demande.
      </p>

      <h2>Cookies et stockage sur ton appareil</h2>
      <p>
        Écume n'utilise que des traceurs strictement nécessaires, exemptés de consentement par la
        loi (article 82) : c'est pourquoi il n'y a pas de bandeau cookies.
      </p>
      <ul>
        <li>Connexion à ton compte (stockage local, jusqu'à la déconnexion).</li>
        <li>Tes réglages : langue, mode sombre (stockage local).</li>
        <li>
          Mode hors connexion et progression des mini-jeux (stockage local, effacé à la déconnexion
          pour le cache).
        </li>
        <li>
          Cookie technique de l'hébergeur <code>__dpl</code> (répartition de charge, 24 h).
        </li>
      </ul>
      <p>
        Aucun cookie publicitaire, aucun bouton ou pixel de réseau social, aucun outil de mesure
        d'audience tiers.
      </p>

      <h2>Services externes</h2>
      <p>
        Pour afficher certaines pages, ton navigateur contacte des services qui reçoivent ton
        adresse IP : Google Fonts (polices, toutes les pages), Open-Meteo (houle et vent, pages
        Spots), Decathlon (photos de la boutique), OpenStreetMap (carte de l'espace Surfrider).
      </p>

      <h2>Tes droits</h2>
      <p>
        Accès, rectification, effacement, opposition, limitation, portabilité et retrait du
        consentement : écris à <a href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a>, réponse sous
        un mois. Tu peux aussi saisir la{" "}
        <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener noreferrer">
          CNIL
        </a>
        .
      </p>
    </LegalLayout>
  );
}
