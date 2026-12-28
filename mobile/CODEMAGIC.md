# Compiler avec Codemagic

Ajoute ce dépôt dans Codemagic, puis choisis la configuration par `codemagic.yaml`. Rien ne se lance tout seul : clique sur « Start new build », puis choisis la branche et l'une des trois compilations.

## 1. Android, essai sans clé

Aucun réglage. L'APK s'installe sous le nom « Budget essai », à côté de la vraie version. À réserver aux essais : ses données ne passent pas dans l'autre.

## 2. Android, usage réel

La clé identifie l'application : sans elle, impossible d'installer une mise à jour par-dessus sans perdre les données.

1. Crée-la une seule fois, sur ton ordinateur (Java requis) :

   ```bash
   keytool -genkey -v -keystore budget.keystore -storetype JKS -keyalg RSA -keysize 2048 -validity 10000 -alias budget
   ```

2. Garde une copie du fichier et des mots de passe en lieu sûr. Codemagic ne permet pas de les récupérer. **Ne les mets jamais dans ce dépôt.**
3. Dans Codemagic : Team settings > codemagic.yaml settings > Code signing identities > Android keystores. Nom de référence : `budget_keystore`.

## 3. iPhone, TestFlight

Demande un compte Apple Developer payant.

1. Dans le portail Apple, déclare l'identifiant `tn.budgetobjectifs.app`, puis crée l'application dans App Store Connect.
2. Crée une clé API App Store Connect et ajoute-la dans Codemagic : Team integrations > Developer Portal, sous le nom `codemagic`.
3. Dans Code signing identities, ajoute un certificat de distribution et un profil App Store pour cet identifiant.

L'identifiant est provisoire. Pour le changer, modifie `mobile/app.config.js` et `codemagic.yaml` avant la première publication.
