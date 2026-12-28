/** Montants : toujours en millimes, en nombres entiers. Dates : locales, au format AAAA-MM-JJ. */
export type TypeOperation = 'depense' | 'revenu' | 'remboursement';
export type Frequence = 'une' | 'semaine' | 'mois';

export type Operation = {
  id: string;
  type: TypeOperation;
  montant: number;
  date: string;
  categorieId: string | null;
  note: string;
  creeLe: number;
};

export type Categorie = { id: string; nom: string; icone: string; couleur: string; archivee: boolean; ordre: number };

/** Un plafond vaut pour son mois et les suivants, jusqu'au prochain changement. 0 = plafond retiré. */
export type Budget = { categorieId: string; mois: string; plafond: number };

/** Opération attendue. Elle n'est comptée qu'une fois confirmée, donc transformée en Operation. */
export type Recurrence = {
  id: string;
  type: 'depense' | 'revenu';
  nom: string;
  montant: number;
  categorieId: string | null;
  frequence: Frequence;
  prochaineDate: string;
  /** Jour du mois visé, conservé pour revenir au 31 après un mois court. */
  jour: number;
};

export type ReponseRevenu = 'oui' | 'non' | 'tard';
export type Bilan = { semaine: string; revenu: ReponseRevenu | null; sansDepense: boolean };

export type Reglages = {
  premierLancementFait: boolean;
  /** 0 = dimanche … 6 = samedi */
  bilanJour: number;
  bilanHeure: string;
  bilanActif: boolean;
  rappelSoir: boolean;
  /** Saisie à la main tant que le module Objectifs n'existe pas. */
  epargneMensuelle: number;
};

export type Donnees = {
  operations: Operation[];
  categories: Categorie[];
  budgets: Budget[];
  recurrences: Recurrence[];
  bilans: Bilan[];
  reglages: Reglages;
};
