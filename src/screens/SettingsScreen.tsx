import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Constants from 'expo-constants';
import { setMuted, setMusicLevel } from '../audio';
import { C, Screen, Scroll, SecondaryButton, Tabs } from '../kit';
import { resetProgress, setFlashing, setMusicVolume, setMutedSave, setRelay, setShake, useSave } from '../save';
import { PixelText } from '../ui';

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <PixelText size={10}>{label}</PixelText>
        {hint && (
          <PixelText size={7} color={C.dim} shadow={false}>
            {hint}
          </PixelText>
        )}
      </View>
      {children}
    </View>
  );
}

const MUSIC: ['0', string][] | [string, string][] = [
  ['0', 'OFF'],
  ['0.2', 'LOW'],
  ['0.4', 'MID'],
  ['0.7', 'HIGH'],
];

/** Sound, the online server, help, credits, and starting over. */
export default function SettingsScreen({ onBack, onHelp, onCredits }: { onBack: () => void; onHelp: () => void; onCredits: () => void }) {
  const save = useSave();
  const [server, setServer] = useState(save.relay);
  const [confirm, setConfirm] = useState(false);
  const music = MUSIC.reduce((best, [v]) => (Math.abs(Number(v) - save.music) < Math.abs(Number(best) - save.music) ? v : best), '0.4');
  return (
    <Screen bg="screen_select_bg" title="SETTINGS" onBack={onBack} shade={0.75}>
      <Scroll contentContainerStyle={styles.list}>
        <Row label="Sound" hint="Effects and music">
          <Tabs
            items={[
              ['on', 'ON'],
              ['off', 'OFF'],
            ]}
            value={save.muted ? 'off' : 'on'}
            onChange={(v) => {
              setMuted(v === 'off');
              setMutedSave(v === 'off');
            }}
          />
        </Row>
        <Row label="Music volume">
          <Tabs
            items={MUSIC}
            value={music}
            onChange={(v) => {
              setMusicVolume(Number(v));
              setMusicLevel(Number(v));
            }}
          />
        </Row>
        <Row label="Screen shake" hint="How hard the screen shakes on big hits">
          <Tabs
            items={[
              ['1', 'FULL'],
              ['0.5', 'LOW'],
              ['0', 'OFF'],
            ]}
            value={String(save.shake)}
            onChange={(v) => setShake(Number(v))}
          />
        </Row>
        <Row label="Flashing" hint="LOW turns blinking effects into steady colours">
          <Tabs
            items={[
              ['1', 'FULL'],
              ['0', 'LOW'],
            ]}
            value={String(save.flashing)}
            onChange={(v) => setFlashing(Number(v))}
          />
        </Row>
        <Row label="Online server" hint="For online co-op. Ask whoever hosts your relay.">
          <TextInput
            value={server}
            onChangeText={setServer}
            onEndEditing={() => setRelay(server)}
            placeholder="wss://your-relay.example.com"
            placeholderTextColor={C.dim}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />
        </Row>
        <Row label="Help and credits">
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <SecondaryButton label="HOW TO PLAY" onPress={onHelp} size={8} />
            <SecondaryButton label="ABOUT" onPress={onCredits} size={8} />
          </View>
        </Row>
        <Row label="Start over" hint={confirm ? 'This erases coins, unlocks and stars. Are you sure?' : 'Erase all progress on this phone'}>
          {confirm ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <SecondaryButton label="KEEP" onPress={() => setConfirm(false)} size={8} />
              <SecondaryButton
                label="ERASE"
                onPress={() => {
                  resetProgress();
                  setConfirm(false);
                }}
                size={8}
                style={{ borderColor: C.red }}
              />
            </View>
          ) : (
            <SecondaryButton label="RESET" onPress={() => setConfirm(true)} size={8} />
          )}
        </Row>
        <PixelText size={7} color={C.dim} shadow={false} style={{ marginTop: 6 }}>
          {`Maharlika ${Constants.expoConfig?.version ?? ''}`}
        </PixelText>
      </Scroll>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { maxWidth: 640, width: '100%', alignSelf: 'center', gap: 6, paddingBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line },
  input: { minWidth: 240, fontFamily: 'PixelifySans_500Medium', fontSize: 13, color: C.text, borderBottomWidth: 2, borderColor: C.line, paddingVertical: 4 },
});
