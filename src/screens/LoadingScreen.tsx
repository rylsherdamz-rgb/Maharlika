import { useEffect, useState } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { IMG } from '../assets';

/**
 * Shown while fonts and the save load. It uses only images (the pixel font may not be ready),
 * and its bar creeps forward so a slow phone never looks frozen.
 */
export default function LoadingScreen() {
  const { width, height } = useWindowDimensions();
  const [p, setP] = useState(0.1);
  useEffect(() => {
    const id = setInterval(() => setP((v) => Math.min(0.92, v + (1 - v) * 0.08)), 120);
    return () => clearInterval(id);
  }, []);
  const logoW = Math.min(width * 0.5, 460);
  const barW = Math.min(width * 0.4, 360);
  return (
    <View style={styles.root}>
      <Image source={IMG.screen_title_bg} style={{ position: 'absolute', width, height }} resizeMode="cover" fadeDuration={0} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(14,12,28,0.55)' }]} />
      <Image source={IMG.screen_logo} style={{ width: logoW, height: logoW / 7.7 }} resizeMode="stretch" fadeDuration={0} />
      <Image source={IMG.screen_logo_baybayin} style={{ width: logoW * 0.34, height: (logoW * 0.34) / 3.76, marginTop: 12 }} resizeMode="stretch" fadeDuration={0} />
      <View style={[styles.track, { width: barW }]}>
        <View style={[styles.fill, { width: barW * p - 4 }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0e0c1c' },
  track: { height: 10, marginTop: 28, borderWidth: 2, borderColor: '#3a3050', backgroundColor: '#1a1630' },
  fill: { height: '100%', backgroundColor: '#ffcf5a' },
});
