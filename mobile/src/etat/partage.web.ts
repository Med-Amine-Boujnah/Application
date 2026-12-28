/** Aperçu web : simple téléchargement. */
export async function partagerCsv(contenu: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([contenu], { type: 'text/csv' }));
  a.download = 'budget-operations.csv';
  a.click();
}
export function effacerCopie() {}
