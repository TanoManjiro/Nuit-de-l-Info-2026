# Évènement — Traversée sous la Manche

Module « Évènement » de l'application Écume (Nuit de l'Info 2026), conçu pour le défi **Getlink Eurotunnel**.

**Idée** : transformer l'application en une traversée sous la Manche. Chaque étape de la traversée change l'interface (ambiance, langue, animation), puis la traversée se termine par une **pause en famille** avec un memory bilingue, jouable sans réseau.

**Routes** :

| Route | Rôle |
| --- | --- |
| `/evenement` | Chronologie de la traversée, bouton de démo, état en direct |
| `/evenement/memory` | Le memory bilingue « Pause en famille » |

Accès : il faut être connecté (page dans `_authenticated/`). Entrée : menu, puis **Évènement** (« Traversée sous la Manche »).

---

## 1. Les six étapes de la traversée

La page `/evenement` affiche les six évènements dans l'ordre. Chacun peut être déclenché à la main.

| # | Évènement | Ce qui change dans l'application |
| --- | --- | --- |
| 1 | **Remous** 🌊 | La navette tangue : une houle traverse l'écran et tout tremble. |
| 2 | **Passage dans le tunnel** 🚇 | Mode sombre, pour reposer les yeux. |
| 3 | **Monde aquatique** 🐠 | Fond bleu et poissons qui se baladent. |
| 4 | **Contrôle britannique** 🇬🇧 | Toute l'application passe en **anglais**. |
| 5 | **Retour côté français** 🇫🇷 | Retour au français et à la lumière. Tout l'état est remis à zéro. |
| 6 | **Pause en famille** 👨‍👩‍👧 | Ouvre le memory (`/evenement/memory`). |

Les textes de chaque étape sont dans `src/lib/i18n.ts`, en français et en anglais, avec les mêmes clés dans les deux langues.

---

## 2. Démo automatique (pour le jury)

1. Ouvrir `/evenement`.
2. Toucher **« Lancer la démo »**.
3. La traversée complète s'enchaîne toute seule : les étapes 1 à 5 se déclenchent avec un délai, puis la pause en famille s'ouvre.
4. Le bouton **« Arrêter »** interrompt la démo à tout moment.

Durée de la démo : environ **23 secondes** (3,5 + 4,5 + 5,5 + 4,5 + 4,5 s), puis l'écran du memory.

> Astuce : pour une démo propre, passer d'abord par « Retour côté français » afin de partir de l'état par défaut.

---

## 3. Mode tunnel, monde aquatique, langue

Ces réglages sont aussi accessibles dans le **menu** de l'application, indépendamment de la démo :

- **Mode tunnel** : interface sombre.
- **Monde aquatique** : fond bleu et poissons.
- **Langue** : français ou anglais.

Un bandeau d'état en haut de la page indique les modes actifs (tunnel, monde aquatique, English).

---

## 4. La secousse (écume)

Sur téléphone, secouer l'appareil fait apparaître une **écume** à l'écran. L'appareil est lu par l'accéléromètre :

- une secousse est détectée quand la variation de mouvement dépasse un seuil ;
- une seule écume est créée par secousse, avec un délai de 1,5 seconde avant la suivante.

Sur ordinateur, il n'y a pas d'accéléromètre : la secousse ne se déclenche donc pas au clavier ou à la souris.

---

## 5. Pause en famille : le memory bilingue

Route : `/evenement/memory`.

**Règles** :

- 16 cartes, soit **8 paires**. Chaque paire associe un mot **français** à sa **traduction anglaise**, avec le même dessin pour aider les plus jeunes.
- Chaque partie tire au hasard une **famille** :
  - **Animaux** : poisson, crabe, pieuvre, dauphin, baleine, tortue, requin, calamar.
  - **Sports nautiques** : surf, plongée, natation, voile, aviron, water-polo, canoë, kitesurf.
- On retourne deux cartes. Si elles forment une paire, elles restent visibles. Sinon, elles se retournent.
- La partie se termine quand les 8 paires sont trouvées. Le compteur de coups donne le score.

**Fonctionnement** :

- Le mélange utilise une graine (un nombre au hasard qui permet de reproduire un mélange pour les tests).
- Tout le jeu tourne **sans réseau**.

Fichier principal : `src/lib/memory.ts`.

---

## 6. Fonctionnement hors ligne

La traversée peut se faire sans réseau (tunnel, etc.). L'application le gère ainsi :

- **Service worker** (`public/sw.js`) : il met en cache les pages et les ressources. Il n'est enregistré qu'en **production**, jamais dans l'aperçu de l'éditeur Lovable.
- **Cache des requêtes** : les réponses réussies sont gardées dans le navigateur pendant **24 heures** (`OfflineQuerySync`).
- **Déconnexion** : le cache est vidé à la déconnexion.
- Un bandeau « Hors connexion » s'affiche quand le réseau est coupé.

Pendant le tunnel, les spots et l'historique restent consultables.

---

## 7. Pour les développeurs

| Fichier | Rôle |
| --- | --- |
| `src/lib/crossing.ts` | État de l'interface et les six évènements, en fonctions pures (`applyCrossingEvent`, `parseCrossingState`, `isShake`). |
| `src/lib/i18n.ts` | Textes FR et EN. Les deux dictionnaires doivent avoir **exactement** les mêmes clés (TypeScript le vérifie). |
| `src/lib/memory.ts` | Règles du memory : familles, paquet mélangé, retournement, paires trouvées. |
| `src/components/crossing-provider.tsx` | Fournisseur racine : tunnel, mode sombre, langue, remous, écume et messages réseau. |
| `src/routes/_authenticated/evenement.index.tsx` | Page de la traversée et démo. |
| `src/routes/_authenticated/evenement.memory.tsx` | Page du memory. |
| `public/sw.js` | Service worker (mise en cache hors ligne). |
| `src/lib/offline-cache.ts` | Sauvegarde des requêtes pendant 24 h. |
| `src/lib/ocean-effects.ts` | Effets visuels (poissons, écume) et générateur aléatoire `seededRandom`. |

**Tests** : `src/test/crossing.test.ts`, `src/test/memory.test.ts`, `src/test/ocean-effects.test.tsx`, `src/test/app-routing.test.tsx`.

Pour lancer les tests de ce module :

```sh
npm test
```

**Règle à respecter** : toute nouvelle phrase d'interface doit exister en français **et** en anglais dans `src/lib/i18n.ts`. Sinon, le passage au contrôle britannique affiche un texte manquant.

---

## 8. Dépannage

| Problème | Solution |
| --- | --- |
| La démo ne se lance pas | Recharger la page et vérifier qu'aucune démo n'est déjà en cours. |
| L'interface reste en anglais | Passer par « Retour côté français » ou le réglage de langue du menu. |
| Le mode sombre reste activé | Déclencher « Retour côté français » ou désactiver le mode tunnel dans le menu. |
| La secousse ne fait rien | Vérifier que le téléphone autorise le mouvement et que l'application est ouverte en production. |
| Le memory ne se charge pas hors ligne | Ouvrir une première fois la page en ligne, puis réessayer. |
