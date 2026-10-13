import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { ImgKey } from '../assets';
import { HEROES, HeroId } from '../game/data';
import { ClientLink, coopAvailable, findGames, FoundGame, HostLink, Link, localAddress, neighbours } from '../net/link';
import { MAX_PLAYERS } from '../net/protocol';
import { COLORS, CoverImage, Panel, PixelButton, PixelText, Sprite, useTicker } from '../ui';

export interface CoopStart {
  heroes: HeroId[];
  slot: number;
  link: Link;
}

/** "192.168.1.23" -> ["192.168.1.", "23"]: players on the same Wi-Fi only need to share the last number. */
function splitAddress(ip: string | null): [string, string] {
  if (!ip) return ['', ''];
  const i = ip.lastIndexOf('.');
  return [ip.slice(0, i + 1), ip.slice(i + 1)];
}

/**
 * The co-op lobby. One phone hosts (it runs the game); the others on the same Wi-Fi
 * join by typing the host's island number. No internet or extra hardware needed.
 */
export default function CoopScreen({ hero, onStart, onBack }: { hero: HeroId; onStart: (s: CoopStart) => void; onBack: () => void }) {
  const [mode, setMode] = useState<'choose' | 'host' | 'join'>('choose');
  const [ip, setIp] = useState<string | null>(null);
  const [seats, setSeats] = useState<(HeroId | null)[]>([hero]);
  const [mySeat, setMySeat] = useState(0);
  const [status, setStatus] = useState<string | null>(null);
  const [target, setTarget] = useState('');
  const [aboard, setAboard] = useState(false);
  const [found, setFound] = useState<FoundGame[]>([]);
  const [searching, setSearching] = useState(false);
  const stopSearch = useRef<(() => void) | null>(null);
  const linkRef = useRef<Link | null>(null);
  const handedOff = useRef(false);
  const t = useTicker(220);
  const available = coopAvailable();

  useEffect(() => {
    localAddress().then(setIp);
    return () => {
      stopSearch.current?.();
      // leaving the lobby without starting closes the connection
      if (!handedOff.current) linkRef.current?.close();
    };
  }, []);

  /** Knock on every address on this Wi-Fi and list the hosts that answer. */
  const search = () => {
    if (!ip) {
      setStatus('Connect to Wi-Fi first (or join the host phone\'s hotspot).');
      return;
    }
    stopSearch.current?.();
    setFound([]);
    setSearching(true);
    stopSearch.current = findGames(
      neighbours(ip),
      (g) => setFound((list) => [...list.filter((x) => x.address !== g.address), g]),
      () => setSearching(false),
    );
  };

  const openJoin = () => {
    setMode('join');
    setStatus(null);
    search();
  };

  const reset = () => {
    stopSearch.current?.();
    setSearching(false);
    linkRef.current?.close();
    linkRef.current = null;
    setSeats([hero]);
    setMySeat(0);
    setAboard(false);
    setMode('choose');
  };

  const host = () => {
    const link = new HostLink(hero);
    link.onLobby = setSeats;
    link.onError = (msg) => {
      setStatus(msg);
      reset();
    };
    link.open();
    linkRef.current = link;
    setStatus(null);
    setMode('host');
  };

  const start = () => {
    const link = linkRef.current;
    if (!(link instanceof HostLink) || link.players() < 2) return;
    handedOff.current = true;
    onStart({ heroes: link.start(), slot: 0, link });
  };

  const join = (picked?: string) => {
    const [prefix] = splitAddress(ip);
    const addr = picked ?? (target.includes('.') ? target.trim() : prefix + target.trim());
    stopSearch.current?.();
    setSearching(false);
    if (!/^\d+\.\d+\.\d+\.\d+$/.test(addr)) {
      setStatus('Type the number shown on the host phone.');
      return;
    }
    const link = new ClientLink();
    link.onLobby = (s, seat) => {
      setSeats(s);
      setMySeat(seat);
      setStatus(null);
    };
    link.onStart = (slot, heroes) => {
      handedOff.current = true;
      onStart({ heroes, slot, link });
    };
    link.onClose = (reason) => {
      setStatus(reason);
      reset();
      setMode('join');
    };
    link.join(addr, hero);
    linkRef.current = link;
    setAboard(true);
    setStatus(`Calling ${addr}…`);
  };

  const [prefix, last] = splitAddress(ip);
  const lineup = (
    <View style={styles.lineup}>
      {Array.from({ length: MAX_PLAYERS }, (_, i) => {
        const id = seats[i];
        const def = HEROES.find((d) => d.id === id);
        return (
          <Panel key={i} color={def ? def.color : COLORS.edge} style={styles.seat}>
            {def ? <Sprite name={`heroes_${def.id}_${t % 2}` as ImgKey} size={40} /> : <View style={{ width: 40, height: 40 }} />}
            <PixelText size={7} color={def ? def.color : COLORS.dim}>
              {def ? `${i === mySeat ? 'IKAW' : `P${i + 1}`} · ${def.name.toUpperCase()}` : 'OPEN'}
            </PixelText>
          </Panel>
        );
      })}
    </View>
  );

  return (
    <View style={styles.root}>
      <CoverImage name="screen_select_bg" />
      <PixelText size={14} color={COLORS.gold} style={{ textAlign: 'center' }}>
        SAIL TOGETHER
      </PixelText>
      <PixelText size={7} color={COLORS.dim} style={{ textAlign: 'center', marginBottom: 10 }}>
        Up to four phones on the same Wi-Fi. One phone hosts; the others join.
      </PixelText>

      <View style={styles.body}>
        {!available ? (
          <Panel style={styles.box}>
            <PixelText size={9} style={{ textAlign: 'center' }}>
              Co-op needs the installed Maharlika app. It is not available in Expo Go or the web version.
            </PixelText>
          </Panel>
        ) : mode === 'choose' ? (
          <View style={styles.row}>
            <Panel style={styles.box}>
              <PixelText size={11} color={COLORS.gold}>
                HOST
              </PixelText>
              <PixelText size={7} color={COLORS.text} shadow={false} style={{ marginVertical: 8 }}>
                Your phone runs the voyage. Your friends join you.
              </PixelText>
              <PixelButton label="HOST A GAME" onPress={host} />
            </Panel>
            <Panel style={styles.box}>
              <PixelText size={11} color={COLORS.gold}>
                JOIN
              </PixelText>
              <PixelText size={7} color={COLORS.text} shadow={false} style={{ marginVertical: 8 }}>
                Board a friend&apos;s balangay with the number on their screen.
              </PixelText>
              <PixelButton label="JOIN A GAME" onPress={openJoin} />
            </Panel>
          </View>
        ) : mode === 'host' ? (
          <View style={{ alignItems: 'center' }}>
            <PixelText size={8} color={COLORS.dim}>
              YOUR ISLAND NUMBER
            </PixelText>
            <PixelText size={28} color={COLORS.gold}>
              {last || '…'}
            </PixelText>
            <PixelText size={7} color={COLORS.dim} style={{ marginBottom: 8 }}>
              {ip ? `Friends on this Wi-Fi type ${last} · full address ${ip}` : 'Connect to Wi-Fi (or turn on your hotspot) to host.'}
            </PixelText>
            {lineup}
          </View>
        ) : (
          <View style={{ alignItems: 'center' }}>
            {aboard ? (
              <>
                <PixelText size={9} color={COLORS.gold} style={{ marginBottom: 8 }}>
                  ABOARD. WAITING FOR THE HOST TO SET SAIL…
                </PixelText>
                {lineup}
              </>
            ) : (
              <>
                <PixelText size={8} color={COLORS.dim} style={{ marginBottom: 6 }}>
                  {searching ? 'LOOKING FOR CREWS ON THIS WI-FI…' : found.length ? 'CREWS NEARBY' : 'NO CREWS FOUND YET'}
                </PixelText>
                <View style={[styles.row, { marginBottom: 12, flexWrap: 'wrap', justifyContent: 'center' }]}>
                  {found.map((f) => {
                    const def = HEROES.find((d) => d.id === f.hero);
                    return (
                      <Pressable key={f.address} disabled={!f.open} onPress={() => join(f.address)}>
                        <Panel color={f.open ? def?.color : COLORS.edge} style={[styles.found, !f.open && { opacity: 0.5 }]}>
                          <Sprite name={`heroes_${f.hero}_${t % 2}` as ImgKey} size={32} />
                          <View>
                            <PixelText size={8} color={def?.color}>
                              {`${def?.name.toUpperCase()}'S CREW`}
                            </PixelText>
                            <PixelText size={7} color={COLORS.dim}>
                              {f.open ? `${f.players}/${MAX_PLAYERS} · .${splitAddress(f.address)[1]}` : 'ALREADY SAILING'}
                            </PixelText>
                          </View>
                        </Panel>
                      </Pressable>
                    );
                  })}
                  {!searching && <PixelButton label="SEARCH AGAIN" onPress={search} size={8} color="#2c5a60" />}
                </View>
                <PixelText size={7} color={COLORS.dim} style={{ marginBottom: 4 }}>
                  OR TYPE THE HOST&apos;S ISLAND NUMBER
                </PixelText>
                <View style={styles.row}>
                  <PixelText size={14} color={COLORS.dim}>
                    {prefix}
                  </PixelText>
                  <TextInput
                    value={target}
                    onChangeText={setTarget}
                    keyboardType="numbers-and-punctuation"
                    placeholder="23"
                    placeholderTextColor={COLORS.dim}
                    maxLength={15}
                    style={styles.input}
                    onSubmitEditing={() => join()}
                  />
                  <PixelButton label="JOIN" onPress={() => join()} size={10} />
                </View>
              </>
            )}
          </View>
        )}
        {status && (
          <PixelText size={8} color="#ff8a7a" style={{ marginTop: 10, textAlign: 'center' }}>
            {status}
          </PixelText>
        )}
      </View>

      <View style={styles.footer}>
        <PixelButton
          label="BACK"
          color="#5a4a78"
          size={10}
          onPress={() => {
            if (mode === 'choose' || !available) onBack();
            else reset();
          }}
        />
        {mode === 'host' && (
          <PixelButton
            label={seats.filter(Boolean).length < 2 ? 'WAITING FOR CREW…' : 'SET SAIL TOGETHER'}
            onPress={start}
            color={seats.filter(Boolean).length < 2 ? COLORS.edge : COLORS.gold}
            style={{ marginLeft: 16 }}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg, paddingHorizontal: 24, paddingVertical: 14 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  box: { width: 240, alignItems: 'center', padding: 14 },
  lineup: { flexDirection: 'row', gap: 8 },
  seat: { width: 96, alignItems: 'center', paddingVertical: 8 },
  found: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  input: {
    minWidth: 90,
    fontFamily: 'PixelifySans_700Bold',
    fontSize: 22,
    color: COLORS.gold,
    borderBottomWidth: 3,
    borderColor: COLORS.border,
    paddingHorizontal: 6,
    paddingVertical: 2,
    textAlign: 'center',
  },
  footer: { flexDirection: 'row', justifyContent: 'center' },
});
