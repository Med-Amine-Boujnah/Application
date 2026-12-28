import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { trouver } from '../composants/argent';
import { Bouton, Champ, Discret, Erreur, Page, revenir } from '../composants/ui';
import { plafond } from '../domaine/argent';
import { lireMontant, versSaisie } from '../domaine/montants';
import { useMagasin } from '../etat/Magasin';

export default function Plafond() {
  const { categorie } = useLocalSearchParams<{ categorie: string }>();
  const { donnees: d, aujourdhui, ecrire } = useMagasin();
  const actuel = plafond(d.budgets, categorie, aujourdhui);
  const [texte, setTexte] = useState(actuel ? versSaisie(actuel) : '');
  const [erreur, setErreur] = useState('');
  const fixer = async (v: number) => {
    if (await ecrire((x) => x.fixerPlafond(categorie, aujourdhui, v), { texte: v ? 'Plafond enregistré' : 'Plafond retiré', annuler: (x) => x.fixerPlafond(categorie, aujourdhui, actuel ?? 0) })) revenir();
  };
  return (
    <Page titre={trouver(d.categories, categorie).nom}>
      <Champ nom="Plafond par mois, en TND" value={texte} onChangeText={setTexte} keyboardType="decimal-pad" autoFocus />
      <Discret style={{ marginTop: 8 }}>L&apos;application te prévient à 80 % puis à 100 %. Le plafond vaut aussi pour les mois suivants.</Discret>
      <Erreur texte={erreur} />
      <Bouton ton="brique" titre="Enregistrer" style={{ marginTop: 14 }} onPress={() => { const v = lireMontant(texte); if (v) fixer(v); else setErreur('Saisis un montant supérieur à zéro.'); }} />
      {actuel && <Bouton ton="nu" titre="Retirer le plafond" onPress={() => fixer(0)} style={{ marginTop: 6 }} />}
    </Page>
  );
}
