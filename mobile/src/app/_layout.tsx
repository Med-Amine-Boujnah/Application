import { SchibstedGrotesk_400Regular } from '@expo-google-fonts/schibsted-grotesk/400Regular';
import { SchibstedGrotesk_500Medium } from '@expo-google-fonts/schibsted-grotesk/500Medium';
import { SchibstedGrotesk_700Bold } from '@expo-google-fonts/schibsted-grotesk/700Bold';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Message } from '../composants/Message';
import { useTheme } from '../composants/theme';
import { Bouton, T } from '../composants/ui';
import { suivreAlertes } from '../etat/alertes';
import { FournisseurMagasin, useMagasin } from '../etat/Magasin';

SplashScreen.preventAutoHideAsync();

function Navigation() {
  const th = useTheme();
  const pret = useMagasin().donnees.reglages.premierLancementFait;
  useEffect(() => { SplashScreen.hideAsync(); }, []);
  useEffect(() => {
    if (pret) return suivreAlertes((c) => (c === 'saisie' ? router.push('/saisie') : router.push({ pathname: '/bilan', params: { semaine: c.bilan } })));
  }, [pret]);
  return (
    <View style={{ flex: 1, backgroundColor: th.fond }}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: th.fond } }}>
        <Stack.Protected guard={pret}>
          <Stack.Screen name="(onglets)" />
          <Stack.Screen name="bilan" />
          <Stack.Screen name="reglages" />
          <Stack.Screen name="categories" />
          <Stack.Screen name="saisie" options={{ presentation: 'modal' }} />
          <Stack.Screen name="calcul" options={{ presentation: 'modal' }} />
          <Stack.Screen name="plafond" options={{ presentation: 'modal' }} />
          <Stack.Screen name="recurrence" options={{ presentation: 'modal' }} />
        </Stack.Protected>
        <Stack.Protected guard={!pret}>
          <Stack.Screen name="premier" />
        </Stack.Protected>
      </Stack>
      <Message />
    </View>
  );
}

function Panne({ texte, reessayer }: { texte: string; reessayer: () => void }) {
  useEffect(() => { SplashScreen.hideAsync(); }, []);
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12, backgroundColor: useTheme().fond }}>
      <T t={26} g={700}>Tes données ne s’ouvrent pas</T>
      <T>Rien n’a été effacé. Ferme l’application, rouvre-la, puis réessaie.</T>
      <T t={14}>{texte}</T>
      <Bouton titre="Réessayer" onPress={reessayer} />
    </View>
  );
}

export default function Racine() {
  const [polices, erreurPolices] = useFonts({ SchibstedGrotesk_400Regular, SchibstedGrotesk_500Medium, SchibstedGrotesk_700Bold });
  if (!polices && !erreurPolices) return null;
  return (
    <SafeAreaProvider>
      <FournisseurMagasin attente={null} erreur={(m, r) => <Panne texte={m} reessayer={r} />}>
        <Navigation />
      </FournisseurMagasin>
    </SafeAreaProvider>
  );
}
