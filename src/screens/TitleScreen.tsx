import { Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { IMG, ImgKey } from '../assets';
import { HEROES } from '../game/data';
import { C, Coins, IconLink, PrimaryButton } from '../kit';
import { useSave } from '../save';
import { CoverImage, PixelText, Sprite, useTicker } from '../ui';
import { playSound } from '../audio';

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

      <View style={[styles.logo, { top: height * 0.12 }]}>
        <Image source={IMG.screen_logo} style={{ width: logoW, height: logoW / 7.7 }} resizeMode="stretch" fadeDuration={0} />
        <Image source={IMG.screen_logo_baybayin} style={{ width: logoW * 0.34, height: (logoW * 0.34) / 3.76, marginTop: 10 }} resizeMode="stretch" fadeDuration={0} />
        <PixelText size={11} color="#ffba48" style={{ marginTop: 10 }}>
          ANG GABI NG BAKUNAWA
        </PixelText>
      </View>

      {/* the crew on the shore */}
      <View style={[styles.crew, { bottom: height * 0.2 }]}>
        {crew.map((h, i) => (
          <Sprite key={h.id} name={`heroes_${h.id}_${(t + i) % 2}` as ImgKey} size={Math.min(52, height * 0.11)} style={{ marginHorizontal: 2 }} />
        ))}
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
});
