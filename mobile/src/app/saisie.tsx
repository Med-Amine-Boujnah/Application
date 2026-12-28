import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { ChampDate } from '../composants/ChampDate';
import { Effacer } from '../composants/icones';
import { useTheme } from '../composants/theme';
import { Bouton, Choix, Erreur, IconeCategorie, Interrupteur, Liste, Page, revenir, s, T } from '../composants/ui';
import { depenses, plafond, proposerCategorie, seuil } from '../domaine/argent';
import { debutMois, finMois } from '../domaine/dates';
import { DEVISE, formater, lireMontant, toucher, versSaisie } from '../domaine/montants';
import type { TypeOperation } from '../domaine/types';
import { useMagasin } from '../etat/Magasin';

const TOUCHES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'effacer'];

export default function Saisie() {
  const th = useTheme();
  const p = useLocalSearchParams<{ id?: string; type?: TypeOperation; date?: string }>();
  const { donnees: d, aujourdhui, ecrire, dire } = useMagasin();
  // Le message de la saisie précédente recouvrirait les catégories.
  useEffect(() => dire(null), [dire]);
  const [existante] = useState(() => d.operations.find((o) => o.id === p.id));
  const [type, setType] = useState<TypeOperation>(existante?.type ?? p.type ?? 'depense');
  const [texte, setTexte] = useState(existante ? versSaisie(existante.montant) : '');
  const [note, setNote] = useState(existante?.note ?? '');
  const [date, setDate] = useState(existante?.date ?? p.date ?? aujourdhui);
  const [choisie, setChoisie] = useState(existante?.categorieId ?? null);
  const [erreur, setErreur] = useState('');
  const occupe = useRef(false);

  const proposee = proposerCategorie(d.operations, d.categories, note, existante?.id);
  const active = choisie ?? proposee;
  const revenu = type === 'revenu';
  const nomDe = (id: string | null) => d.categories.find((c) => c.id === id)?.nom ?? '';

  const enregistrer = async (categorieId: string | null) => {
    if (occupe.current) return;
    const montant = lireMontant(texte);
    if (!montant) return setErreur("Saisis d'abord le montant.");
    if (!revenu && !categorieId) return setErreur('Choisis une catégorie.');
    occupe.current = true;
    const op = { type, montant, date, categorieId: revenu ? null : categorieId, note };
    const mot = { depense: 'Dépense', revenu: 'Revenu', remboursement: 'Remboursement' }[type];
    let texteMessage = existante ? 'Opération modifiée, totaux recalculés' : `${mot} de ${formater(montant)} ${type === 'depense' ? 'ajoutée' : 'ajouté'}${revenu ? '' : ', ' + nomDe(categorieId)}`;
    const plaf = categorieId && type === 'depense' ? plafond(d.budgets, categorieId, date) : null;
    if (plaf && categorieId) {
      const compter = (l: typeof d.operations) => depenses(l, debutMois(date), finMois(date), categorieId);
      const apres = seuil(compter([...d.operations.filter((o) => o.id !== existante?.id), { ...op, id: '', creeLe: 0 }]), plaf);
      if (apres > seuil(compter(d.operations), plaf)) texteMessage = `${nomDe(categorieId)} : ${apres} % du plafond atteint`;
    }
    let id = existante?.id;
    const ok = await ecrire(async (x) => { id = await x.enregistrerOperation({ ...op, id }); }, {
      texte: texteMessage,
      annuler: (x) => (existante ? x.enregistrerOperation(existante) : x.supprimerOperation(id!)),
    });
    occupe.current = false;
    if (ok) revenir();
    else setErreur("Rien n'a été enregistré. Réessaie.");
  };
  const supprimer = async () => {
    if (!existante) return;
    if (await ecrire((x) => x.supprimerOperation(existante.id), { texte: 'Opération supprimée, totaux recalculés', annuler: (x) => x.retablirOperation(existante.id) })) revenir();
  };

  return (
    <Page titre={existante ? "Modifier l'opération" : 'Ajouter'}>
      {!existante && <Choix nom="Type d'opération" options={[['depense', 'Dépense'], ['revenu', 'Revenu']] as const} valeur={revenu ? 'revenu' : 'depense'} onChange={setType} />}
      <T t={44} g={700} accessibilityLabel={`Montant : ${texte || '0'} dinars`} accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit style={{ textAlign: 'center', marginVertical: 4 }}>
        {texte || '0'} <T t={20} g={700} c={th.discret}>{DEVISE}</T>
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
        {TOUCHES.map((k) => (
          <Pressable key={k} accessibilityRole="button" accessibilityLabel={k === 'effacer' ? 'Effacer' : k === ',' ? 'Virgule' : k} onPress={() => { setTexte((t) => toucher(t, k)); setErreur(''); }} style={({ pressed }) => ({ flexBasis: '32%', flexGrow: 1, height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? th.trait : th.carte })}>
            {k === 'effacer' ? <Effacer color={th.encre} /> : <T t={22} g={500}>{k}</T>}
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
        <TextInput accessibilityLabel={revenu ? 'Source' : 'Note'} placeholder={revenu ? 'Source' : 'Note, facultatif'} placeholderTextColor={th.discret} value={note} onChangeText={setNote} maxLength={120} style={[s.champ, { flex: 1, minWidth: 0, borderColor: th.trait, backgroundColor: th.carte, color: th.encre }]} />
        <ChampDate sansNom nom="Date" valeur={date} onChange={setDate} />
      </View>
      {!revenu && (
        <>
          <T g={700} style={{ marginTop: 12, marginBottom: 8 }}>{existante ? 'Catégorie' : proposee ? `Proposé : ${nomDe(proposee)}. Touche une catégorie pour enregistrer` : 'Touche une catégorie pour enregistrer'}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {d.categories.filter((c) => !c.archivee || c.id === choisie).map((c) => (
              <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={existante ? c.nom : `Enregistrer dans ${c.nom}`} accessibilityState={{ selected: c.id === active }} onPress={() => (existante ? setChoisie(c.id) : enregistrer(c.id))} style={({ pressed }) => ({ flexBasis: '31%', flexGrow: 1, alignItems: 'center', gap: 3, paddingVertical: 5, borderRadius: 12, borderWidth: 3, borderColor: c.id === active ? th.encre : 'transparent', backgroundColor: pressed ? th.trait : th.carte })}>
                <IconeCategorie c={c} taille={32} />
                <T t={14} g={c.id === active ? 700 : 400} style={{ textAlign: 'center' }}>{c.nom}</T>
              </Pressable>
            ))}
          </View>
        </>
      )}
      <Erreur texte={erreur} />
      {!revenu && <View style={{ marginTop: 10 }}><Liste><Interrupteur premiere titre="C'est un remboursement" valeur={type === 'remboursement'} onChange={(v) => setType(v ? 'remboursement' : 'depense')} /></Liste></View>}
      {(revenu || existante) && <Bouton ton="brique" titre={revenu && !existante ? 'Enregistrer le revenu' : 'Enregistrer'} onPress={() => enregistrer(active)} style={{ marginTop: 12 }} />}
      {existante && <Bouton ton="nu" titre="Supprimer" onPress={supprimer} style={{ marginTop: 6 }} />}
    </Page>
  );
}
