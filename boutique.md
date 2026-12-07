# Boutique — fiche produit caméléon (défi Decathlon, Nuit de l'Info 2026)

Une sous-page « description de produit » qui change de forme selon l'article : une wax ne
se présente pas comme une planche. Pages publiques, sans connexion ni base de données.

## Écrans

| Chemin | Accès | Rôle |
| --- | --- | --- |
| `/boutique` | public | Les 6 produits, avec le mode de fiche de chacun |
| `/boutique/$productId` | public | Fiche caméléon ; identifiant inconnu → page 404 |

Lien « Boutique » dans la barre du haut de l'accueil (`/`).

## Données

- `src/data/products.json` : 6 produits relevés sur decathlon.fr le 4 décembre 2026 (prix,
  promotions, notes, avantages, détails, caractéristiques, composition, entretien, garanties).
- Champs qui pilotent la page : `complexity` (`simple`, `intermediate`, `technical`),
  `waterTempC` et `riderWeightKg` (plages `{min, max}` ou `null`), `naturalShare`, `sizes`,
  `relatedIds`.
- Le poids de la wax (80 g) est déduit du prix au kilo ; l'aileron est vendu par GUNSAILS
  (vendeur partenaire) : pas d'avis, ni de niveau, ni d'entretien sur sa fiche.
- L'achat se fait sur decathlon.fr (bouton « Voir sur decathlon.fr », nouvel onglet).

## Logique caméléon (`src/lib/products.ts`, testée dans `src/test/products.test.ts`)

`pageProfile(product)` renvoie le mode, le ton et la liste ordonnée des blocs. Un bloc
n'apparaît que si le produit a les données qu'il affiche.

| Mode | Produits | Forme de la page |
| --- | --- | --- |
| Express | `simple` (wax, boîte à wax) | Fond clair, 3 atouts, aide température, caractéristiques et détails repliés, barre d'achat collée en bas sur mobile |
| Guide | `intermediate` (chaussons) | Atouts, aide température, choix de la pointure, puis fiche courte |
| Atelier | `technical` (planche, combinaison, aileron) | Bandeau océan sombre, fiche technique en tuiles en tête, outil de calcul, tous les détails dépliés, composition en barres |

Outils :

- **Et sur ton spot ?** (`waterTempVerdict`) : curseur de température de l'eau, zone conseillée,
  verdict ; messages propres à la wax (plus froide / plus chaude).
- **Elle est faite pour toi ?** (`riderWeightVerdict`) : curseur du poids du surfeur pour la
  planche (70 à 95 kg).
- **Pensé pour l'océan** : part d'origine naturelle (wax 100 %, chaussons 85 %) et lien vers
  l'inscription à Écume pour signaler la qualité de l'eau.
- `catalogErrors` vérifie le catalogue : identifiants uniques, produits associés existants,
  plages valides, compositions à 100 %.

## Composants

- `src/components/product/product-view.tsx` : `ProductView`, `ProductCard`, `ShopHeader`.
- `src/components/product/product-tools.tsx` : curseurs et choix de taille.
- Tests d'affichage : `src/test/product-view.test.tsx`.
- `tsconfig.json` : `resolveJsonModule` ajouté pour importer le JSON.
