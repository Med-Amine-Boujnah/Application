import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useTheme } from '../composants/theme';
import { Bouton, Champ, Discret, IconeCategorie, Lien, Page, s } from '../composants/ui';
import type { Categorie } from '../domaine/types';
import { useMagasin } from '../etat/Magasin';

function LigneCategorie({ c }: { c: Categorie }) {
  const th = useTheme();
  const { ecrire } = useMagasin();
  const [nom, setNom] = useState(c.nom);
  const renommer = () => {
    if (!nom.trim()) return setNom(c.nom);
    if (nom.trim() !== c.nom) ecrire((x) => x.enregistrerCategorie({ ...c, nom }), { texte: `${c.nom} devient ${nom.trim()}` });
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }}>
      <View style={{ opacity: c.archivee ? 0.5 : 1 }}><IconeCategorie c={c} /></View>
      <TextInput accessibilityLabel={`Nom de la catégorie ${c.nom}`} value={nom} onChangeText={setNom} onEndEditing={renommer} onBlur={renommer} returnKeyType="done" maxLength={30} style={[s.champ, { flex: 1, borderColor: th.trait, backgroundColor: th.carte, color: c.archivee ? th.discret : th.encre }]} />
      <Lien titre={c.archivee ? 'Rétablir' : 'Archiver'} onPress={() => ecrire((x) => x.enregistrerCategorie({ ...c, archivee: !c.archivee }), { texte: `${c.nom} ${c.archivee ? 'rétablie' : 'archivée'}` })} />
    </View>
  );
}

export default function Categories() {
  const { donnees, ecrire } = useMagasin();
  const [nom, setNom] = useState('');
  return (
    <Page titre="Catégories">
      <Discret style={{ marginBottom: 10 }}>Touche un nom pour le changer. Une catégorie archivée garde ses anciennes dépenses.</Discret>
      {donnees.categories.map((c) => <LigneCategorie key={c.id + c.nom} c={c} />)}
      <Champ nom="Nouvelle catégorie" value={nom} onChangeText={setNom} maxLength={30} />
      <Bouton ton="brique" titre="Ajouter" desactive={!nom.trim()} style={{ marginTop: 10 }} onPress={async () => { if (await ecrire((x) => x.enregistrerCategorie({ nom, archivee: false }), { texte: `${nom.trim()} ajoutée` })) setNom(''); }} />
    </Page>
  );
}
