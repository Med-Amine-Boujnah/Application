import { dateSuivante } from '../domaine/argent';
import { mois as moisDe } from '../domaine/dates';
import type { Budget, Categorie, Donnees, Operation, Recurrence, Reglages, ReponseRevenu } from '../domaine/types';
import { CATEGORIES_DE_DEPART, MIGRATIONS } from './schema';

type Valeur = string | number | null;
/** Partie d'expo-sqlite utilisée ici ; les tests la branchent sur le SQLite de Node. */
export interface Bdd {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: Valeur[]): Promise<{ changes: number }>;
  getAllAsync<T>(sql: string, params: Valeur[]): Promise<T[]>;
  withTransactionAsync(tache: () => Promise<void>): Promise<void>;
}

export const REGLAGES_PAR_DEFAUT: Reglages = {
  premierLancementFait: false,
  bilanJour: 0,
  bilanHeure: '20:00',
  bilanActif: true,
  rappelSoir: false,
  epargneMensuelle: 0,
};

export async function migrer(bdd: Bdd) {
  await bdd.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const [{ user_version: version }] = await bdd.getAllAsync<{ user_version: number }>('PRAGMA user_version', []);
  if (version > MIGRATIONS.length) throw new Error("Ces données viennent d'une version plus récente de l'application. Mets-la à jour.");
  for (let v = version; v < MIGRATIONS.length; v++) {
    await bdd.withTransactionAsync(async () => {
      await bdd.execAsync(MIGRATIONS[v]);
      if (v === 0)
        for (const [i, c] of CATEGORIES_DE_DEPART.entries())
          await bdd.runAsync('INSERT INTO categories (id, nom, icone, couleur, ordre, modifie_le) VALUES (?, ?, ?, ?, ?, 0)', [...c, i]);
      await bdd.execAsync(`PRAGMA user_version = ${v + 1}`);
    });
  }
}

export function creerDepot(bdd: Bdd, nouvelId: () => string, maintenant: () => number = Date.now) {
  return {
    async charger(): Promise<Donnees> {
      const [operations, categories, budgets, recurrences, bilans, reglages] = [
        await bdd.getAllAsync<Operation>('SELECT id, type, montant, date, categorie_id AS categorieId, note, cree_le AS creeLe FROM operations WHERE supprime_le IS NULL ORDER BY date DESC, cree_le DESC', []),
        await bdd.getAllAsync<Omit<Categorie, 'archivee'> & { archivee: number }>('SELECT id, nom, icone, couleur, archivee, ordre FROM categories ORDER BY ordre', []),
        await bdd.getAllAsync<Budget>('SELECT categorie_id AS categorieId, mois, plafond FROM budgets', []),
        await bdd.getAllAsync<Recurrence>('SELECT id, type, nom, montant, categorie_id AS categorieId, frequence, prochaine_date AS prochaineDate, jour FROM recurrences WHERE supprime_le IS NULL ORDER BY prochaine_date', []),
        await bdd.getAllAsync<{ semaine: string; revenu: ReponseRevenu | null; sansDepense: number }>('SELECT semaine, revenu, sans_depense AS sansDepense FROM bilans', []),
        await bdd.getAllAsync<{ cle: string; valeur: string }>('SELECT cle, valeur FROM reglages', []),
      ];
      return {
        operations,
        categories: categories.map((c) => ({ ...c, archivee: !!c.archivee })),
        budgets,
        recurrences,
        bilans: bilans.map((b) => ({ ...b, sansDepense: !!b.sansDepense })),
        reglages: { ...REGLAGES_PAR_DEFAUT, ...Object.fromEntries(reglages.map((r) => [r.cle, JSON.parse(r.valeur)])) },
      };
    },

    async enregistrerOperation(o: Omit<Operation, 'id' | 'creeLe'> & { id?: string }) {
      const id = o.id ?? nouvelId();
      const t = maintenant();
      await bdd.runAsync(
        `INSERT INTO operations (id, type, montant, date, categorie_id, note, cree_le, modifie_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET type = excluded.type, montant = excluded.montant, date = excluded.date,
         categorie_id = excluded.categorie_id, note = excluded.note, modifie_le = excluded.modifie_le`,
        [id, o.type, o.montant, o.date, o.categorieId, o.note.trim(), t, t]
      );
      return id;
    },
    async supprimerOperation(id: string) {
      const t = maintenant();
      await bdd.runAsync('UPDATE operations SET supprime_le = ?, modifie_le = ? WHERE id = ?', [t, t, id]);
    },
    async retablirOperation(id: string) {
      await bdd.runAsync('UPDATE operations SET supprime_le = NULL, modifie_le = ? WHERE id = ?', [maintenant(), id]);
    },

    async enregistrerCategorie(c: { id?: string; nom: string; archivee: boolean }) {
      if (c.id) await bdd.runAsync('UPDATE categories SET nom = ?, archivee = ?, modifie_le = ? WHERE id = ?', [c.nom.trim(), +c.archivee, maintenant(), c.id]);
      else
        await bdd.runAsync(
          "INSERT INTO categories (id, nom, icone, couleur, ordre, modifie_le) SELECT ?, ?, 'etiquette', '#4b5a3c', max(ordre) + 1, ? FROM categories",
          [nouvelId(), c.nom.trim(), maintenant()]
        );
    },

    /** plafond 0 : plus de plafond à partir de ce mois, sans toucher aux mois passés. */
    async fixerPlafond(categorieId: string, date: string, plafond: number) {
      await bdd.runAsync(
        'INSERT INTO budgets (categorie_id, mois, plafond, modifie_le) VALUES (?, ?, ?, ?) ON CONFLICT (categorie_id, mois) DO UPDATE SET plafond = excluded.plafond, modifie_le = excluded.modifie_le',
        [categorieId, moisDe(date), plafond, maintenant()]
      );
    },

    async enregistrerRecurrence(r: Omit<Recurrence, 'id' | 'jour'> & { id?: string }) {
      await bdd.runAsync(
        `INSERT INTO recurrences (id, type, nom, montant, categorie_id, frequence, prochaine_date, jour, modifie_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET nom = excluded.nom, montant = excluded.montant, categorie_id = excluded.categorie_id, frequence = excluded.frequence,
         jour = CASE WHEN prochaine_date = excluded.prochaine_date THEN jour ELSE excluded.jour END,
         prochaine_date = excluded.prochaine_date, modifie_le = excluded.modifie_le`,
        [r.id ?? nouvelId(), r.type, r.nom.trim(), r.montant, r.categorieId, r.frequence, r.prochaineDate, +r.prochaineDate.slice(8), maintenant()]
      );
    },
    async supprimerRecurrence(id: string) {
      const t = maintenant();
      await bdd.runAsync('UPDATE recurrences SET supprime_le = ?, modifie_le = ? WHERE id = ?', [t, t, id]);
    },
    /**
     * Confirme (ou passe) une échéance, puis avance à la suivante, en une seule transaction.
     * La date attendue sert de garde : un double appui ne compte pas deux fois. Rend l'opération créée, ou null.
     */
    async traiterEcheance(r: Recurrence, confirmer: boolean): Promise<string | null> {
      let id: string | null = null;
      await bdd.withTransactionAsync(async () => {
        const t = maintenant();
        const suite = dateSuivante(r);
        const { changes } = await bdd.runAsync(
          'UPDATE recurrences SET prochaine_date = ?, supprime_le = ?, modifie_le = ? WHERE id = ? AND prochaine_date = ? AND supprime_le IS NULL',
          [suite ?? r.prochaineDate, suite ? null : t, t, r.id, r.prochaineDate]
        );
        if (!changes || !confirmer) return;
        id = nouvelId();
        await bdd.runAsync('INSERT INTO operations (id, type, montant, date, categorie_id, note, recurrence_id, cree_le, modifie_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
          id, r.type, r.montant, r.prochaineDate, r.categorieId, r.nom, r.id, t, t,
        ]);
      });
      return id;
    },
    async annulerEcheance(r: Recurrence, operationId: string | null) {
      await bdd.withTransactionAsync(async () => {
        const t = maintenant();
        await bdd.runAsync('UPDATE recurrences SET prochaine_date = ?, supprime_le = NULL, modifie_le = ? WHERE id = ?', [r.prochaineDate, t, r.id]);
        if (operationId) await bdd.runAsync('UPDATE operations SET supprime_le = ?, modifie_le = ? WHERE id = ?', [t, t, operationId]);
      });
    },

    async repondreBilan(semaine: string, r: { revenu?: ReponseRevenu; sansDepense?: boolean }) {
      await bdd.runAsync(
        `INSERT INTO bilans (semaine, revenu, sans_depense, modifie_le) VALUES (?1, ?2, coalesce(?3, 0), ?4)
         ON CONFLICT (semaine) DO UPDATE SET revenu = coalesce(?2, revenu), sans_depense = coalesce(?3, sans_depense), modifie_le = ?4`,
        [semaine, r.revenu ?? null, r.sansDepense === undefined ? null : +r.sansDepense, maintenant()]
      );
    },
    async regler(r: Partial<Reglages>) {
      await bdd.withTransactionAsync(async () => {
        for (const [cle, v] of Object.entries(r))
          await bdd.runAsync('INSERT INTO reglages (cle, valeur, modifie_le) VALUES (?, ?, ?) ON CONFLICT (cle) DO UPDATE SET valeur = excluded.valeur, modifie_le = excluded.modifie_le', [cle, JSON.stringify(v), maintenant()]);
      });
    },
  };
}
export type Depot = ReturnType<typeof creerDepot>;
