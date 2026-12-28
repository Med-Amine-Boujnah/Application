import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { CarteEcheance, LigneOperation } from '../composants/argent';
import { Droite, Gauche } from '../composants/icones';
import { useTheme } from '../composants/theme';
import { Bande, Bouton, BoutonIcone, Carte, Discret, IconeCategorie, Lien, Ligne, Liste, Page, s, Section, T } from '../composants/ui';
import { aConfirmer, comparer, depenses, parCategorie, plusGrosses, sansSaisie, solde } from '../domaine/argent';
import { ajouterJours, dateCourte, debutMois, finMois, lundi, majuscule, nomMois } from '../domaine/dates';
import { avecSigne, formater, pourcent } from '../domaine/montants';
import type { ReponseRevenu } from '../domaine/types';
import { useMagasin } from '../etat/Magasin';

export default function Bilan() {
  const th = useTheme();
  const p = useLocalSearchParams<{ semaine?: string }>();
  const { donnees: d, aujourdhui, ecrire } = useMagasin();
  const courante = lundi(aujourdhui);
  const [semaine, setSemaine] = useState(p.semaine ?? courante);
  const [arrivee] = useState(p.semaine ?? courante);
  const fin = ajouterJours(semaine, 6);
  const ops = d.operations;
  const c = comparer(ops, semaine);
  const parts = parCategorie(ops, d.categories, semaine, fin);
  const grosses = plusGrosses(ops, semaine, fin);
  const reponse = d.bilans.find((b) => b.semaine === semaine);
  // « Mois en cours » pour la semaine en cours ; pour une semaine passée, le mois où elle se termine.
  const repere = semaine === courante ? aujourdhui : fin;
  const demander = semaine === courante || semaine === arrivee;
  const revenusAttendus = aConfirmer(d.recurrences, aujourdhui).filter((r) => r.type === 'revenu');
  const nouveauRevenu = () => router.push({ pathname: '/saisie', params: { type: 'revenu', ...(semaine === courante ? {} : { date: fin }) } });
  const repondre = async (revenu: ReponseRevenu) => {
    if ((await ecrire((x) => x.repondreBilan(semaine, { revenu }))) && revenu === 'oui' && !revenusAttendus.length) nouveauRevenu();
  };
  const plusAncienne = lundi(ops.at(-1)?.date ?? courante);
  const passees: string[] = [];
  for (let x = ajouterJours(courante, -7); x >= plusAncienne; x = ajouterJours(x, -7)) passees.push(x);
  const libelle = (x: string) => `${dateCourte(x)} au ${dateCourte(ajouterJours(x, 6))}`;

  return (
    <Page titre="Bilan de la semaine" large>
      <View style={{ paddingHorizontal: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <BoutonIcone nom="Semaine précédente" onPress={() => setSemaine(ajouterJours(semaine, -7))}><Gauche color={th.encre} /></BoutonIcone>
          <T g={700} style={{ flex: 1, textAlign: 'center' }}>{libelle(semaine)}</T>
          <BoutonIcone nom="Semaine suivante" desactive={semaine >= courante} onPress={() => setSemaine(ajouterJours(semaine, 7))}><Droite color={th.encre} /></BoutonIcone>
        </View>
        {demander && (!reponse?.revenu || reponse.revenu === 'tard') && (
          <Carte>
            <T t={18} g={700}>As-tu reçu un revenu cette semaine ?</T>
            {reponse?.revenu === 'tard' && <Discret>Tu as choisi de répondre plus tard.</Discret>}
            <View style={s.boutons}>
              <Bouton titre="Oui" onPress={() => repondre('oui')} style={{ flex: 1 }} />
              <Bouton titre="Non" ton="doux" onPress={() => repondre('non')} style={{ flex: 1 }} />
              <Bouton titre="Plus tard" ton="doux" onPress={() => repondre('tard')} style={{ flex: 1.3, paddingHorizontal: 8 }} />
            </View>
          </Carte>
        )}
        {demander && reponse?.revenu === 'oui' && <>{revenusAttendus.map((r) => <CarteEcheance key={r.id + r.prochaineDate} r={r} />)}<Lien titre="Ajouter un autre revenu" onPress={nouveauRevenu} /></>}
        {sansSaisie(ops, semaine) && (
          <Carte>
            <T t={18} g={700}>Aucune dépense saisie cette semaine</T>
            <Discret>{reponse?.sansDepense ? "C'est noté : tu n'as rien dépensé." : "N'y a-t-il rien eu, ou la saisie a-t-elle été oubliée ?"}</Discret>
            {!reponse?.sansDepense && (
              <View style={s.boutons}>
                <Bouton titre="Rien dépensé" onPress={() => ecrire((x) => x.repondreBilan(semaine, { sansDepense: true }))} style={{ flex: 1 }} />
                <Bouton titre="J'ai oublié" ton="doux" onPress={() => router.push({ pathname: '/saisie', params: { date: semaine === courante ? aujourdhui : fin } })} style={{ flex: 1 }} />
              </View>
            )}
          </Carte>
        )}
      </View>
      <View style={s.bandeau}>
        <T c="#ffffff">Tu as dépensé</T>
        <T t={46} g={700} c="#ffffff" numberOfLines={1} adjustsFontSizeToFit>{formater(c.actuel)}</T>
        <T c="#ffffff">{c.taux === null ? `${avecSigne(c.ecart)} par rapport à la semaine précédente, restée à zéro` : `${avecSigne(c.ecart)} (${(c.taux > 0 ? '+' : c.taux < 0 ? '−' : '') + pourcent(Math.abs(c.taux))}) par rapport à la semaine précédente`}</T>
      </View>
      {parts.length > 0 && (
        <Section titre="Dans quoi">
          <Carte>
            <Bande parts={parts} />
            {parts.map((x) => (
              <View key={x.categorie.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7 }}>
                <IconeCategorie c={x.categorie} />
                <T style={{ flex: 1 }}>{x.categorie.nom}</T>
                <T g={700}>{formater(x.montant)}</T>
                {c.actuel > 0 && <T style={{ minWidth: 46, textAlign: 'right' }}>{pourcent(x.montant / c.actuel)}</T>}
              </View>
            ))}
          </Carte>
        </Section>
      )}
      {grosses.length > 0 && <Section titre="Tes plus grosses dépenses"><Liste>{grosses.map((o, i) => <LigneOperation key={o.id} o={o} premiere={!i} />)}</Liste></Section>}
      <Section titre="Solde">
        <Liste>
          <Ligne premiere titre="Semaine" droite={formater(solde(ops, semaine, fin))} />
          <Ligne titre={majuscule(nomMois(repere))} droite={formater(solde(ops, debutMois(repere), finMois(repere)))} />
        </Liste>
      </Section>
      {semaine === courante && <View style={s.section}><Bouton ton="doux" titre="Ajuster les budgets" onPress={() => router.navigate('/argent')} /></View>}
      {passees.length > 0 && (
        <Section titre="Bilans passés">
          <Liste>{passees.map((x, i) => <Ligne key={x} premiere={!i} onPress={() => setSemaine(x)} titre={libelle(x)} droite={formater(depenses(ops, x, ajouterJours(x, 6)))} />)}</Liste>
        </Section>
      )}
    </Page>
  );
}
