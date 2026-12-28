import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CarteEcheance } from '../../composants/argent';
import { Roue } from '../../composants/icones';
import { useTheme } from '../../composants/theme';
import { Bande, Bouton, BoutonIcone, Carte, Chevron, Discret, s, Section, T } from '../../composants/ui';
import { aConfirmer, depenses, parCategorie, resteADepenser } from '../../domaine/argent';
import { ajouterJours, dateLongue, lundi, majuscule, nomMois } from '../../domaine/dates';
import { formater, formaterArrondi } from '../../domaine/montants';
import { useMagasin } from '../../etat/Magasin';

export default function Accueil() {
  const th = useTheme();
  const { top } = useSafeAreaInsets();
  const { donnees: d, aujourdhui } = useMagasin();
  const r = resteADepenser(d, aujourdhui);
  const du = lundi(aujourdhui);
  const au = ajouterJours(du, 6);
  const parts = parCategorie(d.operations, d.categories, du, au);
  const echeances = aConfirmer(d.recurrences, aujourdhui);
  const revenuAttendu = echeances.some((e) => e.type === 'revenu');
  const [chapeau, chiffre, pied] = !r.recus
    ? ['Reste à dépenser par jour', 'Confirme un revenu', "Le calcul démarre dès que tu as reçu de l'argent ce mois-ci."]
    : r.disponible < 0
      ? ['Dépassement prévu ce mois-ci', formaterArrondi(-r.disponible), 'Voir le calcul']
      : ['Reste à dépenser par jour', formaterArrondi(Math.floor(r.parJour / 1000) * 1000), `jusqu'au ${+r.fin.slice(8)} ${nomMois(r.fin)}, soit ${r.jours} jour${r.jours > 1 ? 's' : ''}`];
  return (
    <ScrollView contentContainerStyle={{ paddingTop: top, paddingBottom: 90 }}>
      <View style={[s.titre, { paddingTop: 12 }]}>
        <View style={{ flex: 1 }}>
          <T t={26} g={700} accessibilityRole="header">Accueil</T>
          <Discret>{majuscule(dateLongue(aujourdhui))}</Discret>
        </View>
        <BoutonIcone nom="Réglages" onPress={() => router.push('/reglages')}><Roue color={th.encre} /></BoutonIcone>
      </View>
      <Pressable accessibilityRole="button" onPress={() => (r.recus ? router.push('/calcul') : revenuAttendu ? router.push('/bilan') : router.push({ pathname: '/saisie', params: { type: 'revenu' } }))} style={s.bandeau}>
        <T c="#ffffff">{chapeau}</T>
        <T t={r.recus ? 50 : 32} g={700} c="#ffffff" numberOfLines={1} adjustsFontSizeToFit>{chiffre}</T>
        <T c="#ffffff">{pied}</T>
      </Pressable>
      <View style={s.section}>
        <Pressable accessibilityRole="button" onPress={() => router.push('/bilan')}>
          <Carte>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T>Dépensé cette semaine</T><Chevron /></View>
            <T t={32} g={700}>{formater(depenses(d.operations, du, au))}</T>
            <Bande parts={parts} />
            <Discret>{parts.slice(0, 4).map((p) => `${p.categorie.nom} ${formater(p.montant)}`).join(' · ') || 'Aucune dépense saisie'}</Discret>
          </Carte>
        </Pressable>
        <Bouton titre="Ouvrir le bilan de la semaine" onPress={() => router.push('/bilan')} />
      </View>
      {echeances.length > 0 && <Section titre="À confirmer">{echeances.map((e) => <CarteEcheance key={e.id + e.prochaineDate} r={e} />)}</Section>}
    </ScrollView>
  );
}
