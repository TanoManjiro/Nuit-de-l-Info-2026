# Intégrer la machine à café animée dans Écume

## Résultat attendu
- Réutiliser l’animation fournie dans `litha-coffee-loader-1.0.0.tgz` : la machine remplit un verre pendant l’attente, puis termine brièvement avant de disparaître.
- L’afficher pendant le chargement des pages et lors de Start, Stop, l’enregistrement d’une session manuelle et l’envoi d’un questionnaire, photo comprise.
- Conserver la machine à café, avec une fenêtre aux couleurs et à la police d’Écume et des messages adaptés à l’action en cours.

## Comportement
- Une seule fenêtre à la fois, même si plusieurs chargements se chevauchent.
- Attendre un court délai avant de l’afficher pour éviter les clignotements lors des opérations rapides ; ne pas l’afficher pour les mises à jour en arrière-plan ni les préchargements de liens.
- Garder les indicateurs discrets des conditions météo dans la liste des spots, sans ouvrir une fenêtre par spot.
- Utiliser un remplissage indéterminé sans pourcentage affiché, car ces opérations ne donnent pas de progression réelle.
- En cas d’échec, fermer immédiatement l’animation et laisser apparaître le message d’erreur existant, sans annoncer une réussite.
- Terminer et fermer l’animation avant les célébrations de badges ; préserver les redirections et les réponses déjà saisies.
- Respecter la réduction des animations, le focus clavier et les annonces aux lecteurs d’écran.

## Détails techniques
- Réutiliser les sources distribuées du paquet joint dans un module local, sans exécuter ses scripts ; conserver la mention de licence MIT.
- Héberger la planche WebP via Lovable Assets et fournir son adresse au loader. Prévoir le dessin de secours du paquet tant que l’image n’est pas disponible.
- Centraliser la gestion de l’animation dans un contrôleur partagé, appelé uniquement dans le navigateur, avec nettoyage des fenêtres et temporisations.
- Relier ce contrôleur aux attentes de navigation et aux opérations d’enregistrement ciblées, sans modifier les appels météo, les calculs, le schéma ou les droits d’accès.
- Documenter cette intégration dans `AGENTS.md` et `architecture.md`.

## Vérification
- Tester l’affichage différé, les opérations simultanées, la fermeture après réussite ou erreur et l’absence de fenêtre restante.
- Vérifier dans le navigateur une navigation ralentie et un parcours Start → Stop → questionnaire → badge → historique avec un compte de test.
- Vérifier un échec réseau, le retour depuis l’historique et l’absence d’animation lors des actualisations en arrière-plan.
- Contrôler l’affichage à 375 px, à 394 × 674 px et sur ordinateur, puis lancer les tests concernés et vérifier les diagnostics de compilation.