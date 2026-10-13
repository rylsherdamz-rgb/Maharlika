import { Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { IMG, ImgKey } from '../assets';
import { ModeId, MODES } from '../game/campaign';
import { HEROES } from '../game/data';
import { modeOpen, useSave } from '../save';
import { COLORS, CoverImage, PixelButton, PixelText, Sprite, useTicker } from '../ui';

/**
 * The main menu. The four ways to play on the right; below them, join a friend's crew,
 * the tindahan, the alamat (lore book) and the prologue.
 */
export default function TitleScreen({
  onMode,
  onJoin,
  onShop,
  onLore,
  onPrologue,
}: {
  onMode: (id: ModeId) => void;
  onJoin: () => void;
  onShop: () => void;
  onLore: () => void;
  onPrologue: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const save = useSave();
  const t = useTicker(120);
  const logoW = Math.min(width * 0.42, 420);
  const bob = Math.round(Math.sin(t / 4) * 3);
  const crew = HEROES.filter((h) => save.heroes.includes(h.id));
  return (
    <View style={styles.root}>
      <CoverImage name="screen_title_bg" />
      <View style={[styles.logoWrap, { top: height * 0.08 + bob, width: width * 0.5 }]}>
        <Image source={IMG.screen_logo} style={{ width: logoW, height: logoW / 7.7 }} resizeMode="stretch" fadeDuration={0} />
        <Image source={IMG.screen_logo_baybayin} style={{ width: logoW * 0.36, height: (logoW * 0.36) / 3.76, marginTop: 8 }} resizeMode="stretch" fadeDuration={0} />
        <PixelText size={10} color="#ffba48" style={{ marginTop: 8 }}>
          ANG GABI NG BAKUNAWA
        </PixelText>
        <PixelText size={7} color="#d8cce4" shadow={false} style={{ marginTop: 4, textAlign: 'center' }}>
          The islands were never conquered. Tonight a serpent comes for the last moon.
        </PixelText>
      </View>

      <View style={[styles.menu, { width: Math.min(300, width * 0.38) }]}>
        <View style={styles.coins}>
          <Sprite name="items_coin" size={18} />
          <PixelText size={10} color={COLORS.gold}>{`${save.coins} BARYA`}</PixelText>
        </View>
        {MODES.map((m) => {
          const open = modeOpen(m.id);
          return (
            <Pressable key={m.id} disabled={!open} onPress={() => onMode(m.id)} style={({ pressed }) => [styles.mode, !open && styles.locked, pressed && styles.pressed]}>
              <View style={{ flex: 1 }}>
                <PixelText size={11} color={open ? COLORS.gold : COLORS.dim}>
                  {m.name}
                </PixelText>
                <PixelText size={6} color={COLORS.dim} shadow={false}>
                  {open ? `${m.english} · ${m.desc}` : `${m.english} · Clear ${m.after} to open`}
                </PixelText>
              </View>
              {!open && <Sprite name="ui_lock" size={16} />}
            </Pressable>
          );
        })}
        <View style={styles.row}>
          <PixelButton label="SAMAHAN" onPress={onJoin} color="#2c5a60" size={8} style={styles.small} />
          <PixelButton label="TINDAHAN" onPress={onShop} color="#b07a30" size={8} style={styles.small} />
        </View>
        <View style={styles.row}>
          <PixelButton label="ALAMAT" onPress={onLore} color="#5a4a78" size={8} style={styles.small} />
          <PixelButton label="PROLOGO" onPress={onPrologue} color="#5a4a78" size={8} style={styles.small} />
        </View>
        <PixelText size={6} color={COLORS.dim} shadow={false} style={{ textAlign: 'center' }}>
          SAMAHAN joins a friend&apos;s crew · ALAMAT is the book of lore · PROLOGO replays the opening story
        </PixelText>
      </View>

      {/* the crew marching along the bottom */}
      <View style={[styles.parade, { bottom: height * 0.05, width: width * 0.55 }]}>
        {crew.map((h, i) => (
          <Sprite key={h.id} name={`heroes_${h.id}_${(t + i) % 2}` as ImgKey} size={Math.min(56, height * 0.12)} style={{ marginHorizontal: 4 }} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  logoWrap: { position: 'absolute', left: 16, alignItems: 'center' },
  parade: { position: 'absolute', left: 16, flexDirection: 'row', justifyContent: 'center' },
  menu: { position: 'absolute', right: 16, top: 12, bottom: 12, justifyContent: 'center', gap: 6 },
  coins: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-end', marginBottom: 2 },
  mode: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, backgroundColor: 'rgba(18,14,32,0.88)', borderWidth: 2, borderColor: COLORS.border },
  locked: { borderColor: COLORS.edge, opacity: 0.7 },
  pressed: { transform: [{ translateY: 2 }], backgroundColor: COLORS.panelLight },
  row: { flexDirection: 'row', gap: 6 },
  small: { flex: 1 },
});
