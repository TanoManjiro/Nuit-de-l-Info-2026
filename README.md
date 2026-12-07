# Écume — Ecume Waterman Spots

Application web mobile-first (375 px) réalisée pour la **Nuit de l'Info 2026**, sur le sujet de la **Surfrider Foundation**.

Elle aide les surfeurs réguliers avant, pendant et après leur session, et collecte leurs observations sur la pollution de l'eau. Elle remplace la fiche papier et sert au plaidoyer européen pour une surveillance de l'eau toute l'année.

**Application en ligne** : https://ecume-waterman-spots.lovable.app

---

## Accès administrateur

Un compte admin est disponible pour l'évaluation et le jury :

| Champ | Valeur |
| --- | --- |
| Adresse e-mail | `osir66600@gmail.com` |
| Mot de passe | `NuitDeLInfo2026` |

Le compte admin donne accès à l'espace **Surfrider** (`/admin`) : indicateurs, graphiques, carte des spots et export CSV.

> ⚠️ Ces identifiants sont écrits en clair dans ce README. Si le dépôt devient public, change le mot de passe après l'événement.

---

## Les trois modules

En plus de l'application de surf, le projet contient trois modules à part entière, chacun avec son README :

| Module | Route | README |
| --- | --- | --- |
| **CyberDéfis** (escape game cyber) | `/cyberdefis` | [README-CYBERDEFIS.md](README-CYBERDEFIS.md) |
| **Évènement** (Traversée sous la Manche) | `/evenement` | [README-EVENEMENT.md](README-EVENEMENT.md) |
| **Boutique** (fiches produits Decathlon) | `/boutique` | [README-BOUTIQUE.md](README-BOUTIQUE.md) |

Le schéma de données, les règles d'accès et la liste complète des écrans de l'application de surf sont dans [architecture.md](architecture.md).

---

## Fonctionnalités principales (application de surf)

- **Spots** (`/spots`) : liste des spots avec houle et vent, détail avec marée, prévision sur 12 h et webcam.
- **Session** (`/session`) : démarrer et arrêter une session, ou saisir une session oubliée (`/session/manuelle`).
- **Questionnaire express** : trois écrans (produits, fréquentation, pollution) affichés après l'arrêt de la session.
- **Historique** (`/historique`) : chiffres clés, graphique des sessions sur 12 mois, détail de chaque session.
- **Profil** (`/profil`) : nom du waterman, pratique, spot favori, badges.
- **Espace Surfrider** (`/admin`) : réservé aux comptes admin.

Les données de houle, de vent et de marée viennent d'Open-Meteo, sans clé d'API.

---

## Lancer le projet en local

Prérequis : Node.js et npm ([installation avec nvm](https://github.com/nvm-sh/nvm#installing-and-updating)).

```sh
npm i             # installer les dépendances
npm run dev       # lancer le serveur de développement
npm test          # lancer les tests (Vitest)
npm run build     # produire la version de production
npm run lint      # vérifier le code
```

---

## Organisation du code

| Dossier | Contenu |
| --- | --- |
| `src/routes/` | Pages, une par fichier (routage par fichiers TanStack Router). Les pages connectées sont dans `_authenticated/`. |
| `src/components/` | Composants d'interface (dont `ui/`, générés par shadcn/ui). |
| `src/lib/` | Logique de calcul en fonctions pures (badges, stats, cyber, boutique, évènement…). |
| `src/test/` | Tests unitaires et d'affichage (Vitest). |
| `src/data/` | Données statiques, dont le catalogue `products.json`. |
| `drizzle/`, `supabase/` | Schéma de base de données et données de démonstration. |
| `public/` | Fichiers publics, dont le service worker `sw.js` (mode hors ligne). |

Règles à respecter : la logique de calcul reste dans `src/lib/` avec ses tests, et les migrations de base de données ne suppriment jamais de données.

---

## Stack technique

- React 19 et TypeScript, TanStack Start et TanStack Router, Vite.
- Tailwind CSS v4 et shadcn/ui.
- Lovable Cloud : base Postgres, authentification par e-mail et mot de passe, sécurité par lignes (RLS).
- Vitest pour les tests.

Le projet a été créé avec [Lovable](https://lovable.dev) : chaque modification faite dans l'éditeur Lovable est versionnée dans ce dépôt.
