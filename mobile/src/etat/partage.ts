import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const fichier = () => new File(Paths.cache, 'budget-operations.csv');

/** Ouvre le partage du téléphone. Le fichier n'est pas chiffré : la copie temporaire est effacée au prochain démarrage. */
export async function partagerCsv(contenu: string) {
  const f = fichier();
  f.create({ overwrite: true });
  f.write(contenu);
  await Sharing.shareAsync(f.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text', dialogTitle: 'Exporter mes opérations' });
}
export function effacerCopie() {
  const f = fichier();
  if (f.exists) f.delete();
}
