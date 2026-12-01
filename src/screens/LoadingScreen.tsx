import { useEffect, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { IMG } from '../assets';
import { PixelText } from '../ui';

/** Things worth knowing, shown one after another while the islands load. */
const TIPS = [
  'Every great spirit can be outwitted. Its fight says how.',
  'A roll (iwas) slipped just as a blow lands is a perfect dodge.',
  'Silver bites the aswang and her kin.',
  'Weapons found as loot may be forged in bronze, silver, gold, star-iron, or blessed by a diwata.',
  'Swallowed by the Berberoka? Strike from inside and cut your way out.',
  'Clear a wave without a hit for the malinis bonus.',
  'Open every kaban: a great one holds a weapon and two whetstones.',
  'The moon wanes while creatures stand on an island. Do not linger.',
];

/** Where the fireflies hang, as fractions of the screen, and where each is in its bob. */
const FIREFLIES = [
  [0.12, 0.62, 0],
  [0.22, 0.78, 1.3],
  [0.34, 0.68, 2.6],
  [0.66, 0.74, 0.7],
  [0.78, 0.6, 3.4],
  [0.88, 0.8, 1.9],
  [0.08, 0.86, 4.2],
  [0.94, 0.66, 5.1],
];

/**
 * Shown while the fonts and the save load. Until the pixel font is ready it draws only pictures:
 * the title painting drifting, the logo floating, fireflies, the reddening moon, and a balangay that
 * sails along the bar as loading goes on, so a slow phone never looks frozen. Once the font is in,
 * it adds a caption and a tip.
 */
export default function LoadingScreen({ fontsReady = false }: { fontsReady?: boolean }) {
  const { width, height } = useWindowDimensions();
  const [p, setP] = useState(0.08);
  const [tip, setTip] = useState(() => Math.floor(Math.random() * TIPS.length));
  const [frame, setFrame] = useState(0);
  const [clock] = useState(() => new Animated.Value(0));

  useEffect(() => {
    // the bar creeps toward the end without reaching it; the app swaps this screen out when ready
    const creep = setInterval(() => setP((v) => Math.min(0.94, v + (1 - v) * 0.07)), 120);
    const sail = setInterval(() => setFrame((f) => 1 - f), 260);
    const tips = setInterval(() => setTip((t) => (t + 1) % TIPS.length), 2600);
    const loop = Animated.loop(Animated.timing(clock, { toValue: 1, duration: 4000, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => {
      clearInterval(creep);
      clearInterval(sail);
      clearInterval(tips);
      loop.stop();
    };
  }, [clock]);

  /** A sine wave over one turn of the clock, starting at `phase`, scaled to ±`amp`. */
  const wave = (phase: number, amp: number) => {
    const steps = [0, 0.25, 0.5, 0.75, 1];
    return clock.interpolate({ inputRange: steps, outputRange: steps.map((k) => Math.sin(phase + k * Math.PI * 2) * amp) });
  };

  const logoW = Math.min(width * 0.5, 460);
  const barW = Math.min(width * 0.46, 380);
  const boatW = 44;

  return (
    <View style={styles.root}>
      <Animated.Image
        source={IMG.screen_title_bg}
        style={{ position: 'absolute', width: width + 24, height: height + 8, left: -12, top: -4, transform: [{ translateX: wave(0, 10) }] }}
        resizeMode="cover"
        fadeDuration={0}
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(14,12,28,0.55)' }]} />

      {/* the moon, reddening, high in the corner */}
      <Animated.View style={[styles.moonGlow, { right: width * 0.1 - 20, top: height * 0.1 - 20, opacity: clock.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.3, 0.6, 0.3] }) }]} />
      <Image source={IMG.ui_moon} style={{ position: 'absolute', right: width * 0.1, top: height * 0.1, width: 36, height: 36, tintColor: '#e0614a' }} fadeDuration={0} />

      {/* fireflies over the dark, each on its own beat */}
      {FIREFLIES.map(([fx, fy, phase], i) => (
        <Animated.View
          key={i}
          style={[
            styles.firefly,
            {
              left: width * fx,
              top: height * fy,
              opacity: wave(phase, 0.45).interpolate({ inputRange: [-0.45, 0.45], outputRange: [0.1, 1] }),
              transform: [{ translateY: wave(phase + 1, 4) }],
            },
          ]}
        />
      ))}

      <Animated.View style={{ alignItems: 'center', transform: [{ translateY: wave(0.5, 3) }] }}>
        <Image source={IMG.screen_logo} style={{ width: logoW, height: logoW / 7.7 }} resizeMode="stretch" fadeDuration={0} />
        <Image source={IMG.screen_logo_baybayin} style={{ width: logoW * 0.34, height: (logoW * 0.34) / 3.76, marginTop: 12 }} resizeMode="stretch" fadeDuration={0} />
      </Animated.View>

      {/* the sea is the bar: the balangay sails along it as the islands load */}
      <View style={{ width: barW, marginTop: 34, height: 34, justifyContent: 'flex-end' }}>
        <Image
          source={frame ? IMG.deco_balangay_1 : IMG.deco_balangay_0}
          style={{ position: 'absolute', bottom: 6, left: Math.max(0, barW * p - boatW / 2), width: boatW, height: boatW * 0.62 }}
          resizeMode="stretch"
          fadeDuration={0}
        />
        <View style={styles.track}>
          <View style={[styles.fill, { width: Math.max(0, barW * p - 4) }]} />
        </View>
      </View>

      {fontsReady && (
        <View style={{ alignItems: 'center', marginTop: 10, width: Math.min(width * 0.7, 560) }}>
          <PixelText size={8} color="#ffcf5a">
            Inihahanda ang bangka…
          </PixelText>
          <PixelText size={7} color="#b2a8c4" shadow={false} style={{ marginTop: 6, textAlign: 'center' }}>
            {TIPS[tip]}
          </PixelText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0e0c1c', overflow: 'hidden' },
  track: { height: 10, borderWidth: 2, borderColor: '#3a3050', backgroundColor: '#1a1630' },
  fill: { height: '100%', backgroundColor: '#4fb8b0' },
  firefly: { position: 'absolute', width: 3, height: 3, backgroundColor: '#c8ff8c' },
  moonGlow: { position: 'absolute', width: 76, height: 76, borderRadius: 38, backgroundColor: '#8a2a2a' },
});
