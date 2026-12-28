import { router } from 'expo-router';
import { useRef } from 'react';
import { View } from 'react-native';
import { dateRelative } from '../domaine/dates';
import { formater } from '../domaine/montants';
import type { Categorie, Operation, Recurrence } from '../domaine/types';
import type { Depot } from '../donnees/depot';
import { useMagasin } from '../etat/Magasin';
import { FlecheBas } from './icones';
import { useTheme } from './theme';
import { Bouton, Carte, Discret, IconeCategorie, Ligne, s, T } from './ui';

const INCONNUE = { nom: 'Autres', icone: 'etiquette', couleur: '#66605a' };
export const trouver = (l: Categorie[], id: string | null) => l.find((c) => c.id === id) ?? INCONNUE;

export function LigneOperation({ o, premiere }: { o: Operation; premiere?: boolean }) {
  const th = useTheme();
  const { donnees } = useMagasin();
  const revenu = o.type === 'revenu';
  const c = trouver(donnees.categories, o.categorieId);
  const nom = revenu ? 'Revenu' : c.nom;
  const montant = (o.type === 'depense' ? '−' : '+') + formater(o.montant);
  return (
    <Ligne
      premiere={premiere}
      onPress={() => router.push({ pathname: '/saisie', params: { id: o.id } })}
      etiquette={`${o.note || nom}, ${montant}, modifier`}
      gauche={revenu ? <View style={{ width: 38, height: 38, borderRadius: 11, backgroundColor: th.encre, alignItems: 'center', justifyContent: 'center' }}><FlecheBas size={20} color={th.carte} /></View> : <IconeCategorie c={c} />}
      titre={o.note || nom}
      detail={o.type === 'remboursement' ? `Remboursement, ${nom}` : nom}
      droite={montant}
    />
  );
}

/** Échéance arrivée à sa date : rien n'est compté avant la réponse. */
export function CarteEcheance({ r }: { r: Recurrence }) {
  const { aujourdhui, ecrire } = useMagasin();
  const occupe = useRef(false);
  const revenu = r.type === 'revenu';
  const traiter = async (confirmer: boolean) => {
    if (occupe.current) return;
    occupe.current = true;
    let op: string | null = null;
    await ecrire(async (d: Depot) => { op = await d.traiterEcheance(r, confirmer); }, {
      texte: confirmer ? `${r.nom} : ${formater(r.montant)} ${revenu ? 'reçus' : 'enregistrés'}` : `${r.nom} : non compté`,
      annuler: (d) => d.annulerEcheance(r, op),
    });
    occupe.current = false;
  };
  return (
    <Carte>
      <T g={700}>{r.nom} : {formater(r.montant)}{revenu ? ' reçus ?' : ''}</T>
      <Discret>{revenu ? `Prévu ${dateRelative(r.prochaineDate, aujourdhui)}. Compté seulement après ta confirmation.` : `Dépense récurrente prévue ${dateRelative(r.prochaineDate, aujourdhui)}.`}</Discret>
      <View style={s.boutons}>
        <Bouton titre={revenu ? 'Oui, reçu' : 'Enregistrer'} onPress={() => traiter(true)} style={{ flex: 1 }} />
        <Bouton titre={revenu ? 'Pas cette fois' : 'Passer'} ton="doux" onPress={() => traiter(false)} style={{ flex: 1 }} />
      </View>
    </Carte>
  );
}
