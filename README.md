# Application mobile Budget, Tâches et Objectifs

Une application iOS et Android pour suivre ses dépenses, ses tâches et ses objectifs, reliés par un bilan hebdomadaire.

## Étape 1 : prototype cliquable

`prototype/index.html` s'ouvre directement dans un navigateur, sans installation. Il couvre tous les écrans de la V1.

- Données d'exemple, avec une date figée au dimanche 7 février 2027 à 20 h.
- Les modifications restent dans le navigateur. Réglages > « Recharger l'exemple » remet les données de départ.
- Réglages > « Test utilisateur » mesure les actions et le temps nécessaires pour ajouter une dépense.
- Simulés : notifications, verrouillage biométrique, compte et synchronisation. L'export propose une copie du CSV, sans fichier Excel.

C'est une maquette de validation, pas la base de code de l'application.

## Étape 2 : module Argent

`mobile/` contient l'application React Native (Expo). Voir [mobile/README.md](mobile/README.md).

## Étapes suivantes

Tâches, Objectifs, test fermé, publication.

Icônes : [Lucide](https://lucide.dev), licence ISC. Police : Schibsted Grotesk, licence OFL.
