# Application mobile (Expo)

Étape 2 du PRD : module Argent. Les tâches, les objectifs, le compte et la synchronisation viendront ensuite.

## Lancer

```bash
npm install
npx expo start
```

Le QR code s'ouvre avec Expo Go, pour un essai rapide. **Dans Expo Go, la base n'est pas chiffrée** : SQLCipher demande une version compilée (`npx expo run:android`, `npx expo run:ios` ou EAS Build). Une version compilée sans SQLCipher refuse de démarrer. Pour compiler sans Mac ni Android Studio : [CODEMAGIC.md](CODEMAGIC.md).

## Vérifier

```bash
npm test
npm run typecheck
npm run lint
```

## Organisation

- `src/domaine` : dates, montants et règles de calcul du PRD, sans dépendance au téléphone.
- `src/donnees` : schéma SQLite, migrations, lecture et écriture.
- `src/etat` : données en mémoire et notifications locales.
- `src/composants`, `src/app` : interface et écrans (Expo Router).

## Décisions

- Montants en millimes, en nombres entiers. La base refuse le reste.
- Un revenu ou une dépense prévus sont des récurrences : ils deviennent des opérations à la confirmation, à la date prévue.
- Un plafond vaut pour les mois suivants jusqu'à son prochain changement.
- « Épargne prévue » se saisit dans les réglages, en attendant le module Objectifs.
- Les suppressions sont marquées et datées, pour la future synchronisation.
- La sauvegarde automatique d'Android est désactivée : elle restaurerait la base sans sa clé.
- L'export CSV n'est pas chiffré. C'est une copie lisible, pas une sauvegarde : l'application ne sait pas la réimporter.
- La version web sert aux tests, pas à la publication.
