import { router, Tabs, usePathname } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Maison, Plus, Portefeuille } from '../../composants/icones';
import { useTheme } from '../../composants/theme';
import { T } from '../../composants/ui';

function Barre() {
  const th = useTheme();
  const { bottom } = useSafeAreaInsets();
  const chemin = usePathname();
  const onglet = (route: '/' | '/argent', nom: string, I: typeof Maison) => {
    const actif = chemin === route;
    return (
      <Pressable accessibilityRole="tab" accessibilityState={{ selected: actif }} aria-selected={actif} onPress={() => router.navigate(route)} style={{ flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
        <I size={22} color={actif ? th.encre : th.discret} />
        <T t={13} g={actif ? 700 : 400} c={actif ? th.encre : th.discret}>{nom}</T>
      </Pressable>
    );
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: th.carte, borderTopWidth: 1, borderTopColor: th.trait, paddingTop: 6, paddingBottom: Math.max(bottom, 8) }}>
      {onglet('/', 'Accueil', Maison)}
      <Pressable accessibilityRole="button" accessibilityLabel="Ajouter" onPress={() => router.push('/saisie')} style={({ pressed }) => ({ width: 58, height: 58, borderRadius: 18, backgroundColor: th.brique, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
        <Plus size={30} color="#ffffff" />
      </Pressable>
      {onglet('/argent', 'Argent', Portefeuille)}
    </View>
  );
}

export default function Onglets() {
  return (
    <Tabs tabBar={() => <Barre />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: useTheme().fond } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="argent" />
    </Tabs>
  );
}
