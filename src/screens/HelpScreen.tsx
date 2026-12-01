import { StyleSheet, View } from 'react-native';
import { ImgKey } from '../assets';
import { C, Screen, Scroll } from '../kit';
import { PixelText, Sprite } from '../ui';

const CONTROLS: [ImgKey, string, string][] = [
  ['ui_joystick_base', 'Move', 'Touch anywhere on the left half and drag.'],
  ['ui_btn_attack', 'Attack', 'Hold. Your hero aims at the nearest creature.'],
  ['ui_btn_dodge', 'Dodge', 'A quick roll; nothing can hurt you mid-roll.'],
  ['ui_btn_skill', 'Skill', 'Ready when your light is full. Hits fill it.'],
  ['ui_btn_ult', 'Ultimate', 'Ready when the star meter is full. Kills fill it.'],
];

const RULES: [string, string][] = [
  ['Health and amulets', 'Red beads are health. Teal amulets absorb hits first and refill after a quiet moment.'],
  ['Telegraphs', 'Red lanes, rings and walls on the ground show where an attack will land. Step out of them.'],
  ['Great spirits', 'Each can be outwitted: salt for the Aswang, break the Mambabarang\'s tubes, the Bungisngis into a rock, Oryol mid-song, cut free of the Berberoka, three agung for the Bakunawa.'],
  ['Blessings', 'In the voyage and the boss rush, a dambana offers one of three gods\' blessings after each island.'],
  ['Barya', 'Coins from every creature and every cleared island. Spend them at the tindahan.'],
  ['Loot', 'Break the banga (clay jars) on each island. Weapons you find may be forged in rarer metals and carry a bisa, a power in their name; walk over one to swap.'],
  ['Co-op', 'Stand beside a fallen friend for two seconds to lift them up.'],
];

/** How to play: the five controls and the six rules worth knowing. */
export default function HelpScreen({ onBack }: { onBack: () => void }) {
  return (
    <Screen bg="screen_select_bg" title="HOW TO PLAY" onBack={onBack} shade={0.78}>
      <View style={styles.cols}>
        <View style={styles.col}>
          {CONTROLS.map(([icon, name, text]) => (
            <View key={name} style={styles.item}>
              <Sprite name={icon} size={36} />
              <View style={{ flex: 1 }}>
                <PixelText size={10} color={C.gold}>
                  {name}
                </PixelText>
                <PixelText size={8} shadow={false}>
                  {text}
                </PixelText>
              </View>
            </View>
          ))}
        </View>
        <Scroll style={styles.col}>
          {RULES.map(([name, text]) => (
            <View key={name} style={{ marginBottom: 10 }}>
              <PixelText size={10} color={C.text}>
                {name}
              </PixelText>
              <PixelText size={8} color={C.dim} shadow={false}>
                {text}
              </PixelText>
            </View>
          ))}
        </Scroll>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cols: { flex: 1, flexDirection: 'row', gap: 24 },
  col: { flex: 1 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
});
