import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { IMG, ImgKey } from '../assets';
import type { Run } from '../game/campaign';
import { BoonId, BOONS, HeroId, RelicId } from '../game/data';
import { DEFEAT_LINES } from '../game/story';
import type { RunRewards } from '../save';
import { rewardLabel, rewardSprite } from './CampaignScreen';
import { PrimaryButton, SecondaryButton } from '../kit';
import { COLORS, CoverImage, Panel, PixelText, Sprite, useTicker } from '../ui';

export interface RunStats {
  hero: HeroId;
  victory: boolean;
  stage: string;
  kills: number;
  coins: number;
  time: number;
  boons: BoonId[];
  coop?: boolean;
  run: Run;
  hurts: number;
  players: number;
  wave: number;
  level: number; // antas reached
  caves: number; // caves cleared
  combo?: number; // longest kill chain
  difficulty: 0 | 1 | 2;
  vows: number; // panata sworn
  relics?: number; // mutya found this run
  mutya?: RelicId[];
  crew?: HeroId[]; // every hero who sailed
}

function fmtTime(s: number) {
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export default function ResultScreen({
  stats,
  rewards,
  onRetry,
  onMenu,
  onNext,
}: {
  stats: RunStats;
  rewards: RunRewards;
  onRetry: () => void;
  onMenu: () => void;
  onNext?: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const t = useTicker(200);
  const textW = Math.min(width * 0.5, 400);
  const rows: [ImgKey, string, string][] = [
    ['ui_moon', stats.run.mode === 'endless' ? 'WAVE' : 'REACHED', stats.run.mode === 'endless' ? `${stats.wave}` : stats.stage],
    ['ui_skull', 'BANISHED', `${stats.kills}${stats.combo ? `  ·  x${stats.combo} SUNOD` : ''}`],
    ['items_coin', 'BARYA', `+${rewards.coins}`],
    ['ui_gem', 'TIME', fmtTime(stats.time)],
    ['ui_star', 'ANTAS', `${stats.level}${stats.caves ? `  ·  ${stats.caves} YUNGIB` : ''}`],
  ];
  // the row shows the mutya this run found (the Bakunawa's scale only when that is what it was)
  if (stats.relics) rows.push([`relics_${stats.mutya?.[0] ?? 'kaliskis_bakunawa'}`, 'MUTYA', `${stats.relics} found`]);
  if (rewards.ginto > 0) rows.push(['ui_ginto', 'GINTO', `+${rewards.ginto}`]);
  return (
    <View style={styles.root}>
      <CoverImage name={stats.victory ? 'screen_victory_bg' : 'screen_gameover_bg'} />
      <Image
        source={stats.victory ? IMG.screen_victory_text : IMG.screen_gameover_text}
        style={{ width: textW, height: textW / 5.96, marginTop: height * 0.06 }}
        resizeMode="stretch"
        fadeDuration={0}
      />
      <View style={styles.middle}>
        <Sprite
          name={`heroes_${stats.hero}_${stats.victory ? t % 2 : 0}` as ImgKey}
          size={Math.min(96, height * 0.22)}
          style={!stats.victory ? { transform: [{ rotate: '90deg' }], opacity: 0.8 } : undefined}
        />
        <Panel style={styles.panel}>
          {rows.map(([icon, label, value]) => (
            <View key={label} style={styles.row}>
              <Sprite name={icon} size={16} />
              <PixelText size={9} color={COLORS.dim} style={styles.label}>
                {label}
              </PixelText>
              <PixelText size={9}>{value}</PixelText>
            </View>
          ))}
          {stats.run.mode === 'campaign' && stats.victory && (
            <View style={[styles.row, { marginTop: 4 }]}>
              {[0, 1, 2].map((i) => (
                <Sprite key={i} name="ui_star" size={18} style={{ opacity: i < rewards.stars ? 1 : 0.2, marginRight: 4 }} />
              ))}
              {rewards.firstClear && (
                <PixelText size={7} color={COLORS.gold} style={{ marginLeft: 6 }}>
                  FIRST CLEAR
                </PixelText>
              )}
            </View>
          )}
          {rewards.mahirap && (
            <PixelText size={8} color={COLORS.gold} style={{ marginTop: 4 }}>
              MAHIRAP (HARD) IS OPEN
            </PixelText>
          )}
          {stats.vows > 0 && (
            <PixelText size={8} color={COLORS.gold} style={{ marginTop: 4 }}>
              {`PANATA x${stats.vows}${rewards.sworn ? '  ·  NEW RECORD' : ''}`}
            </PixelText>
          )}
          {rewards.best && (
            <PixelText size={8} color={COLORS.gold} style={{ marginTop: 4 }}>
              NEW BEST WATCH
            </PixelText>
          )}
          {rewards.unlocked.map((r) => (
            <View key={rewardLabel(r)} style={styles.unlock}>
              <Sprite name={rewardSprite(r)} size={28} />
              <PixelText size={8} color={COLORS.gold} style={{ marginLeft: 8, flex: 1 }}>
                {rewardLabel(r)}
              </PixelText>
            </View>
          ))}
          {stats.boons.length > 0 && (
            <View style={[styles.row, { flexWrap: 'wrap', gap: 4, marginTop: 6 }]}>
              {stats.boons.map((b) => (
                <View key={b} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 6 }}>
                  <Sprite name={`ui_boon_${b}` as ImgKey} size={16} />
                  <PixelText size={7} color={COLORS.gold} shadow={false} style={{ marginLeft: 3 }}>
                    {BOONS[b].deity}
                  </PixelText>
                </View>
              ))}
            </View>
          )}
        </Panel>
      </View>
      {!stats.victory && (
        <View style={styles.apo}>
          <Image source={IMG.portraits_haliya} fadeDuration={0} resizeMode="stretch" style={styles.apoPortrait} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <PixelText size={8} color={COLORS.light}>
              HALIYA
            </PixelText>
            <PixelText size={8} shadow={false}>
              {DEFEAT_LINES[Math.floor(stats.time) % DEFEAT_LINES.length]}
            </PixelText>
          </View>
        </View>
      )}
      <View style={styles.footer}>
        <SecondaryButton label="MENU" onPress={onMenu} />
        {onNext ? (
          <>
            <SecondaryButton label={stats.victory ? 'PLAY AGAIN' : 'RETRY'} onPress={onRetry} />
            <PrimaryButton label="NEXT ISLAND" onPress={onNext} />
          </>
        ) : (
          <PrimaryButton label={stats.victory ? 'PLAY AGAIN' : 'RETRY'} onPress={onRetry} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', backgroundColor: COLORS.bg, paddingBottom: 16 },
  middle: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  panel: { marginLeft: 24, minWidth: 220 },
  row: { flexDirection: 'row', alignItems: 'center', marginVertical: 3 },
  label: { marginLeft: 10, width: 96 },
  unlock: { flexDirection: 'row', alignItems: 'center', marginTop: 6, padding: 4, borderWidth: 1, borderColor: COLORS.gold },
  footer: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  apo: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, padding: 8, maxWidth: 460, backgroundColor: 'rgba(8,18,24,0.88)', borderWidth: 2, borderColor: COLORS.edge },
  apoPortrait: { width: 44, height: 44 },
});
