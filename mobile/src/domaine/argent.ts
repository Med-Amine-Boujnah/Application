import { ajouterJours, ajouterMois, debutMois, ecartJours, finMois, mois } from './dates';
import type { Budget, Categorie, Donnees, Operation, Recurrence } from './types';

const somme = (l: number[]) => l.reduce((a, b) => a + b, 0);
const entre = (o: Operation, du: string, au: string) => o.date >= du && o.date <= au;
/** Effet d'une opération sur les dépenses : un remboursement réduit sa catégorie, un revenu ne compte pas. */
const effet = (o: Operation) => (o.type === 'depense' ? o.montant : o.type === 'remboursement' ? -o.montant : 0);

export const depenses = (ops: Operation[], du: string, au: string, categorieId?: string) =>
  somme(ops.filter((o) => entre(o, du, au) && (!categorieId || o.categorieId === categorieId)).map(effet));
export const revenus = (ops: Operation[], du: string, au: string) =>
  somme(ops.filter((o) => o.type === 'revenu' && entre(o, du, au)).map((o) => o.montant));
export const solde = (ops: Operation[], du: string, au: string) => revenus(ops, du, au) - depenses(ops, du, au);

export const parCategorie = (ops: Operation[], categories: Categorie[], du: string, au: string) =>
  categories
    .map((categorie) => ({ categorie, montant: depenses(ops, du, au, categorie.id) }))
    .filter((x) => x.montant !== 0)
    .sort((a, b) => b.montant - a.montant);

export const plusGrosses = (ops: Operation[], du: string, au: string, n = 3) =>
  ops.filter((o) => o.type === 'depense' && entre(o, du, au)).sort((a, b) => b.montant - a.montant).slice(0, n);

/** Prochaine date d'une récurrence ; null après un revenu ponctuel. */
export const dateSuivante = (r: Pick<Recurrence, 'frequence' | 'prochaineDate' | 'jour'>) =>
  r.frequence === 'une' ? null : r.frequence === 'semaine' ? ajouterJours(r.prochaineDate, 7) : ajouterMois(r.prochaineDate, 1, r.jour);

export const aConfirmer = (l: Recurrence[], aujourdhui: string) =>
  l.filter((r) => r.prochaineDate <= aujourdhui).sort((a, b) => a.prochaineDate.localeCompare(b.prochaineDate));

/** Dépenses récurrentes du mois pas encore enregistrées, y compris celles dont la date est passée. */
export const recurrencesAVenir = (l: Recurrence[], aujourdhui: string) => {
  const du = debutMois(aujourdhui);
  const au = finMois(aujourdhui);
  let total = 0;
  for (const r of l) {
    if (r.type !== 'depense') continue;
    let date: string | null = r.prochaineDate;
    while (date && date <= au) {
      if (date >= du) total += r.montant;
      date = dateSuivante({ ...r, prochaineDate: date });
    }
  }
  return total;
};

export const resteADepenser = (d: Pick<Donnees, 'operations' | 'recurrences' | 'reglages'>, aujourdhui: string) => {
  const du = debutMois(aujourdhui);
  const au = finMois(aujourdhui);
  const recus = revenus(d.operations, du, au);
  const faites = depenses(d.operations, du, au);
  const aVenir = recurrencesAVenir(d.recurrences, aujourdhui);
  const epargne = d.reglages.epargneMensuelle;
  const jours = ecartJours(aujourdhui, au) + 1;
  const disponible = recus - faites - aVenir - epargne;
  return { recus, faites, aVenir, epargne, jours, disponible, parJour: disponible / jours, fin: au };
};

/** Écart avec la semaine précédente. taux vaut null si elle est à zéro : on n'affiche alors que le montant. */
export const comparer = (ops: Operation[], semaine: string) => {
  const actuel = depenses(ops, semaine, ajouterJours(semaine, 6));
  const precedent = depenses(ops, ajouterJours(semaine, -7), ajouterJours(semaine, -1));
  return { actuel, precedent, ecart: actuel - precedent, taux: precedent > 0 ? (actuel - precedent) / precedent : null };
};

export const sansSaisie = (ops: Operation[], semaine: string) =>
  !ops.some((o) => o.type !== 'revenu' && entre(o, semaine, ajouterJours(semaine, 6)));

export const plafond = (budgets: Budget[], categorieId: string, date: string) => {
  const l = budgets.filter((b) => b.categorieId === categorieId && b.mois <= mois(date)).sort((a, b) => b.mois.localeCompare(a.mois));
  return l[0]?.plafond || null;
};
export type Seuil = 0 | 80 | 100;
export const seuil = (montant: number, plaf: number | null): Seuil => (!plaf ? 0 : montant >= plaf ? 100 : montant * 100 >= plaf * 80 ? 80 : 0);

const cle = (s: string) => s.trim().toLocaleLowerCase('fr');
/** Dernière catégorie utilisée pour une note identique, si elle est toujours active. */
export const proposerCategorie = (ops: Operation[], categories: Categorie[], note: string, saufId?: string) => {
  const n = cle(note);
  if (!n) return null;
  const derniere = ops
    .filter((o) => o.categorieId && o.id !== saufId && cle(o.note) === n)
    .sort((a, b) => b.date.localeCompare(a.date) || b.creeLe - a.creeLe)[0];
  return categories.find((c) => c.id === derniere?.categorieId && !c.archivee)?.id ?? null;
};
