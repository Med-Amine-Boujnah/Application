import { mkdtempSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, expect, test } from 'vitest';
import { type Bdd, creerDepot, type Depot, migrer } from '../src/donnees/depot';

const adapter = (s: DatabaseSync): Bdd => ({
  execAsync: async (q) => void s.exec(q),
  runAsync: async (q, p) => ({ changes: Number(s.prepare(q).run(...p).changes) }),
  getAllAsync: async <T>(q: string, p: (string | number | null)[]) => s.prepare(q).all(...p).map((x) => ({ ...x })) as T[],
  withTransactionAsync: async (f) => {
    s.exec('BEGIN');
    try { await f(); s.exec('COMMIT'); } catch (e) { s.exec('ROLLBACK'); throw e; }
  },
});
let fichier: string, sqlite: DatabaseSync, depot: Depot, n: number;
const ouvrir = async () => {
  sqlite = new DatabaseSync(fichier);
  const b = adapter(sqlite);
  await migrer(b);
  depot = creerDepot(b, () => 'id' + ++n, () => 1000 + n);
};
beforeEach(async () => { n = 0; fichier = join(mkdtempSync(join(tmpdir(), 'argent-')), 'a.db'); await ouvrir(); });

const taxi = { type: 'depense' as const, montant: 12_000, date: '2027-02-07', categorieId: 'transport', note: ' Taxi ' };
const loyer = { type: 'depense' as const, nom: 'Loyer', montant: 750_000, categorieId: 'logement', frequence: 'mois' as const, prochaineDate: '2027-01-31' };

test('F3 : neuf catégories de départ, ajout, renommage, archivage', async () => {
  await depot.enregistrerCategorie({ nom: ' Animaux ', archivee: false });
  await depot.enregistrerCategorie({ id: 'loisirs', nom: 'Sorties', archivee: true });
  const c = (await depot.charger()).categories;
  expect(c).toHaveLength(10);
  expect(c[9]).toMatchObject({ nom: 'Animaux', ordre: 9, archivee: false });
  expect(c[6]).toMatchObject({ nom: 'Sorties', archivee: true });
});
test('F1 et fiabilité : une dépense survit à une fermeture brutale, la migration ne se rejoue pas', async () => {
  await depot.enregistrerOperation(taxi);
  await ouvrir(); // sans fermer la première connexion
  const d = await depot.charger();
  expect(d.operations).toMatchObject([{ montant: 12_000, note: 'Taxi', categorieId: 'transport' }]);
  expect(d.categories).toHaveLength(9);
});
test('F7 : modification, suppression et rétablissement', async () => {
  const id = await depot.enregistrerOperation(taxi);
  await depot.enregistrerOperation({ ...taxi, id, montant: 15_500, type: 'remboursement' });
  expect((await depot.charger()).operations).toMatchObject([{ id, montant: 15_500, type: 'remboursement' }]);
  await depot.supprimerOperation(id);
  expect((await depot.charger()).operations).toEqual([]);
  await depot.retablirOperation(id);
  expect((await depot.charger()).operations).toHaveLength(1);
});
test('la base refuse les montants non entiers et les catégories incohérentes', async () => {
  await expect(depot.enregistrerOperation({ ...taxi, montant: 0.5 })).rejects.toThrow();
  await expect(depot.enregistrerOperation({ ...taxi, montant: 0 })).rejects.toThrow();
  await expect(depot.enregistrerOperation({ ...taxi, categorieId: null })).rejects.toThrow();
  await expect(depot.enregistrerOperation({ ...taxi, categorieId: 'inconnue' })).rejects.toThrow();
});
test('F6 : rien n’est compté avant confirmation, et un double appui ne compte qu’une fois', async () => {
  await depot.enregistrerRecurrence(loyer);
  const avant = await depot.charger();
  expect(avant.operations).toEqual([]);
  const [r] = avant.recurrences;
  const id = await depot.traiterEcheance(r, true);
  expect(await depot.traiterEcheance(r, true)).toBeNull();
  const d = await depot.charger();
  expect(d.operations).toMatchObject([{ id, date: '2027-01-31', note: 'Loyer', montant: 750_000 }]);
  expect(d.recurrences[0].prochaineDate).toBe('2027-02-28');
  await depot.traiterEcheance(d.recurrences[0], false);
  const e = await depot.charger();
  expect(e.recurrences[0].prochaineDate).toBe('2027-03-31');
  expect(e.operations).toHaveLength(1);
});
test('annuler une confirmation retire l’opération et rétablit l’échéance, même ponctuelle', async () => {
  await depot.enregistrerRecurrence({ ...loyer, type: 'revenu', categorieId: null, frequence: 'une' });
  const [r] = (await depot.charger()).recurrences;
  const id = await depot.traiterEcheance(r, true);
  expect((await depot.charger()).recurrences).toEqual([]);
  await depot.annulerEcheance(r, id);
  const d = await depot.charger();
  expect(d.operations).toEqual([]);
  expect(d.recurrences).toEqual([r]);
});
test('changer le montant d’une récurrence garde le jour visé', async () => {
  await depot.enregistrerRecurrence(loyer);
  await depot.traiterEcheance((await depot.charger()).recurrences[0], true);
  const [r] = (await depot.charger()).recurrences;
  await depot.enregistrerRecurrence({ ...r, montant: 800_000 });
  expect((await depot.charger()).recurrences[0]).toMatchObject({ montant: 800_000, prochaineDate: '2027-02-28', jour: 31 });
});
test('budgets, bilans et réglages', async () => {
  await depot.fixerPlafond('transport', '2027-02-07', 200_000);
  await depot.fixerPlafond('transport', '2027-02-20', 250_000);
  await depot.repondreBilan('2027-02-01', { revenu: 'tard' });
  await depot.repondreBilan('2027-02-01', { sansDepense: true });
  await depot.repondreBilan('2027-02-01', { revenu: 'non' });
  await depot.regler({ bilanHeure: '18:30', epargneMensuelle: 5 });
  const d = await depot.charger();
  expect(d.budgets).toEqual([{ categorieId: 'transport', mois: '2027-02', plafond: 250_000 }]);
  expect(d.bilans).toEqual([{ semaine: '2027-02-01', revenu: 'non', sansDepense: true }]);
  expect(d.reglages).toMatchObject({ bilanHeure: '18:30', epargneMensuelle: 5, bilanJour: 0 });
});
