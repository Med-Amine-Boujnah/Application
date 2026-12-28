const UTC = (s: string) => new Date(s + 'T12:00:00Z');
const iso = (d: Date) => d.toISOString().slice(0, 10);
const p2 = (n: number) => String(n).padStart(2, '0');

export const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

/** Date du téléphone, dans son fuseau. */
export const dateLocale = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const versDate = (s: string) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), 12);

export const ajouterJours = (s: string, n: number) => {
  const d = UTC(s);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};
export const ecartJours = (a: string, b: string) => Math.round((UTC(b).getTime() - UTC(a).getTime()) / 864e5);
export const jourSemaine = (s: string) => UTC(s).getUTCDay();
export const lundi = (s: string) => ajouterJours(s, -((jourSemaine(s) + 6) % 7));
export const mois = (s: string) => s.slice(0, 7);
export const debutMois = (s: string) => mois(s) + '-01';
export const finMois = (s: string) => iso(new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7), 0, 12)));
/** Même jour, n mois plus tard ; ramené au dernier jour si le mois est trop court. */
export const ajouterMois = (s: string, n: number, jour = +s.slice(8)) => {
  const debut = iso(new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1 + n, 1, 12)));
  return debut.slice(0, 8) + p2(Math.min(jour, +finMois(debut).slice(8)));
};

export const nomMois = (s: string) => MOIS[+s.slice(5, 7) - 1];
export const dateCourte = (s: string) => `${+s.slice(8)} ${MOIS_COURTS[+s.slice(5, 7) - 1]}`;
export const dateLongue = (s: string) => `${JOURS[jourSemaine(s)]} ${+s.slice(8)} ${nomMois(s)}`;
export const dateRelative = (s: string, aujourdhui: string) => {
  const n = ecartJours(aujourdhui, s);
  if (n === 0) return "aujourd'hui";
  if (n === -1) return 'hier';
  if (n === 1) return 'demain';
  return `le ${dateLongue(s)}${s.slice(0, 4) === aujourdhui.slice(0, 4) ? '' : ' ' + s.slice(0, 4)}`;
};
export const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Semaine résumée par une alerte de bilan : en début de semaine, c'est la précédente. */
export const semaineDuBilan = (jourAlerte: string) => {
  const j = jourSemaine(jourAlerte);
  return j >= 1 && j <= 3 ? ajouterJours(lundi(jourAlerte), -7) : lundi(jourAlerte);
};
