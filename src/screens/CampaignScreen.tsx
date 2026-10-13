import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ImgKey } from '../assets';
import { CHAPTERS, LevelDef, Reward } from '../game/campaign';
import { ENEMIES, HEROES, WEAPONS } from '../game/data';
import { levelOpen, useSave } from '../save';
import { BaybayinText, COLORS, CoverImage, Panel, PixelButton, PixelText, Sprite, useTicker } from '../ui';

const KIND: Record<LevelDef['kind'], string> = {
  waves: 'Clear the island',
  survive: 'Survive until dawn',
  elite: 'Defeat the champion',
  boss: 'A great spirit',
};

export function rewardLabel(r: Reward) {
  if (r.kind === 'hero') return `New hero: ${HEROES.find((h) => h.id === r.id)!.name}`;
  if (r.kind === 'weapon') return `New weapon: ${WEAPONS[r.id].name}`;
  return r.id === 'bossrush' ? 'Opens HALIMAW, the boss rush' : `Opens ${r.id}`;
}

export function rewardSprite(r: Reward): ImgKey {
  if (r.kind === 'hero') return `heroes_${r.id}_0` as ImgKey;
  if (r.kind === 'weapon') return `weapons_${r.id}` as ImgKey;
  return 'ui_star';
}

function Stars({ n, size = 9 }: { n: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {[0, 1, 2].map((i) => (
        <Sprite key={i} name="ui_star" size={size} style={{ opacity: i < n ? 1 : 0.2 }} />
      ))}
    </View>
  );
}

/** Five chapters of five islands; every fifth island holds a great spirit of the old stories. */
export default function CampaignScreen({ onPlay, onBack }: { onPlay: (level: string) => void; onBack: () => void }) {
  const { width } = useWindowDimensions();
  const save = useSave();
  const t = useTicker(220);
  const furthest = CHAPTERS.flatMap((c) => c.levels).filter((l) => levelOpen(l.id)).pop() ?? CHAPTERS[0].levels[0];
  const [chapter, setChapter] = useState(furthest.chapter);
  const [sel, setSel] = useState(furthest.id);
  const ch = CHAPTERS[chapter - 1];
  const level = ch.levels.find((l) => l.id === sel) ?? ch.levels[0];
  const open = levelOpen(level.id);
  const best = save.levels[level.id];
  const claimed = save.claimed.includes(`chapter:${ch.n}`);

  return (
    <View style={styles.root}>
      <CoverImage name="screen_select_bg" />
      <View style={styles.shade} />
      <View style={styles.tabs}>
        <PixelText size={13} color={COLORS.gold} style={{ marginRight: 12 }}>
          KAMPANYA
        </PixelText>
        {CHAPTERS.map((c) => {
          const unlocked = levelOpen(c.levels[0].id);
          return (
            <Pressable
              key={c.n}
              disabled={!unlocked}
              onPress={() => {
                setChapter(c.n);
                setSel(c.levels.filter((l) => levelOpen(l.id)).pop()?.id ?? c.levels[0].id);
              }}
              style={[styles.tab, c.n === chapter && styles.tabOn, !unlocked && { opacity: 0.4 }]}
            >
              <PixelText size={8} color={c.n === chapter ? COLORS.bg : COLORS.dim} shadow={false}>
                {unlocked ? `${c.n}` : `${c.n} ·`}
              </PixelText>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.body}>
        <Panel color={COLORS.border} style={[styles.story, { width: Math.min(320, width * 0.38) }]}>
          <ScrollView>
            <BaybayinText size={14}>{ch.baybayin}</BaybayinText>
            <PixelText size={12} color={COLORS.gold}>{`${ch.n}. ${ch.title.toUpperCase()}`}</PixelText>
            <PixelText size={7} color={COLORS.dim}>
              {ch.place}
            </PixelText>
            <PixelText size={7} shadow={false} style={{ marginTop: 6 }}>
              {ch.intro}
            </PixelText>
            <View style={styles.reward}>
              <Sprite name={rewardSprite(ch.reward)} size={28} />
              <View style={{ flex: 1 }}>
                <PixelText size={7} color={COLORS.gold}>
                  {claimed ? 'GANTIMPALA · EARNED' : 'GANTIMPALA · REWARD'}
                </PixelText>
                <PixelText size={7} shadow={false}>
                  {rewardLabel(ch.reward)}
                </PixelText>
              </View>
            </View>
          </ScrollView>
        </Panel>

        <View style={{ flex: 1, marginLeft: 12 }}>
          {/* the five islands of the chapter, joined by the boat's route */}
          <View style={styles.path}>
            <View style={styles.route} />
            {ch.levels.map((l) => {
              const isOpen = levelOpen(l.id);
              const stars = save.levels[l.id]?.stars ?? 0;
              const boss = l.kind === 'boss';
              return (
                <Pressable key={l.id} onPress={() => setSel(l.id)} style={[styles.node, boss && styles.bossNode, l.id === sel && styles.nodeOn, !isOpen && styles.nodeLocked]}>
                  {boss ? (
                    <Sprite name={`enemies_${l.boss}_${isOpen ? t % 2 : 0}` as ImgKey} size={44} style={!isOpen ? { opacity: 0.5 } : undefined} />
                  ) : (
                    <PixelText size={11} color={isOpen ? COLORS.text : COLORS.dim}>
                      {`${l.chapter}-${l.n}`}
                    </PixelText>
                  )}
                  {isOpen ? <Stars n={stars} /> : <Sprite name="ui_lock" size={12} />}
                </Pressable>
              );
            })}
          </View>

          <Panel color={level.kind === 'boss' ? COLORS.red : COLORS.border} style={styles.info}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <PixelText size={11} color={COLORS.gold}>{`${level.id}  ${level.title.toUpperCase()}`}</PixelText>
              {best && <Stars n={best.stars} size={12} />}
            </View>
            <PixelText size={8} color={level.kind === 'boss' ? '#ff8a7a' : COLORS.light}>
              {level.kind === 'boss' && level.boss ? `${KIND.boss}: ${ENEMIES[level.boss].name}` : level.kind === 'survive' ? `${KIND.survive} (${level.seconds}s)` : level.kind === 'elite' && level.elite ? `${KIND.elite}: ${ENEMIES[level.elite].name}` : KIND.waves}
            </PixelText>
            <PixelText size={7} shadow={false} style={{ marginVertical: 4 }}>
              {level.line}
            </PixelText>
            {level.pool.length > 0 && (
              <View style={{ flexDirection: 'row', gap: 4, marginBottom: 4 }}>
                {level.pool.map((e) => (
                  <Sprite key={e} name={`enemies_${e}_0` as ImgKey} size={22} />
                ))}
              </View>
            )}
            <PixelText size={6} color={COLORS.dim} shadow={false}>
              {'Stars: clear it · take few hits · '}
              {level.kind === 'survive' ? 'hold out' : `finish within ${Math.floor(level.par / 60)}:${String(level.par % 60).padStart(2, '0')}`}
              {best ? `  ·  best ${Math.floor(best.time / 60)}:${String(Math.floor(best.time % 60)).padStart(2, '0')}` : ''}
            </PixelText>
          </Panel>
        </View>
      </View>

      <View style={styles.footer}>
        <PixelButton label="BACK" onPress={onBack} color="#5a4a78" size={10} />
        <PixelButton label={open ? 'CHOOSE YOUR CREW' : 'LOCKED'} onPress={() => open && onPlay(level.id)} color={open ? COLORS.gold : COLORS.edge} style={{ marginLeft: 16 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg, paddingHorizontal: 20, paddingVertical: 12 },
  shade: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(10,8,22,0.55)' },
  tabs: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tab: { minWidth: 30, alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderWidth: 2, borderColor: COLORS.edge, backgroundColor: COLORS.panel },
  tabOn: { backgroundColor: COLORS.gold, borderColor: COLORS.gold },
  body: { flex: 1, flexDirection: 'row', marginVertical: 8 },
  story: { padding: 10 },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, padding: 6, borderWidth: 1, borderColor: COLORS.edge },
  path: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, paddingHorizontal: 4 },
  route: { position: 'absolute', left: 20, right: 20, top: '50%', height: 3, backgroundColor: '#7a5a2a' },
  node: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1a1630', borderWidth: 2, borderColor: COLORS.edge },
  bossNode: { width: 70, height: 70, borderColor: '#7e1e22', backgroundColor: '#2a1420' },
  nodeOn: { borderColor: COLORS.gold, transform: [{ translateY: -4 }] },
  nodeLocked: { backgroundColor: '#14101f' },
  info: { padding: 10 },
  footer: { flexDirection: 'row', justifyContent: 'center' },
});
