import { View } from 'react-native';
import { useTheme } from './theme';
import { Discret } from './ui';

/** Version de l'aperçu web : le sélecteur natif n'existe pas dans un navigateur. */
export function ChampDate({ nom, valeur, onChange, heure, sansNom }: { nom: string; valeur: string; onChange: (v: string) => void; heure?: boolean; sansNom?: boolean }) {
  const th = useTheme();
  return (
    <View style={{ marginTop: sansNom ? 0 : 12, flex: sansNom ? 1 : undefined, minWidth: 0 }}>
      {!sansNom && <Discret>{nom}</Discret>}
      <input aria-label={nom} type={heure ? 'time' : 'date'} value={valeur} onChange={(e) => e.target.value && onChange(e.target.value)} style={{ boxSizing: 'border-box', width: '100%', height: 48, border: `1.5px solid ${th.trait}`, borderRadius: 11, padding: '0 10px', fontSize: 16, marginTop: 3, background: th.carte, color: th.encre }} />
    </View>
  );
}
