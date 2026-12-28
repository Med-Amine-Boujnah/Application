import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { dateCourte, dateLocale, dateRelative, ecartJours, majuscule, versDate } from '../domaine/dates';
import { useMagasin } from '../etat/Magasin';
import { useTheme } from './theme';
import { Discret, s, T } from './ui';

type Props = { nom: string; valeur: string; onChange: (v: string) => void; heure?: boolean; sansNom?: boolean };

/** valeur : AAAA-MM-JJ, ou HH:MM avec heure. */
export function ChampDate({ nom, valeur, onChange, heure, sansNom }: Props) {
  const th = useTheme();
  const { aujourdhui } = useMagasin();
  const [ouvert, setOuvert] = useState(false);
  const texte = heure ? valeur : sansNom && Math.abs(ecartJours(valeur, aujourdhui)) > 1 ? dateCourte(valeur) : majuscule(dateRelative(valeur, aujourdhui));
  const date = heure ? new Date(2027, 0, 1, +valeur.slice(0, 2), +valeur.slice(3)) : versDate(valeur);
  return (
    <View style={{ marginTop: sansNom ? 0 : 12, flex: sansNom ? 1 : undefined }}>
      {!sansNom && <Discret>{nom}</Discret>}
      <Pressable accessibilityRole="button" accessibilityLabel={`${nom} : ${texte}`} onPress={() => setOuvert(!ouvert)} style={[s.champ, { borderColor: th.trait, backgroundColor: th.carte, justifyContent: 'center' }]}>
        <T numberOfLines={1}>{texte}</T>
      </Pressable>
      {ouvert && (
        <DateTimePicker
          value={date}
          mode={heure ? 'time' : 'date'}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          locale="fr-FR"
          is24Hour
          onDismiss={() => setOuvert(false)}
          onValueChange={(_, d) => {
            if (Platform.OS !== 'ios') setOuvert(false);
            onChange(heure ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : dateLocale(d));
          }}
        />
      )}
    </View>
  );
}
