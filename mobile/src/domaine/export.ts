import { formater } from './montants';
import type { Donnees } from './types';

const TYPES = { depense: 'Dépense', revenu: 'Revenu', remboursement: 'Remboursement' };

/** Un texte qui commence par = + - @ serait exécuté comme une formule par Excel : on le neutralise. */
const texte = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
const montant = (millimes: number) => formater(millimes).replace(/[^\d,−]/g, '').replace('−', '-');

/** CSV pour un Excel en français : point-virgule, virgule décimale, et BOM pour les accents. Les dépenses sont négatives. */
export function versCsv({ operations, categories }: Pick<Donnees, 'operations' | 'categories'>) {
  const noms = new Map(categories.map((c) => [c.id, c.nom]));
  const lignes = [...operations]
    .sort((a, b) => a.date.localeCompare(b.date) || a.creeLe - b.creeLe)
    .map((o) => [o.date, TYPES[o.type], texte(noms.get(o.categorieId ?? '') ?? ''), texte(o.note), montant(o.type === 'depense' ? -o.montant : o.montant)].join(';'));
  return '\ufeff' + ['Date;Type;Catégorie;Note;Montant (TND)', ...lignes].join('\r\n') + '\r\n';
}
