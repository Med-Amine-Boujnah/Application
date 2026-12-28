import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, SectionList, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LigneOperation } from '../../composants/argent';
import { useTheme } from '../../composants/theme';
import { Bouton, Carte, Choix, Discret, IconeCategorie, Lien, Ligne, Liste, s, Section, T } from '../../composants/ui';
import { depenses, plafond, revenus, seuil } from '../../domaine/argent';
import { dateCourte, dateRelative, debutMois, finMois, majuscule, nomMois } from '../../domaine/dates';
import { formater, pourcent } from '../../domaine/montants';
import type { Recurrence } from '../../domaine/types';
import { useMagasin } from '../../etat/Magasin';

const FILTRES = [['tout', 'Tout'], ['depense', 'Dépenses'], ['revenu', 'Revenus'], ['budget', 'Budgets']] as const;
type Filtre = (typeof FILTRES)[number][0];
const FREQUENCES = { une: 'Une fois', semaine: 'Chaque semaine', mois: 'Chaque mois' };

function Recurrences({ type }: { type: Recurrence['type'] }) {
  const l = useMagasin().donnees.recurrences.filter((r) => r.type === type);
  return (
    <Section titre={type === 'revenu' ? 'Revenus prévus' : 'Dépenses récurrentes'} action={<Lien titre="Ajouter" onPress={() => router.push({ pathname: '/recurrence', params: { type } })} />}>
      <Liste>
        {l.map((r, i) => <Ligne key={r.id} premiere={!i} onPress={() => router.push({ pathname: '/recurrence', params: { id: r.id } })} titre={r.nom} detail={`${FREQUENCES[r.frequence]}, prochaine date : ${dateCourte(r.prochaineDate)}`} droite={formater(r.montant)} />)}
        {!l.length && <Ligne premiere titre={type === 'revenu' ? 'Aucun revenu prévu.' : 'Ajoute ton loyer, Internet ou tes abonnements.'} />}
      </Liste>
    </Section>
  );
}

function Budgets() {
  const th = useTheme();
  const { donnees: d, aujourdhui } = useMagasin();
  return (
    <Section titre={`Plafonds de ${nomMois(aujourdhui)}`}>
      <Liste>
        {d.categories.filter((c) => !c.archivee).map((c, i) => {
          const m = depenses(d.operations, debutMois(aujourdhui), finMois(aujourdhui), c.id);
          const p = plafond(d.budgets, c.id, aujourdhui);
          const niveau = seuil(m, p);
          return (
            <Ligne
              key={c.id}
              premiere={!i}
              onPress={() => router.push({ pathname: '/plafond', params: { categorie: c.id } })}
              gauche={<IconeCategorie c={c} />}
              titre={
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
                  <T>{c.nom}</T>
                  {!p ? <T g={700} c={th.texteBrique}>Fixer</T> : niveau ? <T t={14} g={700} c={th.texteBrique}>{niveau === 100 ? 'Plafond atteint' : 'Bientôt atteint'}</T> : null}
                </View>
              }
              detail={
                <>
                  {p && <View style={{ height: 8, borderRadius: 4, backgroundColor: th.trait, marginVertical: 6, overflow: 'hidden' }}><View style={{ height: 8, width: `${Math.max(0, Math.min(100, (m / p) * 100))}%`, backgroundColor: niveau ? th.brique : th.encre }} /></View>}
                  <Discret>{p ? `${formater(m)} sur ${formater(p)}, ${pourcent(m / p)}` : `${formater(m)} dépensés`}</Discret>
                </>
              }
            />
          );
        })}
      </Liste>
    </Section>
  );
}

export default function Argent() {
  const th = useTheme();
  const { top } = useSafeAreaInsets();
  const { donnees: d, aujourdhui } = useMagasin();
  const [filtre, setFiltre] = useState<Filtre>('tout');
  const [categorie, setCategorie] = useState<string | null>(null);
  const [recherche, setRecherche] = useState('');
  const du = debutMois(aujourdhui);
  const au = finMois(aujourdhui);
  const recus = revenus(d.operations, du, au);
  const faites = depenses(d.operations, du, au);

  const sections = useMemo(() => {
    const q = recherche.trim().toLocaleLowerCase('fr');
    const noms = new Map(d.categories.map((c) => [c.id, c.nom]));
    const jours = new Map<string, typeof d.operations>();
    for (const o of d.operations) {
      if (filtre === 'revenu' ? o.type !== 'revenu' : filtre === 'depense' && o.type === 'revenu') continue;
      if (filtre !== 'revenu' && categorie && o.categorieId !== categorie) continue;
      if (q && !`${o.note} ${noms.get(o.categorieId ?? '') ?? 'revenu'}`.toLocaleLowerCase('fr').includes(q)) continue;
      jours.set(o.date, [...(jours.get(o.date) ?? []), o]);
    }
    return [...jours].map(([date, data]) => ({ date, data }));
  }, [d, filtre, categorie, recherche]);

  const haut = (
    <>
      <View style={{ padding: 16, paddingBottom: 0 }}>
        <T t={26} g={700} accessibilityRole="header" style={{ marginBottom: 12 }}>Argent</T>
        <Carte>
          <Discret>Solde de {nomMois(aujourdhui)}</Discret>
          <T t={32} g={700}>{formater(recus - faites)}</T>
          <Discret>{formater(recus)} reçus, {formater(faites)} dépensés</Discret>
        </Carte>
        <Choix nom="Afficher" options={FILTRES} valeur={filtre} onChange={setFiltre} />
      </View>
      {filtre === 'revenu' && <Recurrences type="revenu" />}
      {filtre === 'budget' ? <><Budgets /><Recurrences type="depense" /></> : (
        <View style={{ padding: 16, paddingBottom: 4 }}>
          <TextInput accessibilityLabel="Rechercher une opération" placeholder="Rechercher" placeholderTextColor={th.discret} value={recherche} onChangeText={setRecherche} style={[s.champ, { borderColor: th.trait, backgroundColor: th.carte, color: th.encre }]} />
          {filtre !== 'revenu' && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginTop: 8, marginHorizontal: -16 }} contentContainerStyle={{ gap: 6, paddingHorizontal: 16 }}>
              {d.categories.map((c) => <Bouton key={c.id} titre={c.nom} ton={categorie === c.id ? 'encre' : 'doux'} onPress={() => setCategorie(categorie === c.id ? null : c.id)} style={{ minHeight: 44 }} />)}
            </ScrollView>
          )}
        </View>
      )}
    </>
  );
  return (
    <SectionList
      style={{ marginTop: top }}
      contentContainerStyle={{ paddingBottom: 90 }}
      keyboardShouldPersistTaps="handled"
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={haut}
      sections={filtre === 'budget' ? [] : sections}
      keyExtractor={(o) => o.id}
      renderSectionHeader={({ section }) => <Discret style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 }}>{majuscule(dateRelative(section.date, aujourdhui).replace(/^le /, ''))}</Discret>}
      renderItem={({ item, index, section }) => (
        <View style={{ marginHorizontal: 16, backgroundColor: th.carte, overflow: 'hidden', borderTopLeftRadius: index ? 0 : 16, borderTopRightRadius: index ? 0 : 16, borderBottomLeftRadius: index === section.data.length - 1 ? 16 : 0, borderBottomRightRadius: index === section.data.length - 1 ? 16 : 0 }}>
          <LigneOperation o={item} premiere={!index} />
        </View>
      )}
      ListEmptyComponent={filtre === 'budget' ? undefined : <Carte style={{ marginHorizontal: 16, marginTop: 12 }}><T>{d.operations.length ? 'Aucune opération ne correspond.' : 'Touche « + » pour ajouter ta première dépense.'}</T></Carte>}
    />
  );
}
