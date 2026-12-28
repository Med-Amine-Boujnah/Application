import { Discret, Liste, Ligne, Page, T } from '../composants/ui';
import { resteADepenser } from '../domaine/argent';
import { formater, formaterArrondi } from '../domaine/montants';
import { useMagasin } from '../etat/Magasin';

export default function Calcul() {
  const { donnees, aujourdhui } = useMagasin();
  const r = resteADepenser(donnees, aujourdhui);
  return (
    <Page titre="Reste à dépenser">
      <Liste>
        <Ligne premiere titre="Revenus confirmés du mois" droite={formater(r.recus)} />
        <Ligne titre="Dépenses déjà faites" droite={'−' + formater(r.faites)} />
        <Ligne titre="Dépenses récurrentes à venir" droite={'−' + formater(r.aVenir)} />
        <Ligne titre="Épargne prévue" detail="Modifiable dans les réglages" droite={'−' + formater(r.epargne)} />
        <Ligne titre={<T g={700}>{r.disponible < 0 ? 'Dépassement' : 'Disponible'}</T>} droite={formater(Math.abs(r.disponible))} />
      </Liste>
      <T style={{ marginTop: 14 }}>{r.disponible < 0 ? 'Il manque ce montant pour finir le mois.' : `Divisé par ${r.jours} jour${r.jours > 1 ? 's' : ''}, aujourd'hui compris : ${formaterArrondi(Math.floor(r.parJour / 1000) * 1000)} par jour.`}</T>
      {r.disponible >= 0 && <Discret>Arrondi au dinar inférieur.</Discret>}
    </Page>
  );
}
