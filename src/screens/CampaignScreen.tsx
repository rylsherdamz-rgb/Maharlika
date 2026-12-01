import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { IMG, ImgKey } from '../assets';
import { CHAPTERS, LevelDef, Reward } from '../game/campaign';
import { ENEMIES, HEROES, WEAPONS } from '../game/data';
import { levelOpen, useSave } from '../save';
import { C, PrimaryButton, Screen } from '../kit';
import { BaybayinText, PixelText, Sprite, useTicker } from '../ui';
import { playSound } from '../audio';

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

/** The first sentence of a passage (all of it when there is only one). */
function firstSentence(text: string) {
  return text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text;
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
  const pick = (n: number) => {
    setChapter(n);
    setSel(CHAPTERS[n - 1].levels.filter((l) => levelOpen(l.id)).pop()?.id ?? CHAPTERS[n - 1].levels[0].id);
  };

  return (
    <Screen
      bg="screen_seachart_bg"
      title="KAMPANYA"
      onBack={onBack}
      shade={0.35}
      primary={<PrimaryButton label={open ? 'CHOOSE CREW' : 'LOCKED'} disabled={!open} onPress={() => onPlay(level.id)} />}
      left={
        <View style={styles.chapters}>
          {CHAPTERS.map((c) => {
            const unlocked = levelOpen(c.levels[0].id);
            return (
              <Pressable key={c.n} disabled={!unlocked} onPress={() => { playSound('tap'); pick(c.n); }} style={[styles.chapterTab, c.n === chapter && styles.chapterOn, !unlocked && { opacity: 0.4 }]}>
                <Sprite name={`enemies_${c.boss}_0` as ImgKey} size={26} />
                <PixelText size={8} color={c.n === chapter ? C.gold : C.dim}>
                  {`${c.n}`}
                </PixelText>
              </Pressable>
            );
          })}
        </View>
      }
    >
      <View style={styles.body}>
        {/* the chapter: its painting and its story */}
        <View style={styles.story}>
          <Image source={IMG[ch.art]} style={styles.art} resizeMode="cover" fadeDuration={0} />
          <View style={styles.storyText}>
            <BaybayinText size={12}>{ch.baybayin}</BaybayinText>
            <PixelText size={12} color={C.gold}>{`${ch.n}. ${ch.title.toUpperCase()}`}</PixelText>
            <PixelText size={7} color={C.dim} shadow={false}>
              {ch.place}
            </PixelText>
            {/* one line of the chapter's story; the whole of it plays as the chapter opens, and lives in the
                Alamat (a paragraph here was cut off mid-sentence on a phone) */}
            <PixelText size={7} shadow={false} style={{ marginTop: 4, flex: 1 }}>
              {firstSentence(ch.intro)}
            </PixelText>
            <View style={styles.reward}>
              <Sprite name={rewardSprite(ch.reward)} size={22} />
              <PixelText size={7} color={claimed ? C.teal : C.text} shadow={false} style={{ flex: 1 }}>
                {claimed ? `Earned: ${rewardLabel(ch.reward)}` : `Reward: ${rewardLabel(ch.reward)}`}
              </PixelText>
            </View>
          </View>
        </View>

        {/* the five islands and the one selected */}
        <View style={{ flex: 1, gap: 10 }}>
          <View style={styles.path}>
            <View style={styles.route} />
            {ch.levels.map((l) => {
              const isOpen = levelOpen(l.id);
              const stars = save.levels[l.id]?.stars ?? 0;
              const boss = l.kind === 'boss';
              return (
                <Pressable key={l.id} onPress={() => { playSound('tap'); setSel(l.id); }} style={[styles.node, boss && styles.bossNode, l.id === sel && styles.nodeOn]}>
                  <View style={[{ alignItems: 'center' }, !isOpen && { opacity: 0.4 }]}>
                    {boss ? (
                      <Sprite name={`enemies_${l.boss}_${isOpen ? t % 2 : 0}` as ImgKey} size={40} />
                    ) : (
                      <PixelText size={11}>{l.id}</PixelText>
                    )}
                    {isOpen && <Stars n={stars} />}
                  </View>
                  {!isOpen && <Sprite name="ui_lock" size={12} style={{ position: 'absolute', bottom: 4 }} />}
                </Pressable>
              );
            })}
          </View>
          <View style={styles.detail}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <PixelText size={12}>{`${level.id}  ${level.title.toUpperCase()}`}</PixelText>
              {best && <Stars n={best.stars} size={12} />}
            </View>
            <PixelText size={8} color={level.kind === 'boss' ? C.red : C.teal}>
              {level.kind === 'boss' && level.boss
                ? `${KIND.boss}: ${ENEMIES[level.boss].name}`
                : level.kind === 'survive'
                  ? `${KIND.survive} (${level.seconds}s)`
                  : level.kind === 'elite' && level.elite
                    ? `${KIND.elite}: ${ENEMIES[level.elite].name}`
                    : KIND.waves}
              {`  ·  ${level.islands} islands`}
            </PixelText>
            <PixelText size={7} color={C.dim} shadow={false} style={{ marginVertical: 4 }}>
              {level.line}
            </PixelText>
            {level.pool.length > 0 && (
              <View style={{ flexDirection: 'row', gap: 4 }}>
                {level.pool.map((e) => (
                  <Sprite key={e} name={`enemies_${e}_0` as ImgKey} size={22} />
                ))}
              </View>
            )}
          </View>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, flexDirection: 'row', gap: 14 },
  story: { width: '40%', backgroundColor: C.surface, borderWidth: 2, borderColor: C.line },
  art: { width: '100%', aspectRatio: 16 / 9, maxHeight: 110 },
  storyText: { padding: 8, flex: 1 },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  chapters: { flexDirection: 'row', gap: 6 },
  chapterTab: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface, borderWidth: 2, borderColor: C.line },
  chapterOn: { borderColor: C.gold, backgroundColor: C.raised },
  path: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  route: { position: 'absolute', left: 24, right: 24, top: '50%', height: 3, backgroundColor: C.goldDark },
  node: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface, borderWidth: 2, borderColor: C.line },
  bossNode: { width: 70, height: 70, borderColor: '#7e1e22', backgroundColor: '#2a1420' },
  nodeOn: { borderColor: C.gold },
  detail: { flex: 1, padding: 10, backgroundColor: C.surface, borderWidth: 2, borderColor: C.line },
});
