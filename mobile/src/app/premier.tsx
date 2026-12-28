import { useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChampDate } from '../composants/ChampDate';
import { useTheme } from '../composants/theme';
import { Bouton, Champ, Choix, Discret, Erreur, T } from '../composants/ui';
import { lireMontant } from '../domaine/montants';
import type { Frequence } from '../domaine/types';
import { demanderAlertes } from '../etat/alertes';
import { useMagasin } from '../etat/Magasin';

const ETAPES = 3;

export default function PremierLancement() {
  const th = useTheme();
  const m = useSafeAreaInsets();
  const { donnees: d, aujourdhui, ecrire } = useMagasin();
  const [etape, setEtape] = useState(0);
  const [source, setSource] = useState('Salaire');
  const [montant, setMontant] = useState('');
  const [frequence, setFrequence] = useState<Frequence>('mois');
  const [date, setDate] = useState(aujourdhui);
  const [nouvelle, setNouvelle] = useState('');
  const [erreur, setErreur] = useState('');
  const occupe = useRef(false);
  const suite = () => { setErreur(''); setEtape((e) => e + 1); };
  /** Évite les doubles enregistrements si le bouton est touché deux fois. */
  const unSeul = (f: () => Promise<unknown>) => async () => {
    if (occupe.current) return;
    occupe.current = true;
    try { await f(); } finally { occupe.current = false; }
  };
  const revenu = unSeul(async () => {
    const v = lireMontant(montant);
    if (!v) return setErreur('Saisis un montant, ou passe cette étape.');
    if (await ecrire((x) => x.enregistrerRecurrence({ type: 'revenu', nom: source.trim() || 'Revenu', montant: v, categorieId: null, frequence, prochaineDate: date }))) suite();
  });
  const ajouter = unSeul(async () => {
    if (nouvelle.trim() && (await ecrire((x) => x.enregistrerCategorie({ nom: nouvelle, archivee: false })))) setNouvelle('');
  });
  const categories = async () => {
    if (!d.categories.some((c) => !c.archivee)) return setErreur('Garde au moins une catégorie.');
    if (nouvelle.trim()) await ajouter();
    suite();
  };
  const finir = (alertes: boolean) => unSeul(async () => {
    if (alertes) await demanderAlertes().catch(() => false);
    await ecrire((x) => x.regler({ premierLancementFait: true }));
  })();

  return (
    <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ padding: 16, paddingTop: m.top + 20, paddingBottom: m.bottom + 40 }}>
      <View accessible accessibilityLabel={`Étape ${etape + 1} sur ${ETAPES}`} style={{ flexDirection: 'row', gap: 6, marginBottom: 24 }}>
        {Array.from({ length: ETAPES }, (_, i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= etape ? th.brique : th.trait }} />)}
      </View>
      {etape === 0 && (
        <>
          <T t={32} g={700} accessibilityRole="header">Quel est ton revenu principal ?</T>
          <T style={{ marginTop: 8 }}>Il sera compté quand tu confirmeras l&apos;avoir reçu.</T>
          <Champ nom="Source" value={source} onChangeText={setSource} maxLength={60} />
          <Champ nom="Montant en TND" value={montant} onChangeText={setMontant} keyboardType="decimal-pad" />
          <Discret style={{ marginTop: 12, marginBottom: 5 }}>Fréquence</Discret>
          <Choix nom="Fréquence" options={[['mois', 'Mois'], ['semaine', 'Semaine'], ['une', 'Une fois']]} valeur={frequence} onChange={setFrequence} />
          <ChampDate nom="Date de réception" valeur={date} onChange={setDate} />
          <Erreur texte={erreur} />
          <Bouton ton="brique" titre="Continuer" onPress={revenu} style={{ marginTop: 18 }} />
          <Bouton ton="nu" titre="Passer cette étape" onPress={suite} style={{ marginTop: 6 }} />
        </>
      )}
      {etape === 1 && (
        <>
          <T t={32} g={700} accessibilityRole="header">Dans quoi dépenses-tu ?</T>
          <T style={{ marginTop: 8, marginBottom: 12 }}>Garde les catégories utiles. Tu pourras en changer.</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {d.categories.map((c) => (
              <Pressable key={c.id} accessibilityRole="checkbox" accessibilityState={{ checked: !c.archivee }} aria-checked={!c.archivee} onPress={() => ecrire((x) => x.enregistrerCategorie({ ...c, archivee: !c.archivee }))} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 11, backgroundColor: c.archivee ? th.carte : th.encre }}>
                <T g={c.archivee ? 400 : 700} c={c.archivee ? th.encre : th.fond}>{c.nom}</T>
              </Pressable>
            ))}
          </View>
          <Champ nom="Ajouter une catégorie, facultatif" value={nouvelle} onChangeText={setNouvelle} onSubmitEditing={ajouter} maxLength={30} />
          <Erreur texte={erreur} />
          <Bouton ton="brique" titre="Continuer" onPress={categories} style={{ marginTop: 18 }} />
        </>
      )}
      {etape === 2 && (
        <>
          <T t={32} g={700} accessibilityRole="header">Recevoir ton bilan ?</T>
          <T style={{ marginVertical: 12 }}>Une notification le dimanche à 20 h, sans aucun montant affiché. Tu pourras changer le jour et l&apos;heure.</T>
          <Bouton ton="brique" titre="Autoriser les notifications" onPress={() => finir(true)} />
          <Bouton ton="nu" titre="Pas maintenant" onPress={() => finir(false)} style={{ marginTop: 6 }} />
        </>
      )}
    </ScrollView>
  );
}
