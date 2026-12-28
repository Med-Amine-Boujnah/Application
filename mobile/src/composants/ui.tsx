import { router } from 'expo-router';
import { type ComponentProps, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, type StyleProp, StyleSheet, Switch, Text, TextInput, type TextProps, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Categorie } from '../domaine/types';
import { Droite, Fermer, ICONES_CATEGORIES } from './icones';
import { useTheme } from './theme';

const POLICES = { 400: 'SchibstedGrotesk_400Regular', 500: 'SchibstedGrotesk_500Medium', 700: 'SchibstedGrotesk_700Bold' } as const;

export function T({ t = 16, g = 400, c, style, ...p }: TextProps & { t?: number; g?: keyof typeof POLICES; c?: string }) {
  const th = useTheme();
  return <Text {...p} style={[{ fontFamily: POLICES[g], fontSize: t, lineHeight: Math.round(t * (t > 24 ? 1.15 : 1.35)), color: c ?? th.encre }, style]} />;
}
export const Discret = (p: ComponentProps<typeof T>) => <T t={14} c={useTheme().discret} {...p} />;

export function Bouton({ titre, onPress, ton = 'encre', style, desactive }: { titre: string; onPress: () => void; ton?: 'encre' | 'brique' | 'doux' | 'nu'; style?: StyleProp<ViewStyle>; desactive?: boolean }) {
  const th = useTheme();
  const [fond, texte] = { encre: [th.encre, th.fond], brique: [th.brique, '#ffffff'], doux: [th.doux, th.encre], nu: ['transparent', th.encre] }[ton];
  return (
    <Pressable accessibilityRole="button" disabled={desactive} onPress={onPress} style={({ pressed }) => [s.bouton, { backgroundColor: fond, opacity: desactive ? 0.5 : pressed ? 0.75 : 1 }, style]}>
      <T g={700} c={texte} style={{ textAlign: 'center' }}>{titre}</T>
    </Pressable>
  );
}
export function Lien({ titre, onPress }: { titre: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={6} style={s.lien}>
      <T g={700} c={useTheme().texteBrique}>{titre}</T>
    </Pressable>
  );
}
export function BoutonIcone({ nom, onPress, children, desactive }: { nom: string; onPress: () => void; children: ReactNode; desactive?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={nom} disabled={desactive} onPress={onPress} style={({ pressed }) => [s.icone, { opacity: desactive ? 0.3 : pressed ? 0.6 : 1 }]}>
      {children}
    </Pressable>
  );
}

export const Carte = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.carte, { backgroundColor: useTheme().carte }, style]}>{children}</View>;
export function Liste({ children }: { children: ReactNode }) {
  return <View style={[s.liste, { backgroundColor: useTheme().carte }]}>{children}</View>;
}
/** Ligne de liste. premiere retire le trait du haut. */
export function Ligne({ onPress, gauche, titre, detail, droite, premiere, etiquette }: { onPress?: () => void; gauche?: ReactNode; titre: ReactNode; detail?: ReactNode; droite?: ReactNode; premiere?: boolean; etiquette?: string }) {
  const th = useTheme();
  const corps = (
    <>
      {gauche}
      <View style={{ flex: 1 }}>
        {typeof titre === 'string' ? <T>{titre}</T> : titre}
        {typeof detail === 'string' ? <Discret>{detail}</Discret> : detail}
      </View>
      {typeof droite === 'string' ? <T g={700}>{droite}</T> : droite}
    </>
  );
  const style = [s.ligne, { borderTopColor: th.trait, borderTopWidth: premiere ? 0 : StyleSheet.hairlineWidth }];
  return onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={etiquette} onPress={onPress} style={({ pressed }) => [...style, pressed && { backgroundColor: th.doux }]}>
      {corps}
    </Pressable>
  ) : (
    <View style={style}>{corps}</View>
  );
}
export const Chevron = () => <Droite size={20} color={useTheme().discret} />;

export function Section({ titre, action, children }: { titre: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={s.section}>
      <View style={s.enTete}>
        <T t={18} g={700} accessibilityRole="header" style={{ flex: 1 }}>{titre}</T>
        {action}
      </View>
      {children}
    </View>
  );
}

export function Choix<V extends string>({ options, valeur, onChange, nom }: { options: readonly (readonly [V, string])[]; valeur: V; onChange: (v: V) => void; nom: string }) {
  const th = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={nom} style={[s.choix, { backgroundColor: th.creux }]}>
      {options.map(([v, l]) => (
        <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: v === valeur }} aria-checked={v === valeur} onPress={() => onChange(v)} style={[s.option, v === valeur && { backgroundColor: th.encre }]}>
          <T t={15} g={v === valeur ? 700 : 500} c={v === valeur ? th.fond : th.encre} style={{ textAlign: 'center' }}>{l}</T>
        </Pressable>
      ))}
    </View>
  );
}

export function Champ({ nom, style, ...p }: ComponentProps<typeof TextInput> & { nom: string }) {
  const th = useTheme();
  return (
    <View style={{ marginTop: 12 }}>
      <Discret>{nom}</Discret>
      <TextInput accessibilityLabel={nom} placeholderTextColor={th.discret} {...p} style={[s.champ, { borderColor: th.trait, backgroundColor: th.carte, color: th.encre }, style]} />
    </View>
  );
}
export function Interrupteur({ titre, detail, valeur, onChange, premiere }: { titre: string; detail?: string; valeur: boolean; onChange: (v: boolean) => void; premiere?: boolean }) {
  const th = useTheme();
  return <Ligne premiere={premiere} titre={titre} detail={detail} droite={<Switch accessibilityLabel={titre} value={valeur} onValueChange={onChange} trackColor={{ true: th.brique, false: th.discret }} thumbColor="#ffffff" />} />;
}
export function Erreur({ texte }: { texte: string }) {
  const th = useTheme();
  return texte ? <T g={700} c={th.texteBrique} accessibilityRole="alert" style={{ marginTop: 10 }}>{texte}</T> : null;
}

export function IconeCategorie({ c, taille = 38 }: { c: Pick<Categorie, 'icone' | 'couleur'>; taille?: number }) {
  const I = ICONES_CATEGORIES[c.icone] ?? ICONES_CATEGORIES.etiquette;
  return (
    <View style={{ width: taille, height: taille, borderRadius: taille * 0.28, backgroundColor: c.couleur, alignItems: 'center', justifyContent: 'center' }}>
      <I size={taille * 0.53} color="#ffffff" />
    </View>
  );
}
export function Bande({ parts }: { parts: { categorie: Categorie; montant: number }[] }) {
  const l = parts.filter((p) => p.montant > 0);
  return l.length ? (
    <View accessible={false} style={s.bande}>
      {l.map((p) => <View key={p.categorie.id} style={{ flex: p.montant, backgroundColor: p.categorie.couleur }} />)}
    </View>
  ) : null;
}

export const revenir = () => (router.canGoBack() ? router.back() : router.replace('/'));
/** Page ouverte par-dessus les onglets. */
export function Page({ titre, children, large }: { titre: string; children: ReactNode; large?: boolean }) {
  const th = useTheme();
  const m = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: th.fond }}>
      <View style={[s.titre, { paddingTop: Math.max(m.top, 12) }]}>
        <T t={26} g={700} accessibilityRole="header" style={{ flex: 1 }}>{titre}</T>
        <BoutonIcone nom="Fermer" onPress={revenir}><Fermer color={th.encre} /></BoutonIcone>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingHorizontal: large ? 0 : 16, paddingBottom: m.bottom + 90 }}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export const s = StyleSheet.create({
  bouton: { minHeight: 48, borderRadius: 13, paddingHorizontal: 16, paddingVertical: 10, justifyContent: 'center' },
  lien: { minHeight: 44, justifyContent: 'center' },
  icone: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  carte: { borderRadius: 16, padding: 14, marginBottom: 10 },
  liste: { borderRadius: 16, overflow: 'hidden' },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 14, paddingVertical: 10 },
  section: { paddingHorizontal: 16, paddingTop: 20 },
  enTete: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32, marginBottom: 8 },
  choix: { flexDirection: 'row', borderRadius: 13, padding: 3, gap: 3 },
  option: { flex: 1, minHeight: 44, borderRadius: 10, justifyContent: 'center' },
  champ: { minHeight: 48, minWidth: 0, borderWidth: 1.5, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 9, fontSize: 16, fontFamily: POLICES[400], marginTop: 3 },
  bande: { flexDirection: 'row', height: 16, gap: 2, borderRadius: 5, overflow: 'hidden', marginVertical: 10 },
  titre: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  boutons: { flexDirection: 'row', gap: 8, marginTop: 12 },
  bandeau: { backgroundColor: '#c8371e', paddingHorizontal: 16, paddingVertical: 18 },
});
