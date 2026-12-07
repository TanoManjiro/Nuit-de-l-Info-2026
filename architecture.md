# Architecture — Écume

Application web mobile-first (375 px) pour la Nuit de l'Info, sujet Surfrider Foundation :
accompagner les surfeurs réguliers avant, pendant et après leur session, et collecter leurs
observations sur la pollution de l'eau (remplace la fiche papier, sert au plaidoyer européen
pour une surveillance de l'eau toute l'année).

## Stack

- React 19 + TypeScript, TanStack Start / TanStack Router (routes par fichiers dans `src/routes/`), Vite.
- Tailwind CSS v4 (jetons de design dans `src/styles.css`) + shadcn/ui.
- Lovable Cloud (base Postgres, authentification e-mail + mot de passe, RLS).
- Vitest (`npm test`).

## Règles générales

- Mobile-first, navigation par barre d'onglets en bas : Spots, Session, Historique, Profil.
- Toute la logique de calcul vit dans `src/lib/` en fonctions pures, testées dans `src/test/`.
- Les migrations sont non destructives (ajouts uniquement).
- Ce fichier est mis à jour dès que le schéma ou les règles changent.

## Écrans

| Chemin | Accès | Rôle |
| --- | --- | --- |
| `/` | public | Accueil : en 3 lignes, à quoi sert l'app et pourquoi Surfrider en a besoin, puis « Créer un compte » et « Se connecter ». Un surfeur déjà connecté est envoyé sur `/spots` |
| `/auth` | public | Connexion |
| `/inscription` | public | Inscription (nom, pratique, e-mail, mot de passe) |
| `/spots` | connecté | Liste des spots, favori en premier, avec résumé houle + vent |
| `/spots/$spotId` | connecté | Détail : houle, vent, marée, prévision 12 h, webcam, « Démarrer une session ici » |
| `/session` | connecté | Série de semaines en haut. Sans session : spot proposé + « Start ». Session en cours : chrono + « Stop ». `?spot=<id>` présélectionne un spot |
| `/session/manuelle` | connecté | « J'ai oublié de lancer l'app » : session passée avec début et fin saisis |
| `/session/$sessionId/questionnaire` | connecté | Questionnaire express en 3 écrans (produits, fréquentation, pollution), affiché après Stop. `?retour=historique` : retour au détail de la session après l'envoi |
| `/session/$sessionId/enregistree` | connecté | Après le questionnaire : « Merci ! » avec la durée. Si le questionnaire est passé : « Session enregistrée » + « Questionnaire à compléter » |
| `/historique` | connecté | 4 chiffres clés, graphique des sessions par mois (12 mois), liste des sessions |
| `/historique/$sessionId` | connecté | Détail d'une session : réponses, photo, symptômes ; compléter ou modifier le questionnaire, déclarer les symptômes |
| `/admin` | admin | Espace Surfrider : filtres, indicateurs, graphiques, carte des spots, export CSV. Un surfeur est renvoyé vers `/spots` |
| `/profil` | connecté | Nom du waterman, type de pratique, spot favori, grille des badges, déconnexion |

Les écrans connectés sont sous `src/routes/_authenticated/` : `route.tsx` vérifie la session
(redirige vers `/auth` sinon) et affiche la barre d'onglets. Un cinquième onglet « Surfrider »
s'ajoute pour les comptes admin ; `/admin` s'affiche en pleine largeur sur ordinateur.

## Animation de chargement

- Machine à café : paquet npm `chargement-litha-equipe-papy2code` 1.0.0 (MIT, défi Litha, équipe Papy2Code), image fournie par le paquet. Couleurs d'Écume passées par l'option `theme` (`src/lib/coffee-loading.ts`), retouches de mise en page dans `src/styles.css`.
- `src/lib/loading-controller.ts` coordonne une seule fenêtre après 350 ms d’attente ; tests dans `src/test/loading-controller.test.ts`.
- `NavigationLoading` observe les changements de page, pas les préchargements ni les actualisations en arrière-plan. Les indicateurs météo des spots restent discrets.
- Start, Stop, session manuelle et envoi du questionnaire passent par `withCoffeeLoading` : fermeture avant confirmations, redirections et badges ; fermeture immédiate en cas d’échec.
- Remplissage indéterminé sans pourcentage, thème hérité des jetons d’Écume, focus clavier et réduction des animations. Aucune modification des tables ni des droits.

## Conditions (houle, vent, marée)

- Sources, appelées directement depuis le navigateur, sans clé :
  - Open-Meteo Marine (`https://marine-api.open-meteo.com/v1/marine`) : `wave_height`,
    `wave_period`, `wave_direction`, `sea_level_height_msl` (marée, si disponible).
  - Open-Meteo Forecast (`https://api.open-meteo.com/v1/forecast`) : `wind_speed_10m`,
    `wind_direction_10m`, en km/h.
- Une requête React Query par spot (`conditionsQueryOptions`, clé `["conditions", spotId]`),
  partagée entre la liste et le détail, gardée en cache 30 minutes.
- Les deux services sont indépendants : si un seul répond, ses valeurs s'affichent et les autres
  sont remplacées par « — ». Si aucun ne répond, un message d'erreur avec « Réessayer » s'affiche.
- Rien n'est enregistré en base : aucune donnée de conditions n'est stockée.
- Directions sur 8 points en français (N, NE, E, SE, S, SO, O, NO) ; hauteurs avec 1 décimale
  et virgule (« 1,5 m ») ; heures affichées dans le fuseau du téléphone.

## Sessions (Start / Stop)

- Date, heure de début, heure de fin, durée, ville et spot sont remplis automatiquement.
- Choix du spot, par ordre de priorité (`chooseSpotId`) : choix fait à la main dans la liste,
  spot demandé depuis sa fiche (`?spot=`), spot le plus proche d'après le GPS
  (`navigator.geolocation` + formule de Haversine), spot favori. GPS refusé ou indisponible :
  le spot favori est présélectionné.
- **Start** crée une ligne `sessions` : `status = 'in_progress'`, `started_at = maintenant`,
  `spot_id`, `city` = ville du spot.
- **Une seule session en cours par surfeur** (index unique partiel
  `sessions_one_in_progress_per_user`). Elle est relue en base à chaque ouverture de l'onglet :
  le chrono se calcule depuis `started_at` et continue donc après fermeture de l'app.
- **Stop** renseigne `ended_at`, `duration_minutes` (arrondie à la minute) et
  `status = 'completed'`, puis ouvre l'écran « Session enregistrée ».
- **Session oubliée** : début et fin saisis à la main, enregistrée directement en `completed`.
  Refusée si la fin est avant ou égale au début, ou dans le futur.

## Questionnaire express et symptômes

- Affiché après **Stop** (et après une session oubliée), en 3 écrans avec progression 1/3, 2/3,
  3/3, uniquement des boutons ; aucun champ n'est obligatoire.
  1. Produits utilisés : crème solaire, parfum/déodorant, crème hydratante, maquillage, essence,
     cigarette, engrais/pesticides, peintures, autre, aucun.
  2. Fréquentation : baigneurs, autres pratiquants, bateaux de pêche, bateaux de loisir, voiliers,
     chacun sur les paliers `0`, `1-5`, `6-20`, `20+` (défaut `0`).
  3. Pollution visible : déchets plastiques, gros déchets, mousse, odeur, eau trouble/colorée,
     hydrocarbures, aucune ; photo et commentaire (500 caractères max) facultatifs.
- « Aucun » est exclusif des autres produits, « aucune » des autres pollutions : les cocher
  décoche le reste, et inversement (`toggleChoice`, vérifié par `validateReport`).
- Les réponses sont stockées sous forme de codes (`creme_solaire`, `dechets_plastiques`, … voir
  `src/lib/report.ts`) dans `session_reports`, une fiche par session (remplacée si on y revient).
- **Passer** : la session reste enregistrée sans fiche ; elle apparaît comme « Questionnaire à
  compléter » (carte sur l'onglet Session, les 3 plus récentes).
- **Photo** : espace de stockage privé `session-photos` (images, 10 Mo max), rangée dans
  `<id du surfeur>/<id de session>.<extension>`. `session_reports.photo_url` contient cet
  emplacement, pas une adresse publique.
- **Symptômes** : pour chaque session terminée depuis moins de 72 h sans symptômes renseignés
  (`isSymptomPromptDue`), l'onglet Session affiche « Comment tu te sens depuis ta session ? »
  (otite, gastro, irritation de la peau, rien à signaler — ce dernier exclusif, code `aucun`).
  La réponse va dans `session_symptoms` ; la carte disparaît après réponse ou après 72 h.

## Historique et statistiques

- Seules les sessions terminées (`status = 'completed'`) comptent, lues en une requête
  (`historyQueryOptions`, clé `["sessions", "history", userId]`), la plus récente en premier.
- Chiffres clés (`src/lib/stats.ts`) : sessions du mois en cours, sessions au total, temps total
  dans l'eau (hh:mm), spot le plus fréquenté (à égalité : celui de la session la plus récente).
- Graphique (recharts) : sessions par mois sur les 12 derniers mois, mois en cours inclus,
  toujours 12 barres même vides. Les mois suivent l'heure du téléphone.
- Liste : date, spot, durée ; « Pollution signalée » si la fiche contient autre chose que
  `aucune`, « Symptômes » si la déclaration contient autre chose que `aucun` ; bouton
  « Questionnaire à compléter » tant qu'aucune fiche n'existe.
- Détail : toutes les réponses, la photo (adresse temporaire d'une heure, l'espace reste privé),
  le questionnaire à compléter ou à modifier, et les symptômes, déclarables à tout moment depuis
  cet écran (une seule déclaration par session).
- Aucune table ni règle d'accès nouvelle : l'historique lit les tables existantes.

## Série et badges

- **Série** : nombre de semaines consécutives (lundi → dimanche, heure de Paris) avec au moins
  une session terminée. La semaine en cours sans session ne casse pas la série tant qu'elle
  n'est pas terminée. Affichée en haut de l'onglet Session (« 🔥 4 semaines d'affilée »).
- **Badges** (codes stockés dans `user_badges.badge_code`, règles dans `src/lib/badges.ts`) :

  | Code | Nom affiché | Condition |
  | --- | --- | --- |
  | `first_session` | Première vague | 1 session terminée |
  | `ten_sessions` | Habitué | 10 sessions terminées |
  | `fifty_hours` | 50 heures | 50 h dans l'eau (3000 minutes) |
  | `winter_rider` | Rider d'hiver | 1 session commencée en décembre, janvier ou février |
  | `sentinel` | Sentinelle | 5 questionnaires avec une pollution signalée (« aucune » ne compte pas) |
  | `health_reporter` | Veilleur santé | symptômes renseignés sur 5 sessions (« rien à signaler » compte) |
  | `loyal` | Fidèle | série de 4 semaines, en cours ou passée |
  | `full_report` | Rapport complet | 10 questionnaires complets : au moins une réponse aux produits et à la pollution (« aucun » / « aucune » comptent) |

- **Vérification** après chaque Stop (et session oubliée), chaque questionnaire envoyé et chaque
  réponse symptômes (`useBadgeCheck`) : les sessions et les badges sont relus en base, les badges
  mérités mais absents sont insérés dans `user_badges`, et chaque badge réellement inséré
  déclenche une animation plein écran courte (3,5 s, ou « Continuer »).
- **Pas de doublon** : contrainte unique `(user_id, badge_code)` et insertion qui ignore les
  conflits ; seul l'appel qui a inséré la ligne affiche l'animation, donc une seule fois.
- Un badge obtenu reste acquis, même si la série retombe ensuite.
- **Profil** : grille des 8 badges, obtenus en couleur avec leur date, les autres en gris avec la
  condition et la progression (« 6/10 sessions », plafonnée à la cible).
- Aucune table ni règle d'accès nouvelle : `user_badges` et ses règles existaient déjà.

## Espace Surfrider (`/admin`)

- Réservé aux comptes ayant le rôle `admin` dans `user_roles`. L'onglet et la redirection ne sont
  qu'un confort d'affichage : ce sont les règles d'accès de la base qui décident, un surfeur qui
  forcerait l'adresse ne recevrait que ses propres lignes.
- **Passer un compte en admin** (le rôle n'est pas dans `profiles`, voir `user_roles` plus bas ;
  la commande du cahier des charges `update profiles set role = 'admin'` ne s'applique donc pas) :

  ```sql
  insert into public.user_roles (user_id, role)
  values ('<uuid>', 'admin')
  on conflict (user_id, role) do nothing;
  ```

  `<uuid>` est l'identifiant du compte (`profiles.id`). Retirer le rôle :
  `delete from public.user_roles where user_id = '<uuid>' and role = 'admin';`
- Données : toutes les sessions terminées, lues par pages de 1000 (`adminSessionsQueryOptions`),
  puis filtrées dans le navigateur. Les filtres sont dans l'adresse (`?du=`, `?au=`, `?spot=`,
  `?pratique=`) ; la période s'entend bornes incluses.
- Dates, heures, mois et saison sont calculés **en heure de Paris** (`src/lib/paris-time.ts`),
  quel que soit le fuseau de l'ordinateur qui consulte.
- Indicateurs : nombre de sessions, surfeurs actifs (comptes distincts), temps total d'exposition
  (hh:mm), % de sessions avec pollution signalée, % de sessions suivies de symptômes. Les deux
  pourcentages sont calculés **sur toutes les sessions de la sélection**, y compris celles sans
  questionnaire ou sans déclaration ; « aucune » et « rien à signaler » ne comptent pas.
- Graphiques (recharts) : sessions par mois, du premier au dernier mois de la sélection, avec les
  mois hors saison estivale (octobre à mai, `isOffSeason`) mis en évidence ; répartition des
  symptômes ; pollutions les plus signalées (nombre de sessions par code).
- Carte (react-leaflet, fond OpenStreetMap) : un cercle par spot, rayon croissant avec le nombre
  de sessions, couleur selon le taux de pollution signalée : moins de 15 %, 15 à 40 %, plus de
  40 %, gris sans session. Un tableau reprend les mêmes chiffres.
- **Export CSV** (`buildSessionsCsv`) : les sessions de la sélection, une ligne par session,
  séparateur point-virgule, UTF-8 avec BOM, fins de ligne CRLF. Colonnes : Ville, Spot, Nom du
  waterman, Date, Heure de début, Heure de fin, Durée (hh:mm), Produits, Baigneurs, Pratiquants,
  Bateaux de pêche, Bateaux de loisir, Voiliers, Pollutions, Symptômes. Listes en libellés
  français joints par `|` ; champs vides sans questionnaire ou sans déclaration.
  - Les paliers sont écrits `1 à 5` et `6 à 20` (au lieu de `1-5`, `6-20`) : Excel les
    transformerait en dates.
  - Un texte commençant par `=`, `+`, `-` ou `@` est précédé d'une apostrophe, pour qu'un nom de
    waterman ne soit jamais exécuté comme une formule.
- Aucune table ni règle d'accès nouvelle : la lecture par les admins existait déjà.

## Données de démonstration

- `supabase/seed_demo.sql` : 5 surfeurs fictifs (Maïté, Yann, Inès, Lucas, Chloé), 60 sessions
  terminées réparties sur les 12 derniers mois et les 6 spots, 56 questionnaires et 45
  déclarations de symptômes. Les dates sont calculées à partir du jour où le script est lancé.
- Rejouable sans risque : identifiants fixes (`d0000000-…` pour les comptes, `d1000000-…` pour
  les sessions), rien n'est inséré deux fois, rien n'est supprimé ni modifié ailleurs.
- Les comptes fictifs ne peuvent pas se connecter (pas de mot de passe, compte suspendu,
  adresses en `@ecume.invalid`). La commande pour tout retirer est en tête du fichier.
- Après connexion ou inscription, l'app ouvre l'onglet Spots.

## Schéma de données

Valeurs des champs `*_level` : `'0'`, `'1-5'`, `'6-20'`, `'20+'` (voir `src/lib/levels.ts`).

### profiles
| Colonne | Type | Notes |
| --- | --- | --- |
| id | uuid, PK | = `auth.users.id`, suppression en cascade |
| display_name | text | nom du waterman |
| practice_type | text | `surf`, `bodyboard`, `kitesurf`, `windsurf`, `paddle`, `autre` (défaut `surf`) |
| favorite_spot_id | uuid, nullable | → `spots.id` |
| created_at | timestamptz | |

Créé automatiquement à l'inscription par le déclencheur `on_auth_user_created`
(fonction `handle_new_user`), qui reprend le nom et la pratique saisis à l'inscription.

### user_roles
| Colonne | Type | Notes |
| --- | --- | --- |
| id | uuid, PK | |
| user_id | uuid | → `auth.users.id` |
| role | `app_role` | `surfer` (défaut) ou `admin` ; unique (user_id, role) |

**Écart volontaire par rapport au cahier des charges** : le rôle n'est pas une colonne de
`profiles`. Un surfeur peut modifier sa propre ligne de profil ; s'il y trouvait son rôle, il
pourrait se nommer admin. Le rôle est donc dans une table à part, en lecture seule pour
l'application, attribué `surfer` à l'inscription. `has_role(user_id, role)` sert aux règles d'accès.

### spots
| Colonne | Type |
| --- | --- |
| id | uuid, PK |
| name | text, unique |
| city | text |
| latitude, longitude | double precision |
| webcam_url | text, nullable |

Spots de départ : Biarritz Grande Plage (43.4832, -1.5586), Biarritz Côte des Basques
(43.4775, -1.5675), Anglet Les Cavaliers (43.5230, -1.5290), Hossegor La Gravière
(43.6680, -1.4440), Lacanau Océan (45.0010, -1.2020), La Torche (47.8380, -4.3500).

### sessions
| Colonne | Type | Notes |
| --- | --- | --- |
| id | uuid, PK | |
| user_id | uuid | → `profiles.id`, défaut = utilisateur connecté |
| spot_id | uuid, nullable | → `spots.id` |
| city | text, nullable | |
| started_at | timestamptz | défaut maintenant |
| ended_at | timestamptz, nullable | |
| duration_minutes | integer, nullable | ≥ 0 |
| status | text | `in_progress` (défaut) ou `completed` |
| created_at | timestamptz | |

Index unique partiel `sessions_one_in_progress_per_user` sur `user_id` quand
`status = 'in_progress'` : une seule session en cours par surfeur.

### session_reports (une fiche par session)
| Colonne | Type | Notes |
| --- | --- | --- |
| id | uuid, PK | |
| session_id | uuid, unique | → `sessions.id` |
| products | text[] | |
| swimmers_level, water_users_level, boats_fishing_level, boats_leisure_level, boats_sail_level | text | paliers `*_level` |
| pollution | text[] | |
| photo_url | text, nullable | |
| comment | text, nullable | |
| created_at | timestamptz | |

### session_symptoms (une déclaration par session)
| Colonne | Type | Notes |
| --- | --- | --- |
| id | uuid, PK | |
| session_id | uuid, unique | → `sessions.id` |
| symptoms | text[] | parmi `otite`, `gastro`, `irritation_peau`, `aucun` |
| reported_at | timestamptz | |

### user_badges
| Colonne | Type | Notes |
| --- | --- | --- |
| id | uuid, PK | |
| user_id | uuid | → `profiles.id` |
| badge_code | text | unique (user_id, badge_code) |
| earned_at | timestamptz | |

## Règles d'accès (RLS, activée sur toutes les tables)

- Chaque surfeur lit et écrit uniquement ses propres lignes (`profiles`, `sessions`,
  `user_badges` par `user_id` ; `session_reports` et `session_symptoms` via la session parente).
- Un compte ayant le rôle `admin` lit toutes les lignes (lecture seule sur celles des autres).
- `spots` : lecture pour tout utilisateur connecté, aucune écriture depuis l'application.
- `user_roles` : chacun lit son propre rôle, les admins lisent tout ; aucune écriture depuis l'application.
- Photos (`session-photos`, privé) : chaque surfeur ajoute, lit, remplace et supprime uniquement
  les fichiers de son propre dossier ; un admin lit toutes les photos.
- Aucun accès sans connexion.

## Logique pure (`src/lib/`) et tests (`src/test/`)

| Fichier | Contenu |
| --- | --- |
| `levels.ts` | Paliers `*_level` |
| `practice.ts` | Types de pratique et libellés |
| `conditions.ts` | Boussole, formats, extraction des 12 prochaines heures, tendance de marée, adresses Open-Meteo |
| `conditions-data.ts` | Appels Open-Meteo et cache 30 min (non pur) |
| `session.ts` | Durée, formats HH:MM et chrono, Haversine, spot le plus proche, choix du spot, validation de la saisie manuelle |
| `session-data.ts` | Lecture / écriture des sessions : en cours, Start, Stop, session passée (non pur) |
| `report.ts` | Listes du questionnaire, puces exclusives, `validateReport`, `isSymptomPromptDue`, emplacement des photos, pollution / symptômes signalés, libellés |
| `report-data.ts` | Lecture / écriture des fiches, envoi de la photo, sessions à compléter, symptômes (non pur) |
| `stats.ts` | Temps total, sessions du mois, spot le plus fréquenté, sessions par mois sur 12 mois |
| `history-data.ts` | Lecture de l'historique, des symptômes d'une session et de l'adresse temporaire d'une photo (non pur) |
| `adminStats.ts` | Filtres, taux de pollution et de symptômes, hors saison, sessions par mois, comptages par code, chiffres par spot |
| `csv.ts` | `buildSessionsCsv` : export des sessions pour Excel |
| `paris-time.ts` | Dates et heures en heure de Paris |
| `admin-data.ts` | Rôle admin du compte, lecture de toutes les sessions terminées (non pur) |
| `download.ts` | Téléchargement d'un fichier fabriqué dans le navigateur (non pur) |
| `badges.ts` | Série hebdomadaire, règles et progression des 8 badges |
| `badges-data.ts` | Lecture des sessions et des badges, attribution des nouveaux badges (non pur) |
| `spots.ts` | Tri des spots, favori en premier |
| `profile-form.ts` | Nettoyage et validation du formulaire de profil |
| `auth-errors.ts` | Messages d'erreur de connexion en français |
| `profile-data.ts` | Lecture / écriture du profil et des spots (non pur) |
