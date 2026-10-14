import { StyleSheet, View } from 'react-native';
import { CHAPTERS, LEVELS, ModeId, MODES } from '../game/campaign';
import { DIFFICULTIES } from '../game/data';
import { C, Card, Screen, Tabs } from '../kit';
import { modeOpen, setDifficulty, useSave } from '../save';
import { PixelText, Sprite } from '../ui';

/** Choose how to play. Tapping a card starts down that path; no extra confirm. */
export default function PlayScreen({ onMode, onBack }: { onMode: (id: ModeId) => void; onBack: () => void }) {
  const save = useSave();
  const stars = Object.values(save.levels).reduce((n, l) => n + l.stars, 0);
  const cleared = LEVELS.filter((l) => save.levels[l.id]).length;
  const chapter = CHAPTERS.find((c) => c.levels.some((l) => !save.levels[l.id]))?.n ?? 5;
  const progress: Record<ModeId, string> = {
    campaign: cleared ? `Chapter ${chapter} · ${stars}/${LEVELS.length * 3} stars` : 'Start at 1-1',
    voyage: 'Tondo to Albay',
    endless: save.endless ? `Best: wave ${save.endless}` : 'How long can you hold?',
    bossrush: 'All five great spirits',
  };
  return (
    <Screen
      bg="screen_title_bg"
      title="MAGLARO"
      onBack={onBack}
      shade={0.7}
      left={
        // hirap: how hard the voyage and the watch are (the campaign keeps its own tuning)
        <View style={styles.diff}>
          <PixelText size={8} color={C.dim}>
            HIRAP
          </PixelText>
          <Tabs
            items={DIFFICULTIES.filter((d) => d.id < 2 || save.mahirap).map((d) => [`${d.id}`, `${d.name.toUpperCase()} · ${d.en}`] as [string, string])}
            value={`${save.hirap}`}
            onChange={(v) => setDifficulty(Number(v) as 0 | 1 | 2)}
          />
          {!save.mahirap && (
            <PixelText size={7} color={C.dim} shadow={false}>
              Win a voyage to open Mahirap
            </PixelText>
          )}
        </View>
      }
    >
      <View style={styles.row}>
        {MODES.map((m) => {
          const open = modeOpen(m.id);
          return (
            <Card key={m.id} locked={!open} onPress={open ? () => onMode(m.id) : undefined} style={styles.card}>
              <Sprite name={`ui_mode_${m.id}` as never} size={64} />
              <PixelText size={13} color={open ? C.gold : C.dim} style={{ marginTop: 10 }}>
                {m.name}
              </PixelText>
              <PixelText size={8} color={C.text}>
                {m.english}
              </PixelText>
              <PixelText size={7} color={C.dim} shadow={false} style={styles.desc}>
                {m.desc}
              </PixelText>
              <PixelText size={8} color={open ? C.teal : C.red} style={{ marginTop: 8 }}>
                {open ? progress[m.id] : `Clear ${m.after} to open`}
              </PixelText>
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center' },
  card: { flex: 1, maxWidth: 200, minHeight: 210, paddingVertical: 16, paddingHorizontal: 10 },
  desc: { textAlign: 'center', marginTop: 6, minHeight: 36 },
  diff: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
