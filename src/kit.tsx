import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, ScrollViewProps, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { ImgKey } from './assets';
import { useSave } from './save';
import { CoverImage, PixelText, Sprite } from './ui';
import { playSound } from './audio';

/**
 * The menu kit from docs/DESIGN.md: one frame (top bar, content, bottom bar), one gold primary
 * button per screen, quiet secondary buttons, inline icon links, tabs and cards.
 */
export const C = {
  bg: '#0e0c1c',
  surface: '#1a1630',
  raised: '#241e3e',
  line: '#3a3050',
  text: '#fff6e4',
  dim: '#b2a8c4',
  gold: '#ffcf5a',
  goldDark: '#8a6420',
  teal: '#4fb8b0',
  red: '#d63a30',
  ink: '#1a1208', // text on gold
};

export function Coins() {
  const save = useSave();
  return (
    <View style={k.coins}>
      <Sprite name="items_coin" size={16} />
      <PixelText size={10} color={C.gold}>
        {save.coins.toLocaleString()}
      </PixelText>
      {save.ginto > 0 && (
        <>
          <Sprite name="ui_ginto" size={16} style={{ marginLeft: 8 }} />
          <PixelText size={10} color="#ffe882">
            {save.ginto.toLocaleString()}
          </PixelText>
        </>
      )}
    </View>
  );
}

export function PrimaryButton({ label, onPress, disabled, style, size = 12 }: { label: string; onPress: () => void; disabled?: boolean; style?: StyleProp<ViewStyle>; size?: number }) {
  // the one gold button breathes, so the eye finds it first
  const [pulse] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (disabled) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [disabled, pulse]);
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.035] });
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable disabled={disabled} onPress={() => { playSound('click'); onPress(); }} style={({ pressed }) => [k.primary, disabled && k.disabled, pressed && k.pressed, style]}>
        <PixelText size={size} color={disabled ? C.dim : C.ink} shadow={false}>
          {label}
        </PixelText>
      </Pressable>
    </Animated.View>
  );
}

/** Fades and lifts a screen in when it opens. */
export function Enter({ children }: { children: React.ReactNode }) {
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [t]);
  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });
  return <Animated.View style={{ flex: 1, opacity: t, transform: [{ translateY }] }}>{children}</Animated.View>;
}

export function SecondaryButton({ label, onPress, tone, style, size = 10, disabled }: { label: string; onPress: () => void; tone?: 'teal'; style?: StyleProp<ViewStyle>; size?: number; disabled?: boolean }) {
  return (
    <Pressable disabled={disabled} onPress={() => { playSound('click'); onPress(); }} style={({ pressed }) => [k.secondary, tone === 'teal' && { borderColor: C.teal }, disabled && k.disabled, pressed && k.pressed, style]}>
      <PixelText size={size} color={tone === 'teal' ? C.teal : C.text} shadow={false}>
        {label}
      </PixelText>
    </Pressable>
  );
}

/** An icon with its caption under it, no box: the quiet links on the title screen. */
export function IconLink({ icon, label, onPress }: { icon: ImgKey; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [k.iconLink, pressed && { opacity: 0.6 }]} hitSlop={8}>
      <Sprite name={icon} size={24} />
      <PixelText size={8} color={C.text} style={{ marginTop: 4 }}>
        {label}
      </PixelText>
    </Pressable>
  );
}

export function Tabs<T extends string>({ items, value, onChange }: { items: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={k.tabs}>
      {items.map(([id, label]) => (
        <Pressable key={id} onPress={() => onChange(id)} style={[k.tab, id === value && k.tabOn]}>
          <PixelText size={8} color={id === value ? C.ink : C.dim} shadow={false}>
            {label}
          </PixelText>
        </Pressable>
      ))}
    </View>
  );
}

/** A selectable card: gold border when chosen, dimmed with a padlock when locked. */
export function Card({ children, selected, locked, onPress, style }: { children: React.ReactNode; selected?: boolean; locked?: boolean; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable onPress={onPress && (() => { playSound('tap'); onPress(); })} disabled={!onPress} style={({ pressed }) => [k.card, selected && k.cardOn, pressed && k.pressed, style]}>
      <View style={[{ alignItems: 'center' }, locked && { opacity: 0.4 }]}>{children}</View>
      {locked && <Sprite name="ui_lock" size={14} style={k.lock} />}
    </Pressable>
  );
}

/** Scrolls without bars. */
export function Scroll(props: ScrollViewProps) {
  return <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false} {...props} />;
}

/**
 * The frame every menu shares: background art, a top bar (back, title, coins), the content,
 * and a bottom bar (secondary actions on the left, the primary action on the right).
 */
export function Screen({
  bg,
  title,
  onBack,
  right,
  left,
  primary,
  children,
  shade = 0.55,
  bgFocusY,
}: {
  bg: ImgKey;
  bgFocusY?: number; // see CoverImage
  title: string;
  onBack?: () => void;
  right?: React.ReactNode; // extra controls in the top bar, before the coins
  left?: React.ReactNode; // secondary actions in the bottom bar
  primary?: React.ReactNode; // the primary action in the bottom bar
  children: React.ReactNode;
  shade?: number;
}) {
  return (
    <View style={k.root}>
      <CoverImage name={bg} focusY={bgFocusY} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(14,12,28,${shade})` }]} />
      <View style={k.top}>
        {onBack ? (
          <Pressable onPress={onBack} hitSlop={12} style={({ pressed }) => [k.back, pressed && { opacity: 0.6 }]}>
            <Sprite name="ui_icon_back" size={16} />
          </Pressable>
        ) : null}
        <PixelText size={14} color={C.text} style={{ flex: 1 }}>
          {title}
        </PixelText>
        {right}
        <Coins />
      </View>
      <View style={k.body}>{children}</View>
      {(left || primary) && (
        <View style={k.bottom}>
          <View style={k.row}>{left}</View>
          {primary}
        </View>
      )}
    </View>
  );
}

const k = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, paddingHorizontal: 20, paddingVertical: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 32 },
  back: { width: 36, height: 32, justifyContent: 'center' },
  body: { flex: 1, marginVertical: 8 },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  coins: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  primary: {
    minHeight: 46,
    minWidth: 160,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.gold,
    borderTopWidth: 2,
    borderTopColor: '#fff0b8',
    borderBottomWidth: 4,
    borderBottomColor: C.goldDark,
  },
  secondary: {
    minHeight: 44,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.raised,
    borderWidth: 2,
    borderColor: C.line,
  },
  disabled: { backgroundColor: C.raised, borderTopColor: C.line, borderBottomColor: C.line, opacity: 0.7 },
  pressed: { transform: [{ translateY: 2 }, { scale: 0.97 }] },
  iconLink: { alignItems: 'center', minWidth: 64, paddingVertical: 4 },
  tabs: { flexDirection: 'row', gap: 4 },
  tab: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: C.surface, borderWidth: 2, borderColor: C.line },
  tabOn: { backgroundColor: C.gold, borderColor: C.gold },
  card: { backgroundColor: C.surface, borderWidth: 2, borderColor: C.line, padding: 8 },
  cardOn: { borderColor: C.gold, backgroundColor: C.raised },
  lock: { position: 'absolute', top: 6, right: 6 },
});
