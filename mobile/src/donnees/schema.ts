/**
 * Une entrée par version du schéma. Ne jamais modifier une version publiée : en ajouter une.
 * modifie_le et supprime_le préparent la synchronisation, où la modification la plus récente l'emporte.
 */
export const MIGRATIONS = [
  `
CREATE TABLE reglages (cle TEXT PRIMARY KEY NOT NULL, valeur TEXT NOT NULL, modifie_le INTEGER NOT NULL);
CREATE TABLE categories (
  id TEXT PRIMARY KEY NOT NULL, nom TEXT NOT NULL CHECK (length(trim(nom)) > 0), icone TEXT NOT NULL, couleur TEXT NOT NULL,
  archivee INTEGER NOT NULL DEFAULT 0, ordre INTEGER NOT NULL, modifie_le INTEGER NOT NULL
);
CREATE TABLE recurrences (
  id TEXT PRIMARY KEY NOT NULL, type TEXT NOT NULL CHECK (type IN ('depense', 'revenu')), nom TEXT NOT NULL,
  montant INTEGER NOT NULL CHECK (typeof(montant) = 'integer' AND montant > 0), categorie_id TEXT REFERENCES categories (id),
  frequence TEXT NOT NULL CHECK (frequence IN ('une', 'semaine', 'mois')), prochaine_date TEXT NOT NULL, jour INTEGER NOT NULL,
  modifie_le INTEGER NOT NULL, supprime_le INTEGER,
  CHECK ((type = 'depense') = (categorie_id IS NOT NULL))
);
CREATE TABLE operations (
  id TEXT PRIMARY KEY NOT NULL, type TEXT NOT NULL CHECK (type IN ('depense', 'revenu', 'remboursement')),
  montant INTEGER NOT NULL CHECK (typeof(montant) = 'integer' AND montant > 0), date TEXT NOT NULL,
  categorie_id TEXT REFERENCES categories (id), note TEXT NOT NULL DEFAULT '', recurrence_id TEXT REFERENCES recurrences (id),
  cree_le INTEGER NOT NULL, modifie_le INTEGER NOT NULL, supprime_le INTEGER,
  CHECK ((type = 'revenu') = (categorie_id IS NULL))
);
CREATE INDEX operations_date ON operations (date) WHERE supprime_le IS NULL;
CREATE TABLE budgets (
  categorie_id TEXT NOT NULL REFERENCES categories (id), mois TEXT NOT NULL, plafond INTEGER NOT NULL CHECK (typeof(plafond) = 'integer' AND plafond >= 0),
  modifie_le INTEGER NOT NULL, PRIMARY KEY (categorie_id, mois)
);
CREATE TABLE bilans (semaine TEXT PRIMARY KEY NOT NULL, revenu TEXT CHECK (revenu IN ('oui', 'non', 'tard')), sans_depense INTEGER NOT NULL DEFAULT 0, modifie_le INTEGER NOT NULL);
`,
];

export const CATEGORIES_DE_DEPART: [id: string, nom: string, icone: string, couleur: string][] = [
  ['alimentation', 'Alimentation', 'panier', '#a8431f'],
  ['transport', 'Transport', 'voiture', '#1f5f8b'],
  ['logement', 'Logement', 'maison', '#5b4a3f'],
  ['factures', 'Factures', 'recu', '#8a6500'],
  ['sante', 'Santé', 'coeur', '#a12a54'],
  ['famille', 'Famille', 'groupe', '#6a4a94'],
  ['loisirs', 'Loisirs', 'ticket', '#1d7468'],
  ['formation', 'Formation', 'livre', '#3d4f9e'],
  ['autres', 'Autres', 'formes', '#66605a'],
];
