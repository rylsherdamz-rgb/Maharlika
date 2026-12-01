import { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { ImgKey } from '../assets';
import type { Run } from '../game/campaign';
import { HEROES, HeroId, Loadout } from '../game/data';
import { ClientLink, coopAvailable, findGames, FoundGame, HostLink, Link, localAddress, neighbours } from '../net/link';
import { MAX_PLAYERS } from '../net/protocol';
import { newRoomCode, relayTransport } from '../net/relay';
import { setRelay, useSave } from '../save';
import { C, Card, PrimaryButton, Screen, SecondaryButton, Tabs } from '../kit';
import { PixelText, Sprite, useTicker } from '../ui';

export interface CoopStart {
  loadouts: Loadout[];
  slot: number;
  link: Link;
}

type Where = 'home' | 'online';
type Mode = 'choose' | 'host' | 'join';

/** "192.168.1.23" -> ["192.168.1.", "23"]: players on the same Wi-Fi only need to share the last number. */
function splitAddress(ip: string | null): [string, string] {
  if (!ip) return ['', ''];
  const i = ip.lastIndexOf('.');
  return [ip.slice(0, i + 1), ip.slice(i + 1)];
}

/**
 * The co-op lobby. SA BAHAY: phones on the same Wi-Fi, no internet needed (installed app only).
 * ONLINE: anywhere, through the relay server, with a four-letter room code (works in Expo Go and
 * on the web too). The host runs the game; `run` is set only when this phone may host.
 */
export default function CoopScreen({ loadout, run, onStart, onBack }: { loadout: Loadout; run?: Run; onStart: (s: CoopStart) => void; onBack: () => void }) {
  const save = useSave();
  const [where, setWhere] = useState<Where>(coopAvailable() ? 'home' : 'online');
  const [mode, setMode] = useState<Mode>('choose');
  const [ip, setIp] = useState<string | null>(null);
  const [seats, setSeats] = useState<(HeroId | null)[]>([loadout.hero]);
  const [mySeat, setMySeat] = useState(0);
  const [status, setStatus] = useState<string | null>(null);
  const [target, setTarget] = useState('');
  const [room, setRoom] = useState('');
  const [server, setServer] = useState(save.relay);
  const [aboard, setAboard] = useState(false);
  const [found, setFound] = useState<FoundGame[]>([]);
  const [searching, setSearching] = useState(false);
  const linkRef = useRef<Link | null>(null);
  const handedOff = useRef(false);
  const stopSearch = useRef<(() => void) | null>(null);
  const t = useTicker(220);
  const canHost = !!run;

  useEffect(() => {
    localAddress().then(setIp);
    return () => {
      stopSearch.current?.();
      // leaving the lobby without starting closes the connection
      if (!handedOff.current) linkRef.current?.close();
    };
  }, []);

  const reset = () => {
    stopSearch.current?.();
    setSearching(false);
    linkRef.current?.close();
    linkRef.current = null;
    setSeats([loadout.hero]);
    setMySeat(0);
    setAboard(false);
    setRoom('');
    setMode('choose');
  };

  const transport = () => {
    if (where === 'home') return undefined;
    if (!server.trim()) {
      setStatus('Type the online server address first (ask whoever runs your relay).');
      return null;
    }
    setRelay(server);
    return relayTransport(server.trim());
  };

  const host = () => {
    const tcp = transport();
    if (tcp === null) return;
    const link = new HostLink(loadout);
    link.onLobby = setSeats;
    link.onError = (msg) => {
      setStatus(msg);
      reset();
    };
    const code = newRoomCode();
    if (tcp) {
      link.open(tcp, code);
      setRoom(code);
    } else link.open();
    linkRef.current = link;
    setStatus(null);
    setMode('host');
  };

  const start = () => {
    const link = linkRef.current;
    if (!(link instanceof HostLink) || link.players() < 2) return;
    handedOff.current = true;
    onStart({ loadouts: link.start(), slot: 0, link });
  };

  /** Knock on every address on this Wi-Fi and list the hosts that answer. */
  const search = () => {
    if (!ip) {
      setStatus("Connect to Wi-Fi first (or join the host phone's hotspot).");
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
    if (where === 'home') search();
  };

  const join = (picked?: string) => {
    const tcp = transport();
    if (tcp === null) return;
    let addr: string;
    if (where === 'online') {
      addr = (picked ?? target).trim().toUpperCase();
      if (!/^[A-Z]{4}$/.test(addr)) {
        setStatus('Type the four letters shown on the host phone.');
        return;
      }
    } else {
      const [prefix] = splitAddress(ip);
      addr = picked ?? (target.includes('.') ? target.trim() : prefix + target.trim());
      if (!/^\d+\.\d+\.\d+\.\d+$/.test(addr)) {
        setStatus('Type the number shown on the host phone.');
        return;
      }
    }
    stopSearch.current?.();
    setSearching(false);
    const link = new ClientLink();
    link.onLobby = (s, seat) => {
      setSeats(s);
      setMySeat(seat);
      setStatus(null);
    };
    link.onStart = (slot) => {
      handedOff.current = true;
      onStart({ loadouts: [], slot, link });
    };
    link.onClose = (reason) => {
      setStatus(reason);
      reset();
      setMode('join');
    };
    link.join(addr, loadout, tcp);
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
          <Card key={i} selected={i === mySeat && !!def} style={styles.seat}>
            {def ? <Sprite name={`heroes_${def.id}_${t % 2}` as ImgKey} size={40} /> : <View style={{ width: 40, height: 40 }} />}
            <PixelText size={7} color={def ? def.color : C.dim}>
              {def ? `${i === mySeat ? 'IKAW' : `P${i + 1}`} · ${def.name.toUpperCase()}` : 'OPEN'}
            </PixelText>
          </Card>
        );
      })}
    </View>
  );
  const crew = seats.filter(Boolean).length;
  const homeOk = coopAvailable();

  const body =
    mode === 'choose' && where === 'home' && !homeOk ? (
      <PixelText size={9} style={styles.note}>
        Playing on the same Wi-Fi needs the installed Maharlika app. It is not available in Expo Go or on the web. Try ONLINE instead.
      </PixelText>
    ) : mode === 'choose' ? (
      <View style={{ alignItems: 'center', gap: 14 }}>
        <PixelText size={9} color={C.dim} style={styles.note}>
          {where === 'home'
            ? 'Up to four phones on the same Wi-Fi or hotspot. No internet needed.'
            : 'Up to four players anywhere, joined by a four-letter room code.'}
        </PixelText>
        {where === 'online' && (
          <View style={styles.row}>
            <PixelText size={8} color={C.dim}>
              SERVER
            </PixelText>
            <TextInput value={server} onChangeText={setServer} placeholder="wss://your-relay.example.com" placeholderTextColor={C.dim} autoCapitalize="none" autoCorrect={false} style={[styles.input, { minWidth: 280, fontSize: 13 }]} />
          </View>
        )}
        {!canHost && (
          <PixelText size={8} color={C.dim} style={styles.note}>
            To host, choose a mode from MAGLARO first.
          </PixelText>
        )}
      </View>
    ) : mode === 'host' ? (
      <View style={{ alignItems: 'center' }}>
        <PixelText size={8} color={C.dim}>
          {room ? 'ROOM CODE' : 'YOUR ISLAND NUMBER'}
        </PixelText>
        <PixelText size={28} color={C.gold}>
          {room || last || 'HOTSPOT'}
        </PixelText>
        <PixelText size={7} color={C.dim} style={[styles.note, { marginBottom: 10 }]}>
          {room
            ? 'Friends tap ONLINE, JOIN, and type these letters.'
            : ip
              ? `Friends on this Wi-Fi or hotspot will see your crew, or can type ${last}.`
              : 'If this phone is the hotspot, friends connected to it will find your crew.'}
        </PixelText>
        {lineup}
      </View>
    ) : (
      <View style={{ alignItems: 'center' }}>
        {aboard ? (
          <>
            <PixelText size={9} color={C.gold} style={{ marginBottom: 10 }}>
              ABOARD. WAITING FOR THE HOST TO SET SAIL…
            </PixelText>
            {lineup}
          </>
        ) : where === 'online' ? (
          <>
            <PixelText size={8} color={C.dim} style={{ marginBottom: 6 }}>
              THE HOST&apos;S ROOM CODE
            </PixelText>
            <View style={styles.row}>
              <TextInput value={target} onChangeText={(v) => setTarget(v.toUpperCase())} autoCapitalize="characters" autoCorrect={false} placeholder="ABCD" placeholderTextColor={C.dim} maxLength={4} style={styles.input} onSubmitEditing={() => join()} />
              <SecondaryButton label="JOIN" onPress={() => join()} />
            </View>
          </>
        ) : (
          <>
            <PixelText size={8} color={C.dim} style={{ marginBottom: 6 }}>
              {searching ? 'LOOKING FOR CREWS ON THIS WI-FI…' : found.length ? 'CREWS NEARBY' : 'NO CREWS FOUND YET'}
            </PixelText>
            <View style={[styles.row, { marginBottom: 12, flexWrap: 'wrap', justifyContent: 'center' }]}>
              {found.map((f) => {
                const def = HEROES.find((d) => d.id === f.hero);
                return (
                  <Card key={f.address} locked={!f.open} onPress={f.open ? () => join(f.address) : undefined} style={styles.found}>
                    <Sprite name={`heroes_${f.hero}_${t % 2}` as ImgKey} size={32} />
                    <PixelText size={8} color={def?.color}>
                      {`${def?.name.toUpperCase()}'S CREW`}
                    </PixelText>
                    <PixelText size={7} color={C.dim}>
                      {f.open ? `${f.players}/${MAX_PLAYERS} aboard` : 'ALREADY SAILING'}
                    </PixelText>
                  </Card>
                );
              })}
              {!searching && <SecondaryButton label="SEARCH AGAIN" onPress={search} size={8} />}
            </View>
            <PixelText size={7} color={C.dim} style={{ marginBottom: 4 }}>
              OR TYPE THE HOST&apos;S ISLAND NUMBER
            </PixelText>
            <View style={styles.row}>
              <PixelText size={14} color={C.dim}>
                {prefix}
              </PixelText>
              <TextInput value={target} onChangeText={setTarget} keyboardType="numbers-and-punctuation" placeholder="23" placeholderTextColor={C.dim} maxLength={15} style={styles.input} onSubmitEditing={() => join()} />
              <SecondaryButton label="JOIN" onPress={() => join()} />
            </View>
          </>
        )}
      </View>
    );

  return (
    <Screen
      bg="screen_pier_bg"
      title="SAMAHAN"
      shade={0.45}
      onBack={() => {
        if (mode === 'choose') onBack();
        else reset();
      }}
      right={
        mode === 'choose' ? (
          <Tabs
            items={[
              ['home', 'SA BAHAY · WI-FI'],
              ['online', 'ONLINE'],
            ]}
            value={where}
            onChange={(v) => {
              setWhere(v);
              setStatus(null);
            }}
          />
        ) : undefined
      }
      left={mode === 'choose' && (where === 'online' || homeOk) ? <SecondaryButton label="JOIN A GAME" tone="teal" onPress={openJoin} /> : undefined}
      primary={
        mode === 'choose' && canHost && (where === 'online' || homeOk) ? (
          <PrimaryButton label="HOST A GAME" onPress={host} />
        ) : mode === 'host' ? (
          <PrimaryButton label={crew < 2 ? 'WAITING FOR CREW…' : 'SET SAIL TOGETHER'} disabled={crew < 2} onPress={start} />
        ) : undefined
      }
    >
      <View style={styles.body}>
        {body}
        {status && (
          <PixelText size={8} color={C.red} style={[styles.note, { marginTop: 10 }]}>
            {status}
          </PixelText>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  note: { textAlign: 'center', maxWidth: 520 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  lineup: { flexDirection: 'row', gap: 8 },
  seat: { width: 96, paddingVertical: 8 },
  found: { minWidth: 120 },
  input: {
    minWidth: 90,
    fontFamily: 'PixelifySans_700Bold',
    fontSize: 22,
    color: C.gold,
    borderBottomWidth: 3,
    borderColor: C.line,
    paddingHorizontal: 6,
    paddingVertical: 2,
    textAlign: 'center',
  },
});
