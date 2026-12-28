const FINE = '\u202f';
const INSECABLE = '\u00a0';
export const DEVISE = 'TND';
/** Limite de saisie : 9 999 999,999 TND. */
export const MONTANT_MAX = 9_999_999_999;

const milliers = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, FINE);

/** Montant exact : 12 500 millimes donnent « 12,500 TND », 420 000 donnent « 420 TND ». */
export const formater = (millimes: number) => {
  const a = Math.abs(millimes);
  const reste = a % 1000;
  return (millimes < 0 ? '−' : '') + milliers(Math.floor(a / 1000)) + (reste ? ',' + String(reste).padStart(3, '0') : '') + INSECABLE + DEVISE;
};
/** Résultat d'un calcul, arrondi au dinar. */
export const formaterArrondi = (millimes: number) => formater((Math.round(millimes / 1000) || 0) * 1000);
export const avecSigne = (millimes: number) => (millimes > 0 ? '+' : '') + formater(millimes);
export const pourcent = (x: number) => `${Math.round(x * 100) || 0}${INSECABLE}%`;

/** Lit « 12 », « 12,5 » ou « 1 250.750 » sans passer par un nombre à virgule. null si invalide. */
export const lireMontant = (texte: string): number | null => {
  const m = /^(\d+)?(?:[.,](\d{0,3}))?$/.exec(texte.replace(/[\s\u00a0\u202f]/g, ''));
  if (!m || (!m[1] && !m[2])) return null;
  const v = Number(m[1] ?? 0) * 1000 + Number((m[2] ?? '').padEnd(3, '0'));
  return v <= MONTANT_MAX ? v : null;
};
/** Montant en millimes vers le texte d'un champ : 12500 donne « 12,5 ». */
export const versSaisie = (millimes: number) =>
  String(Math.floor(millimes / 1000)) + (millimes % 1000 ? ',' + String(millimes % 1000).padStart(3, '0').replace(/0+$/, '') : '');

/** Pavé numérique : applique une touche au texte en cours. */
export const toucher = (texte: string, touche: string) => {
  if (touche === 'effacer') return texte.slice(0, -1);
  if (touche === ',') return texte.includes(',') ? texte : (texte || '0') + ',';
  const [entier, decimales] = texte.split(',');
  if (decimales !== undefined ? decimales.length >= 3 : entier.length >= 7) return texte;
  return texte === '0' ? touche : texte + touche;
};
