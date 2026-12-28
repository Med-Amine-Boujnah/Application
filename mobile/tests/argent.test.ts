import { expect, test } from 'vitest';
import * as A from '../src/domaine/argent';
import * as D from '../src/domaine/dates';
import { versCsv } from '../src/domaine/export';
import * as M from '../src/domaine/montants';
import type { Operation, Recurrence, Reglages, TypeOperation } from '../src/domaine/types';

let n = 0;
const op = (date: string, type: TypeOperation, tnd: number, categorieId: string | null = 'autres', note = ''): Operation => ({ id: 'o' + ++n, type, montant: Math.round(tnd * 1000), date, categorieId: type === 'revenu' ? null : categorieId, note, creeLe: n });
const rec = (x: Partial<Recurrence>): Recurrence => ({ id: 'r', type: 'depense', nom: 'Loyer', montant: 750_000, categorieId: 'logement', frequence: 'mois', prochaineDate: '2027-02-10', jour: 10, ...x });
const cat = (id: string, archivee = false) => ({ id, nom: id, icone: '', couleur: '', archivee, ordre: 0 });
const clair = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');

const SEMAINE = [
  op('2027-02-01', 'depense', 110, 'alimentation'), op('2027-02-06', 'depense', 85, 'alimentation'), op('2027-02-06', 'remboursement', 15, 'alimentation'),
  op('2027-02-02', 'depense', 100, 'factures'), op('2027-02-03', 'depense', 90, 'transport'), op('2027-02-05', 'depense', 50, 'loisirs'),
];

test('B2 : exemple du PRD, 420 TND répartis en 43, 24, 21 et 12 %', () => {
  const l = A.parCategorie(SEMAINE, ['alimentation', 'transport', 'loisirs', 'factures', 'sante'].map((c) => cat(c)), '2027-02-01', '2027-02-07');
  expect(A.depenses(SEMAINE, '2027-02-01', '2027-02-07')).toBe(420_000);
  expect(l.map((x) => [x.categorie.id, clair(M.pourcent(x.montant / 420_000))])).toEqual([['alimentation', '43 %'], ['factures', '24 %'], ['transport', '21 %'], ['loisirs', '12 %']]);
  expect(A.plusGrosses(SEMAINE, '2027-02-01', '2027-02-07').map((o) => o.montant)).toEqual([110_000, 100_000, 90_000]);
});
test('B3 : écart avec et sans semaine précédente', () => {
  expect(A.comparer([...SEMAINE, op('2027-01-31', 'depense', 365)], '2027-02-01')).toMatchObject({ ecart: 55_000, taux: 55 / 365 });
  expect(A.comparer(SEMAINE, '2027-02-01')).toMatchObject({ ecart: 420_000, taux: null });
});
test('B4 : un remboursement réduit les dépenses sans être un revenu', () => {
  const ops = [op('2027-02-01', 'revenu', 1000), op('2027-02-02', 'depense', 80), op('2027-02-03', 'remboursement', 30)];
  expect(A.revenus(ops, '2027-02-01', '2027-02-28')).toBe(1_000_000);
  expect(A.solde(ops, '2027-02-01', '2027-02-28')).toBe(950_000);
});
test('semaine à cheval sur deux mois : le mois suit la date de chaque opération', () => {
  const ops = [op('2027-03-31', 'depense', 10), op('2027-04-01', 'depense', 20)];
  expect(D.lundi('2027-04-01')).toBe('2027-03-29');
  expect(A.depenses(ops, '2027-03-29', '2027-04-04')).toBe(30_000);
  expect(A.depenses(ops, '2027-03-01', D.finMois('2027-03-31'))).toBe(10_000);
});
const reglages = { epargneMensuelle: 300_000 } as Reglages;
test('reste à dépenser par jour, aujourd’hui compris', () => {
  const recurrences = [rec({}), rec({ id: 's', montant: 10_000, frequence: 'semaine', prochaineDate: '2027-02-08' }), rec({ id: 'v', type: 'revenu', categorieId: null, prochaineDate: '2027-02-05' }), rec({ id: 'x', prochaineDate: '2027-03-01' })];
  const r = A.resteADepenser({ operations: [...SEMAINE, op('2027-02-01', 'revenu', 2000)], recurrences, reglages }, '2027-02-07');
  expect(r).toMatchObject({ recus: 2_000_000, faites: 420_000, aVenir: 780_000, epargne: 300_000, jours: 22, disponible: 500_000 });
  expect(A.resteADepenser({ operations: SEMAINE, recurrences: [], reglages }, '2027-02-28')).toMatchObject({ jours: 1, disponible: -720_000 });
});
test('récurrences : fin de mois, échéance en retard, revenu ponctuel', () => {
  expect(A.dateSuivante(rec({ prochaineDate: '2027-01-31', jour: 31 }))).toBe('2027-02-28');
  expect(A.dateSuivante(rec({ prochaineDate: '2027-02-28', jour: 31 }))).toBe('2027-03-31');
  expect(A.dateSuivante(rec({ prochaineDate: '2027-12-31', jour: 31 }))).toBe('2028-01-31');
  expect(A.dateSuivante(rec({ frequence: 'une' }))).toBeNull();
  expect(A.recurrencesAVenir([rec({ prochaineDate: '2027-01-10' })], '2027-02-07')).toBe(750_000);
  expect(A.aConfirmer([rec({ prochaineDate: '2027-02-08' }), rec({ prochaineDate: '2027-02-07' })], '2027-02-07')).toHaveLength(1);
});
test('budgets : report au mois suivant, retrait, seuils 80 et 100 %', () => {
  const b = [{ categorieId: 'a', mois: '2027-01', plafond: 200 }, { categorieId: 'a', mois: '2027-03', plafond: 0 }];
  expect(['2026-12-31', '2027-01-01', '2027-02-15', '2027-03-01'].map((d) => A.plafond(b, 'a', d))).toEqual([null, 200, 200, null]);
  expect([159, 160, 199, 200].map((m) => A.seuil(m, 200))).toEqual([0, 80, 80, 100]);
  expect(A.seuil(50, null)).toBe(0);
});
test('F2 : dernière catégorie pour une note identique', () => {
  const ops = [op('2027-02-01', 'depense', 5, 'transport', 'Taxi'), op('2027-02-02', 'depense', 5, 'loisirs', 'taxi ')];
  const c = [cat('transport'), cat('loisirs')];
  expect(A.proposerCategorie(ops, c, ' TAXI')).toBe('loisirs');
  expect(A.proposerCategorie(ops, c, 'tax')).toBeNull();
  expect(A.proposerCategorie(ops, [cat('transport'), cat('loisirs', true)], 'taxi')).toBeNull();
});
test('montants en millimes, sans erreur d’arrondi', () => {
  expect(['12', '12,5', '0,001', '1 250.750', ',5', '8,29'].map(M.lireMontant)).toEqual([12_000, 12_500, 1, 1_250_750, 500, 8_290]);
  expect(['', ',', 'abc', '1,2345', '-5', '99999999'].map(M.lireMontant)).toEqual(Array(6).fill(null));
  expect([420_000, 12_500, 1_250_007, -5_000, 0].map((x) => clair(M.formater(x)))).toEqual(['420 TND', '12,500 TND', '1 250,007 TND', '−5 TND', '0 TND']);
  expect([12_500, 12_000, 1].map(M.versSaisie)).toEqual(['12,5', '12', '0,001']);
  expect([...'1', ',', ...'2345'].reduce(M.toucher, '')).toBe('1,234');
  expect(M.toucher('', ',')).toBe('0,');
});
test('dates : fuseau, semaines, alerte du bilan', () => {
  expect(D.dateLocale(new Date(2027, 1, 7, 0, 5))).toBe('2027-02-07');
  expect(D.dateLocale(new Date(2027, 1, 7, 23, 55))).toBe('2027-02-07');
  expect(['2027-02-07', '2027-02-08', '2027-02-11'].map(D.semaineDuBilan)).toEqual(['2027-02-01', '2027-02-01', '2027-02-08']);
  expect(D.finMois('2028-02-10')).toBe('2028-02-29');
});
test('Export CSV : signes, virgule décimale, tri, guillemets et formules neutralisées', () => {
  const ops = [op('2027-02-03', 'depense', 1250.5, 'autres', '=1+1'), op('2027-02-01', 'revenu', 2900, null, 'Salaire "net"; février'), op('2027-02-04', 'remboursement', 0.05)];
  expect(versCsv({ operations: ops, categories: [{ ...cat('autres', true), nom: 'Études' }] })).toBe(
    '\ufeffDate;Type;Catégorie;Note;Montant (TND)\r\n2027-02-01;Revenu;"";"Salaire ""net""; février";2900\r\n2027-02-03;Dépense;"Études";"\'=1+1";-1250,500\r\n2027-02-04;Remboursement;"Études";"";0,050\r\n'
  );
});
