import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMagasin } from '../etat/Magasin';
import { useTheme } from './theme';
import { T } from './ui';

export function Message() {
  const th = useTheme();
  const { bottom } = useSafeAreaInsets();
  const { message, dire, ecrire } = useMagasin();
  if (!message) return null;
  const { annuler } = message;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: bottom + 84 }}>
      <View accessibilityLiveRegion="polite" pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: th.encre, borderRadius: 14, paddingLeft: 16, paddingRight: 8, minHeight: 52 }}>
        <T c={th.fond} style={{ flex: 1, paddingVertical: 8 }}>{message.texte}</T>
        {annuler && (
          <Pressable accessibilityRole="button" onPress={() => { dire(null); ecrire(annuler, { texte: 'Action annulée' }); }} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}>
            <T g={700} c={th.fond} style={{ textDecorationLine: 'underline' }}>Annuler</T>
          </Pressable>
        )}
      </View>
    </View>
  );
}
