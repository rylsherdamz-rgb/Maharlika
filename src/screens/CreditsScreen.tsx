import { StyleSheet, View } from 'react-native';
import { C, Screen, Scroll } from '../kit';
import { BaybayinText, PixelText } from '../ui';

const SECTIONS: [string, string][] = [
  ['The story', 'An alternate history: Lapulapu turned back Magellan at Mactan in 1521, and no one ever came back. The islands of Maharlika stayed free.'],
  ['The folklore', 'The creatures, gods and great spirits come from documented Philippine folklore: Visayan, Tagalog and Bicolano myth, and the Bicol epic Ibalong. The Alamat notes the source of every entry; what the game invents is marked as invented.'],
  ['The art and sound', 'Every sprite, map and painting is drawn by a script, pixel by pixel. Every sound is synthesized from the islands\' own instruments: the agung, the kulintang and the dabakan.'],
  ['Made with', 'React Native and Expo. Fonts: Pixelify Sans and Noto Sans Tagalog.'],
];

/** About the game. */
export default function CreditsScreen({ onBack }: { onBack: () => void }) {
  return (
    <Screen bg="screen_victory_bg" title="ABOUT" onBack={onBack} shade={0.75}>
      <Scroll contentContainerStyle={styles.body}>
        <BaybayinText size={18}>ᜋᜑᜇ᜔ᜎᜒᜃ</BaybayinText>
        <PixelText size={14} color={C.gold} style={{ marginBottom: 10 }}>
          MAHARLIKA: ANG GABI NG BAKUNAWA
        </PixelText>
        {SECTIONS.map(([title, text]) => (
          <View key={title} style={styles.section}>
            <PixelText size={10}>{title}</PixelText>
            <PixelText size={8} color={C.dim} shadow={false}>
              {text}
            </PixelText>
          </View>
        ))}
      </Scroll>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { maxWidth: 620, alignSelf: 'center', alignItems: 'center', paddingBottom: 12 },
  section: { alignSelf: 'stretch', marginBottom: 10 },
});
