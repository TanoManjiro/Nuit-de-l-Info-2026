# Boutique — fiche produit caméléon

Module « Boutique » de l'application Écume (défi **Decathlon**, Nuit de l'Info 2026).

**Idée** : une fiche produit qui change de forme selon l'article. Une wax ne se présente pas comme une planche de surf. La page s'adapte donc à la complexité du produit : simple, intermédiaire ou technique.

Les pages sont **publiques** : pas de connexion, pas de base de données. L'achat se fait sur decathlon.fr.

---

## 1. Pages et accès

| Chemin | Accès | Rôle |
| --- | --- | --- |
| `/boutique` | Public | Liste des 6 produits, avec le mode de fiche de chacun |
| `/boutique/$productId` | Public | Fiche produit. Un identifiant inconnu affiche une page 404 |

Accès : lien **« Boutique »** dans la barre du haut de l'accueil (`/`), ou entrée **Boutique** dans le menu.

---

## 2. Les six produits

| Identifiant | Produit | Prix (€) | Mode de fiche |
| --- | --- | --- | --- |
| `wax-eau-froide` | Surf wax d'origine naturelle pour eau froide (10 à 18 °C) | 2,99 | Express |
| `boite-wax-peigne` | Boîte de rangement pour wax + peigne | 4,99 | Express |
| `chaussons-yulex-3mm` | Chaussons en caoutchouc naturel Yulex 3 mm, noir | 34,99 (au lieu de 44,99) | Guide |
| `combinaison-900-5-4-cagoule` | Combinaison 900 néoprène 5/4 mm cagoule, homme | 199,99 (au lieu de 239,99) | Atelier |
| `aileron-weed-powerbox` | Aileron Weed Powerbox | 115,00 | Atelier |
| `planche-mid-length-7-4` | Planche 7'4" mid-length 46 L, blanc | 319,99 (au lieu de 399,99) | Atelier |

Les prix et promotions sont un relevé du 4 décembre 2026 sur decathlon.fr. Ils ne sont pas mis à jour automatiquement.

**Points à savoir** :

- Le poids de la wax (80 g) est déduit de son prix au kilo.
- L'aileron est vendu par **GUNSAILS**, vendeur partenaire : sa fiche n'a donc ni avis, ni niveau, ni conseil d'entretien.

---

## 3. Les trois modes de fiche

Le mode est choisi automatiquement à partir du champ `complexity` du produit.

| Mode | Produits | Forme de la page |
| --- | --- | --- |
| **Express** | `simple` (wax, boîte à wax) | Fond clair, 3 atouts, aide sur la température, caractéristiques et détails repliés. Barre d'achat collée en bas sur mobile. |
| **Guide** | `intermediate` (chaussons) | Atouts, aide sur la température, choix de la pointure, puis une fiche courte. |
| **Atelier** | `technical` (planche, combinaison, aileron) | Bandeau océan sombre, fiche technique en tuiles, outil de calcul, tous les détails dépliés, composition en barres. |

Un bloc n'apparaît que si le produit a les données qu'il affiche. Une fiche sans température de l'eau n'affiche donc pas l'outil de température.

---

## 4. Les outils interactifs

- **« Et sur ton spot ? »** : un curseur de température de l'eau. Il affiche la zone conseillée et un verdict. Pour la wax, le message change selon que l'eau est plus froide ou plus chaude que la zone prévue.
- **« Elle est faite pour toi ? »** : un curseur du poids du surfeur, de 70 à 95 kg, pour la planche. Il affiche un verdict selon le poids choisi.
- **« Pensé pour l'océan »** : la part d'origine naturelle (wax 100 %, chaussons 85 %), avec un lien vers l'inscription à Écume pour signaler la qualité de l'eau.
- **Choix de la pointure** : pour les chaussons (mode Guide).

---

## 5. Ajouter ou modifier un produit

Toutes les données sont dans **`src/data/products.json`**. Champs qui pilotent la page :

| Champ | Rôle |
| --- | --- |
| `id` | Identifiant unique, utilisé dans l'adresse de la fiche |
| `complexity` | `simple`, `intermediate` ou `technical` : choisit le mode |
| `waterTempC` | Plage `{ "min": …, "max": … }` de température de l'eau, ou `null` |
| `riderWeightKg` | Plage de poids du surfeur, ou `null` |
| `naturalShare` | Part d'origine naturelle, en % |
| `sizes` | Liste des tailles disponibles |
| `relatedIds` | Identifiants des produits associés (ils doivent exister) |

**Procédure** :

1. Ajouter le produit dans `products.json` avec un `id` unique.
2. Lancer `npm test` : la fonction `catalogErrors` vérifie les identifiants, les produits associés, les plages de valeurs et les compositions (qui doivent faire 100 %).
3. Corriger les erreurs signalées, puis vérifier la fiche sur `/boutique/<id>`.

---

## 6. Fonctionnement technique

| Fichier | Rôle |
| --- | --- |
| `src/data/products.json` | Catalogue : prix, promotions, notes, avantages, détails, caractéristiques, composition, entretien, garanties. |
| `src/lib/products.ts` | `pageProfile(product)` renvoie le mode, le ton et la liste ordonnée des blocs. Contient aussi `waterTempVerdict`, `riderWeightVerdict` et `catalogErrors`. |
| `src/routes/boutique.index.tsx` | Page de liste. |
| `src/routes/boutique.$productId.tsx` | Page de fiche (identifiant inconnu → 404). |
| `src/components/product/product-view.tsx` | `ProductView`, `ProductCard` et `ShopHeader`. |
| `src/components/product/product-tools.tsx` | Curseurs et choix de taille. |

**Tests** :

- `src/test/products.test.ts` : logique du caméléon, verdicts et catalogue.
- `src/test/product-view.test.tsx` : affichage des fiches.

```sh
npm test
```

**Configuration** : `tsconfig.json` contient `resolveJsonModule`, nécessaire pour importer le fichier JSON du catalogue.

---

## 7. Dépannage

| Problème | Solution |
| --- | --- |
| La fiche affiche une 404 | Vérifier l'identifiant dans l'adresse : il doit correspondre exactement à un `id` de `products.json`. |
| Un outil n'apparaît pas | Vérifier que le produit a bien la plage correspondante (`waterTempC`, `riderWeightKg`) : sinon le bloc est masqué volontairement. |
| Les tests de catalogue échouent | Lire le message de `catalogErrors` : il indique le produit et le champ en cause. |
| Le bouton d'achat ne fait rien | Il ouvre decathlon.fr dans un nouvel onglet. Vérifier que le bloqueur de fenêtres ne l'empêche pas. |
