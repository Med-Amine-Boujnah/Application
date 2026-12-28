import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { dateLocale } from '../domaine/dates';
import type { Donnees } from '../domaine/types';
import type { Depot } from '../donnees/depot';
import { ouvrirDepot } from '../donnees/ouvrir';
import { programmerAlertes } from './alertes';
import { effacerCopie } from './partage';

/** Une écriture à la fois : expo-sqlite mêlerait sinon deux transactions. */
let file: Promise<unknown> = Promise.resolve();
const enchainer = <R,>(tache: () => Promise<R>) => {
  const suite = file.then(tache);
  file = suite.catch(() => {});
  return suite;
};

type Message = { texte: string; annuler?: (d: Depot) => Promise<unknown> };
type Magasin = {
  donnees: Donnees;
  aujourdhui: string;
  chiffree: boolean;
  message: Message | null;
  dire: (m: Message | null) => void;
  /** Écrit dans la base, puis recharge : tous les totaux affichés viennent des mêmes données. Rend false en cas d'échec. */
  ecrire: (tache: (d: Depot) => Promise<unknown>, message?: Message) => Promise<boolean>;
};
const Contexte = createContext<Magasin | null>(null);

export function useMagasin() {
  const m = useContext(Contexte);
  if (!m) throw new Error('Magasin absent');
  return m;
}

export function FournisseurMagasin({ children, attente, erreur }: { children: ReactNode; attente: ReactNode; erreur: (message: string, reessayer: () => void) => ReactNode }) {
  const [base, setBase] = useState<{ depot: Depot; chiffree: boolean } | null>(null);
  const [donnees, setDonnees] = useState<Donnees | null>(null);
  const [panne, setPanne] = useState<string | null>(null);
  const [aujourdhui, setAujourdhui] = useState(() => dateLocale());
  const [message, setMessage] = useState<Message | null>(null);

  const demarrer = useCallback(() => {
    ouvrirDepot()
      .then(async (b) => {
        setDonnees(await b.depot.charger());
        setBase(b);
      })
      .catch((e: unknown) => setPanne(e instanceof Error ? e.message : String(e)));
  }, []);
  useEffect(demarrer, [demarrer]);
  useEffect(() => {
    try {
      effacerCopie();
    } catch (e) {
      console.warn(e);
    }
  }, []);

  // La date change à minuit, ou pendant que l'application est en arrière-plan.
  useEffect(() => {
    const actualiser = () => setAujourdhui(dateLocale());
    const horloge = setInterval(actualiser, 30_000);
    const abonnement = AppState.addEventListener('change', (e) => e === 'active' && actualiser());
    return () => {
      clearInterval(horloge);
      abonnement.remove();
    };
  }, []);

  useEffect(() => {
    if (!message) return;
    const minuteur = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(minuteur);
  }, [message]);

  const depot = base?.depot;
  const ecrire = useCallback<Magasin['ecrire']>(
    (tache, m) =>
      enchainer(async () => {
        if (!depot) return false;
        try {
          await tache(depot);
          setDonnees(await depot.charger());
          if (m) setMessage(m);
          return true;
        } catch (e) {
          console.error(e);
          setMessage({ texte: "Rien n'a été enregistré. Réessaie." });
          return false;
        }
      }),
    [depot]
  );

  const reglages = donnees?.reglages;
  const cleAlertes = reglages && [reglages.premierLancementFait, reglages.bilanActif, reglages.bilanJour, reglages.bilanHeure, reglages.rappelSoir].join();
  useEffect(() => {
    if (reglages?.premierLancementFait) programmerAlertes(reglages).catch(console.warn);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seuls ces réglages changent les alertes
  }, [cleAlertes]);

  const valeur = useMemo(
    () => (base && donnees ? { donnees, aujourdhui, chiffree: base.chiffree, message, dire: setMessage, ecrire } : null),
    [base, donnees, aujourdhui, message, ecrire]
  );
  if (panne)
    return erreur(panne, () => {
      setPanne(null);
      demarrer();
    });
  return valeur ? <Contexte value={valeur}>{children}</Contexte> : attente;
}
