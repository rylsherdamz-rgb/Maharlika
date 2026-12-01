import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { IMG, ImgKey } from '../assets';
import { HEROES } from '../game/data';
import { C, Coins, IconLink, PrimaryButton } from '../kit';
import { useSave } from '../save';
import { CoverImage, PixelText, Sprite, useTicker } from '../ui';
import { playSound } from '../audio';

/** Fireflies over the sea: where each hangs (fractions of the screen) and its place in the beat. */
const FIREFLIES = [
  [0.58, 0.52, 0],
  [0.66, 0.6, 1.7],
  [0.74, 0.5, 3.1],
  [0.82, 0.64, 0.9],
  [0.9, 0.55, 2.4],
  [0.52, 0.66, 4.0],
  [0.7, 0.7, 5.2],
  [0.95, 0.68, 3.6],
];

/** How long the opening takes: the logo lands, then the crew walks on one after another. */
const LOGO_MS = 700;
const WALK_MS = 900;
const STAGGER_MS = 140;

/**
 * The title: the painting, the name, and one thing to do: MAGLARO (play). Three quiet links
 * for co-op, the shop and the lore book; settings and help in the corner.
 */
export default function TitleScreen({
  onPlay,
  onJoin,
  onShop,
  onLore,
  onSettings,
  onHelp,
}: {
  onPlay: () => void;
  onJoin: () => void;
  onShop: () => void;
  onLore: () => void;
  onSettings: () => void;
  onHelp: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const save = useSave();
  const t = useTicker(140);
  const logoW = Math.min(width * 0.46, 440);
  const crew = HEROES.filter((h) => save.heroes.includes(h.id));
  // the opening: one clock from 0 to 1 over the whole entrance, and a slow loop for the fireflies
  const [intro] = useState(() => new Animated.Value(0));
  const [loop] = useState(() => new Animated.Value(0));
  const total = LOGO_MS + WALK_MS + STAGGER_MS * Math.max(0, crew.length - 1);
  useEffect(() => {
    Animated.timing(intro, { toValue: 1, duration: total, easing: Easing.linear, useNativeDriver: true }).start();
    const l = Animated.loop(Animated.timing(loop, { toValue: 1, duration: 5000, easing: Easing.linear, useNativeDriver: true }));
    l.start();
    return () => l.stop();
  }, [intro, loop, total]);
  /** The share of the opening clock between two moments (ms), eased. */
  const between = (a: number, b: number, out: number[], easing?: (k: number) => number) => {
    const ks = [0, 0.25, 0.5, 0.75, 1];
    return intro.interpolate({
      inputRange: [0, ...ks.map((k) => Math.min(1, (a + k * (b - a)) / total)).map((v, i) => v + i * 1e-6), 1 + 1e-5],
      outputRange: [out[0], ...ks.map((k) => out[0] + (out[1] - out[0]) * (easing ? easing(k) : k)), out[1]],
    });
  };
  const back = Easing.back(1.8);
  const wave = (phase: number, amp: number) => {
    const ks = [0, 0.25, 0.5, 0.75, 1];
    return loop.interpolate({ inputRange: ks, outputRange: ks.map((k) => Math.sin(phase + k * Math.PI * 2) * amp) });
  };
  const elapsed = t * 140; // the ticker counts from when the title appeared
  const crewSize = Math.min(52, height * 0.11);
  return (
    <View style={styles.root}>
      {/* keep the moon whole on wide phones; trimming the bottom drops the boats cleanly instead of leaving slivers of sail */}
      <CoverImage name="screen_title_bg" focusY={0} />
      {/* the sea darkens toward the shore in pixel-art steps, so the crew and the buttons stand on solid ground */}
      <View pointerEvents="none" style={[styles.shore, { height: height * 0.34 }]}>
        {[0.12, 0.24, 0.38, 0.52, 0.66, 0.8].map((a) => (
          <View key={a} style={{ flex: 1, backgroundColor: `rgba(14,12,28,${a})` }} />
        ))}
      </View>
      <View style={styles.top}>
        <Coins />
        <Pressable onPress={() => { playSound('tap'); onHelp(); }} hitSlop={10} style={styles.corner}>
          <Sprite name="ui_icon_help" size={20} />
        </Pressable>
        <Pressable onPress={() => { playSound('tap'); onSettings(); }} hitSlop={10} style={styles.corner}>
          <Sprite name="ui_icon_settings" size={20} />
        </Pressable>
      </View>

      {/* fireflies over the water, each on its own beat */}
      {FIREFLIES.map(([fx, fy, phase], i) => (
        <Animated.View
          key={i}
          pointerEvents="none"
          style={[
            styles.firefly,
            {
              left: width * fx,
              top: height * fy,
              opacity: wave(phase, 0.45).interpolate({ inputRange: [-0.45, 0.45], outputRange: [0.05, 1] }),
              transform: [{ translateY: wave(phase + 1, 5) }, { translateX: wave(phase + 2, 3) }],
            },
          ]}
        />
      ))}

      {/* the name drops in and lands with a bounce; the Baybayin and the night's name follow */}
      <View style={[styles.logo, { top: height * 0.12 }]}>
        <Animated.Image
          source={IMG.screen_logo}
          style={{ width: logoW, height: logoW / 7.7, opacity: between(0, LOGO_MS * 0.4, [0, 1]), transform: [{ translateY: between(0, LOGO_MS, [-height * 0.25, 0], back) }] }}
          resizeMode="stretch"
          fadeDuration={0}
        />
        <Animated.Image
          source={IMG.screen_logo_baybayin}
          style={{ width: logoW * 0.34, height: (logoW * 0.34) / 3.76, marginTop: 10, opacity: between(LOGO_MS * 0.6, LOGO_MS * 1.2, [0, 1]), transform: [{ scale: between(LOGO_MS * 0.6, LOGO_MS * 1.2, [1.4, 1], back) }] }}
          resizeMode="stretch"
          fadeDuration={0}
        />
        <Animated.View style={{ opacity: between(LOGO_MS, LOGO_MS * 1.6, [0, 1]), transform: [{ translateY: between(LOGO_MS, LOGO_MS * 1.6, [6, 0]) }] }}>
          <PixelText size={11} color="#ffba48" style={{ marginTop: 10 }}>
            ANG GABI NG BAKUNAWA
          </PixelText>
        </Animated.View>
      </View>

      {/* the crew walks on along the shore, one after another, then stands breathing */}
      <View style={[styles.crew, { bottom: height * 0.2 }]}>
        {crew.map((h, i) => {
          const from = LOGO_MS + i * STAGGER_MS;
          const walking = elapsed < from + WALK_MS;
          const frame = walking ? `walk_${(t + i) % 4}` : `idle_${(t + i) % 2}`;
          return (
            <Animated.View key={h.id} style={{ marginHorizontal: 2, opacity: between(from, from + 120, [0, 1]), transform: [{ translateX: between(from, from + WALK_MS, [-width * 0.35, 0], Easing.out(Easing.quad)) }] }}>
              <Sprite name={`heroes_${h.id}_${frame}` as ImgKey} size={crewSize} />
            </Animated.View>
          );
        })}
      </View>

      <View style={styles.bottom}>
        <View style={styles.links}>
          <IconLink icon="ui_icon_crew" label="SAMAHAN" onPress={onJoin} />
          <IconLink icon="ui_icon_stall" label="TINDAHAN" onPress={onShop} />
          <IconLink icon="ui_icon_book" label="ALAMAT" onPress={onLore} />
        </View>
        <PrimaryButton label="MAGLARO" onPress={onPlay} size={16} style={{ minWidth: 220, minHeight: 56 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  shore: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  top: { position: 'absolute', top: 12, right: 20, flexDirection: 'row', alignItems: 'center', gap: 16, zIndex: 2 },
  corner: { padding: 4 },
  logo: { position: 'absolute', left: 32, alignItems: 'flex-start' },
  crew: { position: 'absolute', left: 32, flexDirection: 'row' },
  bottom: { position: 'absolute', left: 24, right: 24, bottom: 16, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  links: { flexDirection: 'row', gap: 8, backgroundColor: 'rgba(14,12,28,0.85)', paddingHorizontal: 8, paddingVertical: 4 },
  firefly: { position: 'absolute', width: 3, height: 3, backgroundColor: '#d8ff8a' },
});
