# CyberDéfis — escape game cyber

Module « Cyber Escape Challenge » de l'application Écume (Nuit de l'Info 2026).

**Scénario** : un pirate a caché l'accès aux relevés de pollution de la côte derrière trois verrous. Il faut résoudre les trois énigmes, reconstituer l'URL secrète et décrocher le badge **« cyber_escape »**.

**Durée estimée** : 20 à 40 minutes selon l'aisance avec les outils de base (décodage, clavier, navigateur).

---

## 1. Accès

1. Se connecter à l'application (un compte est nécessaire).
2. Ouvrir le menu, puis **CyberDéfis**. La mission est aussi accessible directement sur `/cyberdefis`.

Les pages cachées (`/cyberdefis/planche`, `/ndi/…`) ne sont pas dans les menus : il faut les trouver ou les deviner.

---

## 2. Règles du jeu

- Il y a **trois énigmes** à résoudre, puis une **URL finale** à atteindre.
- La progression (nombre d'énigmes résolues sur 3) s'affiche en haut de la mission.
- Les réponses sont vérifiées dans le navigateur. Une mauvaise réponse n'a aucune conséquence : on peut essayer autant de fois qu'on veut.
- Le bouton **« Recommencer la mission »** remet la progression à zéro.

---

## 3. Solution complète (pas à pas)

Ce chapitre donne toutes les réponses. Pour garder le plaisir de la recherche, n'ouvre cette partie qu'en cas de blocage.

### Étape 1 — « Le message brouillé » (énigme 1)

**Indice affiché** : « connaissez vous César et ASCII ? »

1. Toucher le bloc hexadécimal pour copier le message chiffré.
2. Chaque paire de caractères est un octet en hexadécimal (`4D` = 77, `65` = 101…). Les convertir en caractères ASCII.
3. Les lettres sont décalées de **César ← 3** : pour retrouver le texte, chaque lettre recule de 3 rangs dans l'alphabet (`D` → `A`, `G` → `D`).
4. Le texte décodé est en français et décrit un objet que les surfeurs utilisent pour glisser sur l'eau.
5. **Réponse : `planche`** (sans majuscule, sans article, sans accent à retenir : la normalisation les ignore).

> Point d'attention : une vingtaine de paires du message ne sont pas de l'hexadécimal valide (`6I`, `2H`, `6G`…). Le message reste lisible, mais décoder à la main demande un peu d'interprétation. Voir la section « Pour les développeurs ».

### Étape 2 — « Le cadenas à 3 chiffres » (énigme 2)

**Indice affiché** : « Tu peux tout essayer… ou chercher le code dans la page cachée ». Une recherche de code sans le savoir s'appelle du *brute force* en cybersécurité.

1. Deux options :
   - **Option A (la bonne)** : ouvrir la page cachée `/cyberdefis/planche` (voir la section 4). La case **« Bruteforce »** affiche le code **`632`**.
   - **Option B (la longue)** : essayer les 1 000 combinaisons de `000` à `999`.
2. Saisir `632` et valider. Le cadenas s'ouvre et révèle un papier.
3. **Le papier contient : `182`**. C'est le numéro d'une case du tableau caché (étape 4).

### Étape 3 — « La porte » (énigme 3)

**Indice affiché** : une porte d'arcade qui ne connaît que les flèches et qui indique une case du tableau.

1. Saisir la séquence **Konami sans B ni A** : **↑ ↑ ↓ ↓ ← → ← →** (8 flèches).
   - Sur ordinateur, les flèches du clavier fonctionnent.
   - Sur téléphone, utiliser les boutons fléchés.
   - La séquence se remet à zéro après 8 flèches. Le bouton « Effacer » permet de recommencer.
2. Si la séquence est juste, la porte s'ouvre et affiche **`NWQ¤`** : c'est la case à regarder dans le tableau.
3. Si elle est fausse, la porte affiche `ᛊᚢᚱᚠ` et renvoie vers une page « Mauvaise porte » (indice : cette case est un piège).
4. Une fois l'énigme 3 résolue, la case **`NWQ¤`** du tableau révèle le début de l'URL : **`https/scannavis/ndi`**.

> Indice visuel : la case **`wax`** du tableau caché affiche le combo Konami en flèches.

### Étape 4 — L'URL finale

1. Dans le tableau caché, la case **`182`** dit : « ça finira par `/papy2code` ».
2. L'URL complète est donc **`https://scannavis…/ndi/papy2code`** (le domaine commence par `scannavis`, le chemin est `/ndi/papy2code`).
3. Ouvrir cette adresse. La page affiche **« Mission accomplie »** et attribue le badge **cyber_escape**.

> Une URL invalide sur le même domaine affiche la page « Il n'y a rien ici ». Ce n'est pas une erreur : c'est un leurre.

---

## 4. Le tableau caché (`/cyberdefis/planche`)

Le tableau est accessible depuis la page `/cyberdefis/planche`, sans lien dans les menus. Il contient 16 cases.

| Case | Type | Ce qui se passe |
| --- | --- | --- |
| `planche` | Leurre | « Il n'y a rien ici » |
| `compétion` | Leurre | « Il n'y a rien ici » |
| `plastique` | Lien externe | Ouvre une page Wikipédia (code Konami) |
| `NWQ¤` | Porte | Révèle le début de l'URL, uniquement après l'énigme 3 |
| `Surfrider` | Lien externe | Ouvre surfrider.fr |
| `182` | Texte | Affiche « ça finira par /papy2code » |
| `Bruteforce` | Code | Affiche **632** (code de l'énigme 2) |
| `plage` | Lien externe | Ouvre une vidéo |
| `ᚲᛟᛞᛖᛗᛁᛏᛁᛟᚾ` | Lien externe | Ouvre une page Wikipédia (matériel de surf) |
| `wax` | Combo | Affiche la séquence Konami en flèches |
| `?????` | Leurre | « Il n'y a rien ici » |
| `サーフ` | Lien externe | Ouvre une vidéo |
| `tortue` | Lien externe | Ouvre une vidéo |
| `ᔑᑎ⚍⚍` | Lien externe | Ouvre une vidéo |
| `Voile` | Lien externe | Ouvre une vidéo |
| `ᛊᚢᚱᚠ` | Mauvaise porte | Renvoie vers « Mauvaise porte » |

Les cases « lien externe » ouvrent un nouvel onglet. Les cases « leurre » ne mènent à rien : elles servent à noyer les vraies pistes.

---

## 5. Récapitulatif des réponses

| Énigme | Réponse | Où la trouver |
| --- | --- | --- |
| 1. Le message brouillé | `planche` | Décoder le message (César −3, puis hexadécimal) |
| 2. Le cadenas | `632` | Case « Bruteforce » du tableau caché |
| 3. La porte | ↑ ↑ ↓ ↓ ← → ← → | Case « wax » du tableau (combo) |
| URL finale | `…/ndi/papy2code` | Case « 182 » du tableau, après le papier |

---

## 6. Pour les développeurs

| Fichier | Rôle |
| --- | --- |
| `src/lib/cyber.ts` | Toutes les règles en fonctions pures : vérification par empreinte SHA-256, chiffrement XOR, séquence Konami, tableau, progression. |
| `src/routes/_authenticated/cyberdefis.index.tsx` | Page de mission et les trois énigmes. |
| `src/routes/_authenticated/cyberdefis.planche.index.tsx` | Tableau caché. |
| `src/routes/_authenticated/cyberdefis.planche.$caseId.tsx` | Page de chaque case. |
| `src/routes/_authenticated/ndi.$.tsx` | Page finale (URL `/ndi/*`) et attribution du badge. |
| `src/components/cyber-door.tsx` | Porte en 3D (CSS). |
| `src/lib/badges-data.ts` | `awardCyberBadge` : écrit le badge sur la page finale uniquement. |
| `src/test/cyber.test.ts` | Tests des règles. |

**Principe de sécurité** : les bonnes réponses ne sont jamais écrites en clair dans le code. On compare des empreintes SHA-256, et les messages secrets sont chiffrés en XOR avec une clé dérivée de la réponse qui les débloque. Lire le code ne suffit donc pas à finir la mission.

**Progression** : elle est gardée dans le navigateur, par surfeur. La fonction `solvedCount` compte les trois énigmes (la page finale n'en fait pas partie).

**Point d'attention pour l'équipe** : la constante `ENIGME_1_CIPHER` (dans `src/lib/cyber.ts`) contient une vingtaine de paires qui ne sont pas de l'hexadécimal valide. Les corriger demande de connaître le texte original, et il faudra alors recalculer la vérification si la réponse change. La réponse `planche` et son empreinte, elles, ne bougent pas.

**Badge** : le badge `cyber_escape` n'est attribué que sur la page finale. Si l'attribution échoue (réseau), elle est retentée à la prochaine visite de cette page.

---

## 7. Dépannage

| Problème | Solution |
| --- | --- |
| Le cadenas ne s'ouvre pas | Vérifier qu'il y a bien trois chiffres. Le code est `632`. |
| La séquence Konami ne marche pas | Vérifier qu'il n'y a que 8 flèches (pas de B ni de A). Utiliser « Effacer » puis recommencer. |
| Les flèches du clavier ne répondent pas | Cliquer en dehors d'un champ de texte, puis recommencer. |
| L'URL finale affiche « Il n'y a rien ici » | Vérifier le chemin exact : `/ndi/papy2code`. |
| Je veux tout recommencer | Bouton « Recommencer la mission » en bas de la page. |
