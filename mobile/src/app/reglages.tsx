import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';
import { ChampDate } from '../composants/ChampDate';
import { useTheme } from '../composants/theme';
import { Bouton, Carte, Champ, Chevron, Discret, Erreur, Interrupteur, Ligne, Liste, Page, T } from '../composants/ui';
import { versCsv } from '../domaine/export';
import { JOURS } from '../domaine/dates';
import { lireMontant, versSaisie } from '../domaine/montants';
import { alertesAutorisees, demanderAlertes, programmerAlertes } from '../etat/alertes';
import { useMagasin } from '../etat/Magasin';
import { partagerCsv } from '../etat/partage';

const Titre = ({ children }: { children: string }) => <T t={18} g={700} accessibilityRole="header" style={{ marginTop: 20, marginBottom: 8 }}>{children}</T>;

export default function EcranReglages() {
  const th = useTheme();
  const { donnees, chiffree, ecrire, dire } = useMagasin();
  const r = donnees.reglages;
  const [autorise, setAutorise] = useState(true);
  const [epargne, setEpargne] = useState(r.epargneMensuelle ? versSaisie(r.epargneMensuelle) : '');
  const [erreur, setErreur] = useState('');
  useEffect(() => { alertesAutorisees().then(setAutorise); }, []);
  const autoriser = async () => {
    const ok = await demanderAlertes();
    setAutorise(ok);
    if (ok) await programmerAlertes(r);
    else if (Platform.OS !== 'web') Linking.openSettings();
  };
  const exporter = async () => {
    if (!donnees.operations.length) return dire({ texte: "Il n'y a encore aucune opération à exporter." });
    try {
      await partagerCsv(versCsv(donnees));
    } catch (e) {
      console.error(e);
      dire({ texte: "L'export a échoué. Réessaie." });
    }
  };
  return (
    <Page titre="Réglages">
      <Titre>Notifications</Titre>
      {!autorise && <Carte><T g={700}>Les notifications sont bloquées</T><Discret>Sans elles, le bilan ne peut pas t&apos;être rappelé.</Discret><Bouton titre="Autoriser" onPress={autoriser} style={{ marginTop: 10 }} /></Carte>}
      <Liste>
        <Interrupteur premiere titre="Bilan hebdomadaire" detail={`Le ${JOURS[r.bilanJour]} à ${r.bilanHeure}`} valeur={r.bilanActif} onChange={(v) => ecrire((x) => x.regler({ bilanActif: v }))} />
        <Interrupteur titre="Rappel de saisie le soir" detail="Chaque jour à 21:00" valeur={r.rappelSoir} onChange={(v) => ecrire((x) => x.regler({ rappelSoir: v }))} />
      </Liste>
      {r.bilanActif && (
        <>
          <Discret style={{ marginTop: 12 }}>Jour du bilan</Discret>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 5 }}>
            {[1, 2, 3, 4, 5, 6, 0].map((j) => (
              <Pressable key={j} accessibilityRole="radio" accessibilityState={{ checked: j === r.bilanJour }} onPress={() => ecrire((x) => x.regler({ bilanJour: j }))} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 13, borderRadius: 11, backgroundColor: j === r.bilanJour ? th.encre : th.carte }}>
                <T t={15} g={j === r.bilanJour ? 700 : 400} c={j === r.bilanJour ? th.fond : th.encre}>{JOURS[j]}</T>
              </Pressable>
            ))}
          </View>
          <ChampDate heure nom="Heure du bilan" valeur={r.bilanHeure} onChange={(v) => ecrire((x) => x.regler({ bilanHeure: v }))} />
        </>
      )}
      <Titre>Argent</Titre>
      <Liste><Ligne premiere titre="Catégories" detail="Ajouter, renommer, archiver" droite={<Chevron />} onPress={() => router.push('/categories')} /></Liste>
      <Champ nom="Épargne prévue par mois, en TND" value={epargne} onChangeText={setEpargne} keyboardType="decimal-pad" placeholder="0" />
      <Erreur texte={erreur} />
      <Bouton titre="Enregistrer l'épargne" style={{ marginTop: 8 }} onPress={() => { const v = epargne.trim() ? lireMontant(epargne) : 0; if (v === null) return setErreur('Saisis un montant valide.'); setErreur(''); ecrire((x) => x.regler({ epargneMensuelle: v }), { texte: 'Épargne prévue enregistrée' }); }} />
      <Discret style={{ marginTop: 6 }}>Ce montant est retiré du reste à dépenser.</Discret>
      <Titre>Mes données</Titre>
      <Liste><Ligne premiere titre="Exporter en CSV" detail="S'ouvre dans Excel. Le fichier n'est pas chiffré." droite={<Chevron />} onPress={exporter} /></Liste>
      <Discret style={{ marginTop: 6 }}>Exporte chaque semaine et garde le fichier hors du téléphone : l&apos;application n&apos;a pas encore de sauvegarde.</Discret>
      <Titre>Confidentialité</Titre>
      <Liste><Ligne premiere titre="Données sur ce téléphone" detail={chiffree ? 'Base chiffrée. Rien ne quitte ton téléphone, sauf ce que tu exportes.' : "Version d'essai : la base n'est pas chiffrée."} /></Liste>
    </Page>
  );
}
