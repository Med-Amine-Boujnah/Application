import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ChampDate } from '../composants/ChampDate';
import { useTheme } from '../composants/theme';
import { Bouton, Champ, Choix, Discret, Erreur, Page, revenir, T } from '../composants/ui';
import { lireMontant, versSaisie } from '../domaine/montants';
import type { Frequence, Recurrence } from '../domaine/types';
import { useMagasin } from '../etat/Magasin';

export default function EcranRecurrence() {
  const th = useTheme();
  const p = useLocalSearchParams<{ id?: string; type?: Recurrence['type'] }>();
  const { donnees: d, aujourdhui, ecrire } = useMagasin();
  const [r] = useState(() => d.recurrences.find((x) => x.id === p.id));
  const type = r?.type ?? p.type ?? 'depense';
  const [nom, setNom] = useState(r?.nom ?? '');
  const [montant, setMontant] = useState(r ? versSaisie(r.montant) : '');
  const [categorieId, setCategorie] = useState(r?.categorieId ?? null);
  const [frequence, setFrequence] = useState<Frequence>(r?.frequence ?? 'mois');
  const [date, setDate] = useState(r?.prochaineDate ?? aujourdhui);
  const [erreur, setErreur] = useState('');
  const enregistrer = async () => {
    const m = lireMontant(montant);
    if (!nom.trim()) return setErreur('Donne un nom.');
    if (!m) return setErreur('Saisis un montant supérieur à zéro.');
    if (type === 'depense' && !categorieId) return setErreur('Choisis une catégorie.');
    if (await ecrire((x) => x.enregistrerRecurrence({ id: r?.id, type, nom, montant: m, categorieId: type === 'revenu' ? null : categorieId, frequence, prochaineDate: date }), { texte: `${nom.trim()} enregistré` })) revenir();
  };
  return (
    <Page titre={type === 'revenu' ? 'Revenu prévu' : 'Dépense récurrente'}>
      <Champ nom={type === 'revenu' ? 'Source' : 'Nom'} value={nom} onChangeText={setNom} maxLength={60} />
      <Champ nom="Montant en TND" value={montant} onChangeText={setMontant} keyboardType="decimal-pad" />
      {type === 'depense' && (
        <View style={{ marginTop: 12 }}>
          <Discret>Catégorie</Discret>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 5 }}>
            {d.categories.filter((c) => !c.archivee || c.id === categorieId).map((c) => (
              <Pressable key={c.id} accessibilityRole="radio" accessibilityState={{ checked: c.id === categorieId }} onPress={() => setCategorie(c.id)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 13, borderRadius: 11, backgroundColor: c.id === categorieId ? th.encre : th.carte }}>
                <T t={15} g={c.id === categorieId ? 700 : 400} c={c.id === categorieId ? th.fond : th.encre}>{c.nom}</T>
              </Pressable>
            ))}
          </View>
        </View>
      )}
      <Discret style={{ marginTop: 12, marginBottom: 5 }}>Fréquence</Discret>
      <Choix nom="Fréquence" options={type === 'revenu' ? [['mois', 'Mois'], ['semaine', 'Semaine'], ['une', 'Une fois']] : [['mois', 'Chaque mois'], ['semaine', 'Chaque semaine']]} valeur={frequence} onChange={setFrequence} />
      <ChampDate nom="Prochaine date" valeur={date} onChange={setDate} />
      <Discret style={{ marginTop: 8 }}>À cette date, l&apos;application te demandera de confirmer. Rien n&apos;est compté avant.</Discret>
      <Erreur texte={erreur} />
      <Bouton ton="brique" titre="Enregistrer" onPress={enregistrer} style={{ marginTop: 14 }} />
      {r && <Bouton ton="nu" titre="Supprimer" style={{ marginTop: 6 }} onPress={async () => { if (await ecrire((x) => x.supprimerRecurrence(r.id), { texte: `${r.nom} supprimé`, annuler: (x) => x.annulerEcheance(r, null) })) revenir(); }} />}
    </Page>
  );
}
