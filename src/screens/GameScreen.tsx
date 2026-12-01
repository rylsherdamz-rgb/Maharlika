import { useEffect, useRef, useState } from 'react';
import { GestureResponderEvent, Image, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IMG, ImgKey } from '../assets';
import { initAudio, isMuted, playMusic, playSound, setMuted } from '../audio';
import { landBossFrame, landBossGuard, SALT_R } from '../game/bosses';
import type { Run } from '../game/campaign';
import { BISA, BoonId, BOONS, ENEMIES, EnemyType, ForgeId, FORGES, LIGHT_MAX, Loadout, ULT_MAX, WeaponId, weaponName, WEAPONS } from '../game/data';
import {
  advanceDialog,
  ARRIVE_TIME,
  Boss,
  bossSink,
  chooseBoon,
  COMBO_TIERS,
  COMBO_TIME,
  comboTier,
  currentStop,
  Enemy,
  Game,
  Hazard,
  Hero,
  Input,
  isWater,
  LAMON_MAX,
  LAMON_STEP,
  LEVEL_MAX,
  Mark,
  newGame,
  objective,
  playerLeft,
  REVIVE_TIME,
  ROOM_H,
  ROOM_W,
  SoundId,
  stageLabel,
  skipDialog,
  standing,
  TRAVEL_TIME,
  update,
  xpToNext,
} from '../game/engine';
import { getSave, greetingFor, markRemark, setMutedSave } from '../save';
import type { Link } from '../net/link';
import { TICK_MS } from '../net/protocol';
import { blendGame, decodeGame, encodeGame } from '../net/snapshot';
import { BaybayinText, COLORS, Panel, PixelButton, PixelText, Sprite } from '../ui';
import { castLook, dashTrail, DODGE_STYLE, DODGE_TIME } from '../heroStyle';
import { RunStats } from './ResultScreen';

type Control = 'stick' | 'attack' | 'skill' | 'dodge' | 'ult' | 'pause';
const STICK_R = 44;
const SEA = '#0c2c3e';
/** Trail positions (newest first) where the Bakunawa's coils break the water; the last is its tail. */
const BOSS_COILS = [7, 13, 19, 25, 31];
const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);
/** Which pose a hero is in this frame: roll, hurt, attack, walk or idle. */
function heroPose(h: Hero, time: number) {
  if (h.down) return 'hurt_0';
  if (h.dash > 0) {
    // each hero's own way out: a tumble, a running dash, or a step held still as they blink
    const style = DODGE_STYLE[h.def.id];
    if (style === 'dash') return `walk_${Math.floor(h.walk * 16) % 4}`;
    if (style === 'blink') return 'idle_0';
    return `roll_${Math.min(3, Math.max(0, Math.floor(((DODGE_TIME - h.dash) / DODGE_TIME) * 4)))}`;
  }
  if (h.sinceHit < 0.25) return 'hurt_0';
  if (h.cast > 0) return castLook(h, time).pose; // each hero holds their own casting pose
  if (h.atkAnim > 0) return h.atkAnim > 0.08 ? 'attack_1' : 'attack_0';
  if (h.moving) return `walk_${Math.floor(h.walk * 10) % 4}`;
  return `idle_${Math.floor(time * 2) % 2}`;
}
/** Frames in each effect's sprite strip. */
const FX_FRAMES = { dust: 3, hit: 2, poof: 3, sparkle: 2, heal: 2 } as const;
/** Creatures that fire: they swell and glow a beat before each shot, so it can be dodged. */
const SHOOTERS: EnemyType[] = ['tikbalang', 'kapre', 'santelmo', 'nuno', 'siyokoy'];

/** A row of diamond beads: filled up to `value`, empty up to `max`. */
function Pips({ value, max, full, empty }: { value: number; max: number; full: ImgKey; empty: ImgKey }) {
  return (
    <View style={styles.pips}>
      {Array.from({ length: max }, (_, i) => (
        <Sprite key={i} name={i < value ? full : empty} size={12} />
      ))}
    </View>
  );
}

/** A teammate's portrait and health under the HUD. */
function Teammate({ p }: { p: Hero }) {
  return (
    <View style={[styles.mate, { opacity: p.gone ? 0.35 : 1 }]}>
      <Image source={IMG[`portraits_${p.def.id}` as ImgKey]} fadeDuration={0} style={[styles.matePortrait, { borderColor: p.def.color }]} />
      <PixelText size={7} color={p.down ? '#ff8a7a' : COLORS.text}>
        {p.gone ? 'LEFT' : p.down ? 'DOWN' : `${p.hp}/${p.maxHp}`}
      </PixelText>
    </View>
  );
}

/**
 * One run. Solo, or co-op: the host phone (`link.role === 'host'`) simulates and streams the world,
 * a joining phone (`'client'`) only draws what the host sends and sends back its controls.
 */
/** How long a dropped pickup takes to pop out and land. */
const POP_TIME = 0.35;

/** The sprite of a weapon, plain or forged. */
function weaponSprite(w: WeaponId, forge?: ForgeId) {
  return forge ? `weapons_${w}_${forge}` : `weapons_${w}`;
}

/** A #rrggbb colour at the given opacity. */
function rgba(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

/**
 * The air of each place: a few motes that move on their own. Every one is a pure function of the
 * clock and its index, so nothing is stored, nothing is synced in co-op, and every player sees the
 * same night. Kinds: fireflies wander and pulse; ash falls; embers and mist rise; spray drifts.
 */
type Mote = { kind: 'firefly' | 'ash' | 'ember' | 'mist' | 'spray' | 'dust'; color: string; n: number };
const AIR: Record<string, Mote[]> = {
  port: [{ kind: 'ember', color: '#ffba48', n: 8 }],
  taal: [{ kind: 'ash', color: '#b8b0a8', n: 18 }, { kind: 'ember', color: '#ff7a3a', n: 8 }],
  apayao: [{ kind: 'mist', color: '#cfeaf0', n: 10 }, { kind: 'firefly', color: '#d8ff8a', n: 10 }],
  sulu: [{ kind: 'spray', color: '#ffffff', n: 14 }],
  shore: [{ kind: 'ember', color: '#ff5a48', n: 16 }, { kind: 'spray', color: '#ffd0c8', n: 8 }],
  cave: [{ kind: 'dust', color: '#e8d8b0', n: 12 }],
  kasamaan: [{ kind: 'ember', color: '#ff4c38', n: 18 }, { kind: 'ash', color: '#4a3a40', n: 10 }],
  palawan: [{ kind: 'firefly', color: '#b8fff0', n: 12 }],
};
const DEFAULT_AIR: Mote[] = [{ kind: 'firefly', color: '#e8ff8a', n: 12 }];
const hash = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const wrap = (v: number, m: number) => ((v % m) + m) % m;

function ambient(room: string, t: number, s: number) {
  // 'taal_b' -> 'taal', 'c6_3' -> 'c6' (a campaign chapter wears its region's air)
  const theme = room === 'cave' ? 'cave' : room.replace(/_[a-z0-9]+$/, '');
  const chapterTheme: Record<string, string> = { c1: 'pulo1', c2: 'pulo2', c3: 'pulo3', c4: 'pulo4', c5: 'shore', c6: 'apayao', c7: 'kasamaan' };
  const air = AIR[chapterTheme[theme] ?? theme] ?? DEFAULT_AIR;
  const nodes: React.ReactNode[] = [];
  air.forEach((m, mi) => {
    for (let i = 0; i < m.n; i++) {
      const a = hash(i, mi);
      const b = hash(i, mi + 7);
      const c = hash(i, mi + 13);
      let x = a * ROOM_W;
      let y = b * ROOM_H;
      let size = 1.5;
      let alpha = 0.7;
      switch (m.kind) {
        case 'firefly': // wanders in slow loops and pulses
          x += Math.sin(t * (0.3 + c * 0.4) + i) * 18;
          y += Math.cos(t * (0.25 + a * 0.4) + i * 2) * 12;
          alpha = 0.25 + 0.75 * Math.max(0, Math.sin(t * (1.5 + c) + i * 3));
          size = 1.6;
          break;
        case 'ash': // falls slowly, drifting sideways
          y = wrap(y + t * (10 + c * 8), ROOM_H);
          x = wrap(x + Math.sin(t + i) * 6 + t * 4, ROOM_W);
          alpha = 0.55;
          size = 1.2;
          break;
        case 'ember': // rises, flickers and fades near the top
          y = wrap(y - t * (12 + c * 14), ROOM_H);
          x += Math.sin(t * 2 + i) * 4;
          alpha = (y / ROOM_H) * (0.5 + 0.5 * Math.sin(t * 9 + i));
          size = 1.3;
          break;
        case 'mist': // big soft patches drifting along the river
          x = wrap(x + t * (4 + c * 3), ROOM_W + 40) - 20;
          size = 14 + c * 10;
          alpha = 0.06 + 0.04 * Math.sin(t * 0.5 + i);
          break;
        case 'spray': // flecks blown in off the sea
          x = wrap(x + t * (22 + c * 14), ROOM_W);
          y += Math.sin(t * 3 + i) * 3;
          alpha = 0.35 + 0.35 * Math.sin(t * 5 + i);
          size = 1.1;
          break;
        case 'dust': // motes turning in the lantern light
          x += Math.sin(t * 0.4 + i) * 10;
          y = wrap(y + Math.cos(t * 0.3 + i) * 8 + t * 2, ROOM_H);
          alpha = 0.2 + 0.25 * Math.sin(t + i);
          size = 1;
          break;
      }
      const z = size * s;
      nodes.push(
        <View
          key={`air${mi}_${i}`}
          pointerEvents="none"
          style={{ position: 'absolute', left: x * s - z / 2, top: y * s - z / 2, width: z, height: z, borderRadius: m.kind === 'mist' || m.kind === 'firefly' ? z : 0, backgroundColor: m.color, opacity: Math.max(0, alpha) }}
        />,
      );
    }
  });
  return nodes;
}

/** easeOutBack: overshoots a little past 1, then settles. For things that land. */
const easeBack = (k: number) => {
  const c = 1.9;
  const x = Math.max(0, Math.min(1, k)) - 1;
  return 1 + (c + 1) * x * x * x + c * x * x;
};

/**
 * The title drop. An island's name falls in letter by letter and lands with a bounce, its Baybayin
 * settles above it, a gold rule wipes out from the middle, and the line beneath types itself in.
 * Short calls (ALON 2/3) punch in instead. Everything lifts away in the last 0.4 s.
 */
function TitleDrop({ banner, age, width, top }: { banner: NonNullable<Game['banner']>; age: number; width: number; top: number }) {
  const out = Math.min(1, banner.t / 0.4);
  const exit = { opacity: out, transform: [{ translateY: -(1 - out) * 12 }] };
  if (!banner.baybayin) {
    const k = easeBack(age / 0.25);
    return (
      <View pointerEvents="none" style={[styles.banner, { top }, exit]}>
        <View style={{ transform: [{ scale: 1.8 - 0.8 * k }], opacity: Math.min(1, age / 0.1) }}>
          <PixelText size={16} color={COLORS.gold}>
            {banner.text}
          </PixelText>
        </View>
        {banner.sub && (
          <PixelText size={9} color={COLORS.text} style={{ marginTop: 4, maxWidth: width * 0.6, textAlign: 'center', opacity: Math.min(1, age / 0.4) }}>
            {banner.sub}
          </PixelText>
        )}
      </View>
    );
  }
  const letters = [...banner.text];
  const STAGGER = 0.045;
  const FALL = 0.32;
  const landed = letters.length * STAGGER + FALL; // when the last letter is down
  const glyph = Math.min(1, Math.max(0, (age - landed * 0.6) / 0.35));
  const rule = easeBack((age - landed) / 0.3);
  const typed = banner.sub ? banner.sub.slice(0, Math.max(0, Math.floor((age - landed - 0.15) * 45))) : '';
  return (
    <View pointerEvents="none" style={[styles.banner, { top }, exit]}>
      <View style={{ opacity: glyph, transform: [{ scale: 1.4 - 0.4 * glyph }] }}>
        <BaybayinText size={18} color={COLORS.light}>
          {banner.baybayin}
        </BaybayinText>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {letters.map((ch, i) => {
          const k = (age - i * STAGGER) / FALL;
          return (
            <View key={i} style={{ opacity: Math.min(1, Math.max(0, k * 3)), transform: [{ translateY: -46 * (1 - easeBack(k)) }] }}>
              <PixelText size={16} color={COLORS.gold}>
                {ch === ' ' ? '\u00a0' : ch}
              </PixelText>
            </View>
          );
        })}
      </View>
      <View style={{ height: 2, marginTop: 3, width: Math.max(0, Math.min(1.1, rule)) * Math.min(width * 0.5, letters.length * 14), backgroundColor: COLORS.gold, opacity: 0.85 }} />
      {banner.sub && (
        // the whole line is laid out unseen, so it keeps its place; the typed part is drawn over it
        <View style={{ marginTop: 4, maxWidth: width * 0.6 }}>
          <PixelText size={9} color={COLORS.text} style={{ opacity: 0, textAlign: 'left' }}>
            {banner.sub}
          </PixelText>
          <PixelText size={9} color={COLORS.text} style={{ position: 'absolute', left: 0, top: 0, right: 0, textAlign: 'left' }}>
            {typed}
          </PixelText>
        </View>
      )}
    </View>
  );
}

export default function GameScreen({
  loadouts,
  run,
  slot = 0,
  link,
  onEnd,
  onQuit,
}: {
  loadouts: Loadout[];
  run: Run;
  slot?: number;
  link?: Link;
  onEnd: (s: RunStats) => void;
  onQuit: () => void;
}) {
  const { width: W, height: H } = useWindowDimensions();
  // the world fills the screen; controls and HUD stay clear of notches and the on-screen nav buttons
  const safe = useSafeAreaInsets();
  const gameRef = useRef<Game>(null as unknown as Game);
  const remarkRef = useRef<string | null>(null);
  // when the banner now showing first appeared (wall clock), so its title can drop in from the start
  const bannerSeen = useRef<{ key: string; at: number } | null>(null);
  if (!gameRef.current) {
    // a voyage carries its story: Haliya's greeting from earlier runs, and the islands' people
    const voyage = run.mode === 'voyage' && link?.role !== 'client';
    const hello = voyage ? greetingFor(loadouts.map((l) => l.hero)) : null;
    remarkRef.current = hello?.remark ?? null;
    gameRef.current = newGame(loadouts, run, getSave().hirap, getSave().mahirap ? getSave().vows : [], hello ? { greeting: hello.lines, scenes: true } : {});
  }
  useEffect(() => {
    if (remarkRef.current) markRemark(remarkRef.current);
  }, []);
  const coop = !!link;
  const [lost, setLost] = useState<string | null>(null);
  // a joiner keeps the previous snapshot to blend toward the newest one
  const prevRef = useRef<Game | null>(null);
  const recvAt = useRef(0);
  const input = useRef<Input>({ mx: 0, my: 0, attack: false, skill: false, dodge: false, ult: false }).current;
  const keys = useRef({ mx: 0, my: 0, attack: false }).current;
  const touches = useRef(new Map<number, Control>()).current;
  const [stick, setStick] = useState<{ ox: number; oy: number; kx: number; ky: number } | null>(null);
  const [paused, setPaused] = useState(false);
  const [muted, setMutedState] = useState(isMuted());
  const pausedRef = useRef(false);
  const [, setFrame] = useState(0);
  const endRef = useRef({ onEnd, done: false });
  endRef.current.onEnd = onEnd;

  // controls layout (screen space)
  const RX = W - safe.right;
  const BY = H - safe.bottom;
  const attackBtn = { x: RX - 80, y: BY - 80, r: 48 };
  const dodgeBtn = { x: RX - 178, y: BY - 50, r: 30 };
  const skillBtn = { x: RX - 66, y: BY - 182, r: 34 };
  const ultBtn = { x: RX - 172, y: BY - 142, r: 30 };
  const pauseBtn = { x: RX - 28, y: safe.top + 26, r: 22 };

  const setPause = (p: boolean) => {
    pausedRef.current = p;
    setPaused(p);
    if (p) {
      touches.clear();
      input.attack = false;
      input.mx = input.my = 0;
      setStick(null);
    }
  };

  // ------------------------------------------------------------ game loop
  useEffect(() => {
    initAudio();
    let raf = 0;
    let last = Date.now();
    let lastNet = 0;
    let outbox: SoundId[] = []; // sounds the joiners have not heard yet
    if (link?.role === 'host') {
      link.bind({
        onChoose: (who, id) => chooseBoon(gameRef.current, who, id),
        onAdvance: () => advanceDialog(gameRef.current),
        onLeft: (who) => playerLeft(gameRef.current, who),
        // losing the online server drops every joiner (onLeft above); the host plays on alone
        onError: () => {},
      });
    } else if (link?.role === 'client') {
      link.bind({
        onState: (state) => {
          const next = decodeGame(state);
          for (const id of next.sounds) playSound(id);
          next.sounds = [];
          prevRef.current = blendGame(prevRef.current, gameRef.current, (Date.now() - recvAt.current) / TICK_MS);
          recvAt.current = Date.now();
          gameRef.current = next;
        },
        onClose: (reason) => {
          if (!endRef.current.done) setLost(reason);
        },
      });
    }
    const loop = () => {
      const now = Date.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = gameRef.current;
      const frameInput = { ...input, mx: input.mx + keys.mx, my: input.my + keys.my, attack: input.attack || keys.attack };
      if (link?.role === 'client') {
        link.input(frameInput);
        input.skill = input.dodge = input.ult = false;
        if (now - lastNet >= TICK_MS) {
          lastNet = now;
          link.flush();
        }
      } else if (!pausedRef.current || coop) {
        // the world only stops for a pause when nobody else is playing
        const inputs = link?.role === 'host' ? link.takeInputs() : [];
        inputs[slot] = frameInput;
        update(g, inputs, dt);
        input.skill = frameInput.skill;
        input.dodge = frameInput.dodge;
        input.ult = frameInput.ult;
        for (const id of g.sounds) playSound(id);
        if (link?.role === 'host') {
          outbox.push(...g.sounds);
          if (now - lastNet >= TICK_MS) {
            lastNet = now;
            link.sendState(encodeGame(g, outbox));
            outbox = [];
          }
        }
        g.sounds.length = 0;
      }
      // the islands' tune, the cave's in the dark, war drums for a great spirit, silence once the run is decided
      const boss = g.enemies.find((e) => (e.boss || e.lb) && e.hp > 0);
      playMusic(g.result ? null : boss ? (boss.type === 'bakunawa' ? 'bakunawa' : 'boss') : g.room === 'shore' ? null : g.cave || g.room.startsWith('c7_') ? 'cave' : g.room.startsWith('c6_') ? 'apayao' : 'islands');
      if (g.result && !endRef.current.done) {
        endRef.current.done = true;
        const me = g.heroes[slot] ?? g.heroes[0];
        setTimeout(
          () =>
            endRef.current.onEnd({
              hero: me.def.id,
              victory: g.result === 'victory',
              stage: stageLabel(g),
              kills: g.kills,
              coins: g.coins,
              time: g.time,
              boons: [...me.boons],
              coop,
              run: g.run,
              hurts: g.hurts,
              players: g.heroes.length,
              wave: g.wave,
              level: me.lv,
              caves: g.caves,
              combo: g.combo.best,
              difficulty: g.diff.id,
              vows: g.vows.length,
              relics: g.relics.length,
              crew: g.heroes.map((p) => p.def.id),
              mutya: [...g.relics],
            }),
          g.result === 'victory' ? 1200 : 900,
        );
      }
      setFrame((f) => (f + 1) % 1000000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      playMusic(null);
      link?.close();
    };
  }, []);

  /** Dialogue and blessings go to the host when this phone is only a joiner. */
  // dialogue types out; a tap finishes the line, the next tap moves on
  const typing = useRef({ key: '', start: 0 });
  const TYPE_CPS = 45;
  const lineKey = (g: Game) => (g.dialog ? `${g.dialog.lines[0]?.text.length}:${g.dialog.lines.length}:${g.dialog.i}` : '');
  const typedChars = (g: Game) => {
    const k = lineKey(g);
    if (typing.current.key !== k) typing.current = { key: k, start: Date.now() };
    return Math.floor(((Date.now() - typing.current.start) / 1000) * TYPE_CPS);
  };
  const advance = () => {
    const g = gameRef.current;
    const line = g.dialog?.lines[g.dialog.i];
    if (line && typedChars(g) < line.text.length) {
      typing.current.start = 0; // finish the line at once
      return;
    }
    if (link?.role === 'client') link.advance();
    else advanceDialog(g);
  };
  /** Laktawan: skip the conversation (the host or a lone player only). */
  const skip = () => {
    if (link?.role !== 'client') skipDialog(gameRef.current);
  };
  const choose = (id: BoonId) => {
    if (link?.role === 'client') link.choose(id);
    else chooseBoon(gameRef.current, slot, id);
  };
  const me = () => gameRef.current.heroes[slot] ?? gameRef.current.heroes[0];

  // ------------------------------------------------------------ keyboard (web build)
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const down = new Set<string>();
    const sync = () => {
      keys.mx = (down.has('d') || down.has('arrowright') ? 1 : 0) - (down.has('a') || down.has('arrowleft') ? 1 : 0);
      keys.my = (down.has('s') || down.has('arrowdown') ? 1 : 0) - (down.has('w') || down.has('arrowup') ? 1 : 0);
      keys.attack = down.has('j') || down.has(' ');
    };
    const kd = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const g = gameRef.current;
      if (!down.has(k) && !pausedRef.current) {
        if (g.dialog && k === 'escape') {
          skip();
          down.add(k);
          return;
        }
        if (g.dialog && (k === ' ' || k === 'enter' || k === 'j')) {
          advance();
          down.add(k);
          return;
        }
        const offer = me().choice;
        if (offer && ['1', '2', '3'].includes(k)) {
          const id = offer[Number(k) - 1];
          if (id) choose(id);
        }
        if (k === 'k') input.skill = true;
        if (k === 'u' || k === 'i') input.ult = true;
        if (k === 'shift' || k === 'l') input.dodge = true;
      }
      if (!down.has(k) && (k === 'escape' || k === 'p')) setPause(!pausedRef.current);
      down.add(k);
      sync();
    };
    const ku = (e: KeyboardEvent) => {
      down.delete(e.key.toLowerCase());
      sync();
    };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    };
  }, []);

  // ------------------------------------------------------------ multi-touch
  const hit = (b: { x: number; y: number; r: number }, x: number, y: number) => Math.hypot(x - b.x, y - b.y) < b.r + 10;

  const onTouchStart = (e: GestureResponderEvent) => {
    const g = gameRef.current;
    if (pausedRef.current || me().choice) return;
    if (g.dialog) {
      const t = e.nativeEvent.changedTouches[0];
      if (t && link?.role !== 'client' && t.pageX > W - 150 - safe.right && t.pageY < 70 + safe.top) skip();
      else advance();
      return;
    }
    for (const t of e.nativeEvent.changedTouches) {
      const { pageX: x, pageY: y } = t;
      const id = Number(t.identifier);
      let c: Control | null = null;
      if (hit(pauseBtn, x, y)) c = 'pause';
      else if (hit(attackBtn, x, y)) c = 'attack';
      else if (hit(skillBtn, x, y)) c = 'skill';
      else if (hit(ultBtn, x, y)) c = 'ult';
      else if (hit(dodgeBtn, x, y)) c = 'dodge';
      else if (x < W * 0.5 && ![...touches.values()].includes('stick')) c = 'stick';
      if (!c) continue;
      touches.set(id, c);
      if (c === 'attack') input.attack = true;
      if (c === 'skill') input.skill = true;
      if (c === 'ult') input.ult = true;
      if (c === 'dodge') input.dodge = true;
      if (c === 'pause') setPause(true);
      if (c === 'stick') setStick({ ox: x, oy: y, kx: x, ky: y });
    }
  };

  const onTouchMove = (e: GestureResponderEvent) => {
    for (const t of e.nativeEvent.changedTouches) {
      if (touches.get(Number(t.identifier)) !== 'stick') continue;
      setStick((s) => {
        if (!s) return s;
        let dx = t.pageX - s.ox;
        let dy = t.pageY - s.oy;
        const d = Math.hypot(dx, dy);
        if (d > STICK_R) {
          dx = (dx / d) * STICK_R;
          dy = (dy / d) * STICK_R;
        }
        input.mx = dx / STICK_R;
        input.my = dy / STICK_R;
        return { ...s, kx: s.ox + dx, ky: s.oy + dy };
      });
    }
  };

  const onTouchEnd = (e: GestureResponderEvent) => {
    for (const t of e.nativeEvent.changedTouches) {
      const id = Number(t.identifier);
      const c = touches.get(id);
      touches.delete(id);
      if (c === 'attack') input.attack = false;
      if (c === 'stick') {
        input.mx = input.my = 0;
        setStick(null);
      }
    }
  };

  // ------------------------------------------------------------ render
  const g = link?.role === 'client' ? blendGame(prevRef.current, gameRef.current, (Date.now() - recvAt.current) / TICK_MS) : gameRef.current;
  const bannerKey = g.banner ? `${g.stage}:${g.banner.text}:${g.banner.sub ?? ''}` : '';
  if (bannerKey && bannerSeen.current?.key !== bannerKey) bannerSeen.current = { key: bannerKey, at: Date.now() };
  const bannerAge = bannerKey ? (Date.now() - bannerSeen.current!.at) / 1000 : 0;
  const h = g.heroes[slot] ?? g.heroes[0];
  const s = Math.min(W / ROOM_W, H / ROOM_H);
  // trauma shake: squared so small knocks barely move and big ones punch, swayed by smooth sines
  // (not a fresh random each frame, which buzzes), on the wall clock so it carries through hit-stop
  const trauma = Math.min(1, g.shake / 0.6);
  const shakeAmt = trauma * trauma * 10 * s * getSave().shake;
  const st = Date.now() / 1000;
  const ox = (W - ROOM_W * s) / 2 + shakeAmt * (0.6 * Math.sin(st * 47) + 0.4 * Math.sin(st * 83));
  const oy = (H - ROOM_H * s) / 2 + shakeAmt * (0.6 * Math.sin(st * 59 + 1) + 0.4 * Math.sin(st * 97 + 2));
  const anim = Math.floor(g.time * 5) % 2;
  // a blinking effect, on/off at `hz`; with flashing set LOW it holds steady on instead, so what it
  // shows (poisoned, unhurtable, about to strike) still reads but nothing strobes
  const calm = getSave().flashing === 0;
  const strobe = (hz: number) => calm || Math.floor(g.time * hz) % 2 === 0;

  const img = (key: string, x: number, y: number, w: number, hgt: number, extra?: object, k?: string | number) => (
    <Image
      key={k ?? key}
      source={IMG[key as ImgKey]}
      fadeDuration={0}
      resizeMode="stretch"
      style={[{ position: 'absolute', left: (x - w / 2) * s, top: (y - hgt / 2) * s, width: w * s, height: hgt * s }, extra]}
    />
  );
  const sprite = (key: string, x: number, y: number, size: number, extra?: object, k?: string | number) => img(key, x, y, size, size, extra, k);
  const shadow = (x: number, y: number, w: number, k: string) => (
    <View
      key={k}
      style={{ position: 'absolute', left: (x - w / 2) * s, top: (y - 1.5) * s, width: w * s, height: 3 * s, borderRadius: 2 * s, backgroundColor: 'rgba(0,0,0,0.35)' }}
    />
  );

  const layers: { y: number; node: React.ReactNode[] }[] = [];
  // heroes, their weapons and blade effects; teammates wear their player number
  const tr = g.travel;
  const trK = tr ? Math.min(1, tr.t / TRAVEL_TIME[tr.kind]) : 0;
  for (const p of g.heroes) {
    if (p.gone) continue;
    // swallowed by the Berberoka: the hero is inside it (its swollen frame shows them), not drawn
    if (g.enemies.some((e) => e.lb?.held === p.slot)) continue;
    // aboard the balangay, or through the portal
    if (tr && !p.down && trK > (tr.kind === 'sail' ? 0.2 : 0.45)) continue;
    const k = `h${p.slot}`;
    const weapon = WEAPONS[p.weapon];
    const pose = heroPose(p, g.time);
    const blink = p.invuln > 0 && p.dash <= 0 && (calm ? true : Math.floor(g.time * 20) % 2 === 0);
    const nodes: React.ReactNode[] = [shadow(p.x, p.y + 8, 10, `${k}s`)];
    if (p.down) {
      // fallen: lying on the sand, a ring fills while a teammate helps them up
      nodes.push(sprite(`heroes_${p.def.id}_hurt_0`, p.x, p.y + 4, 16, { transform: [{ rotate: '90deg' }], opacity: 0.6 }, `${k}b`));
      nodes.push(
        <View key={`${k}r`} style={{ position: 'absolute', left: (p.x - 9) * s, top: (p.y - 14) * s, width: 18 * s, height: 3 * s, backgroundColor: 'rgba(8,18,24,0.8)' }}>
          <View style={{ width: `${(p.revive / REVIVE_TIME) * 100}%`, height: '100%', backgroundColor: COLORS.gold }} />
        </View>,
      );
    } else {
      const deg = (p.aim * 180) / Math.PI;
      const reach = weapon.melee ? 7 : 5;
      if (p.shield > 0) {
        // the kalasag: a ring of light
        nodes.push(
          <View key={`${k}sh`} style={{ position: 'absolute', left: (p.x - 12) * s, top: (p.y - 10) * s, width: 24 * s, height: 24 * s, borderRadius: 12 * s, borderWidth: 1.5 * s, borderColor: 'rgba(130,238,214,0.85)', backgroundColor: 'rgba(130,238,214,0.12)' }} />,
        );
      }
      if (p.spirit > 0) {
        const a = g.time * 3;
        nodes.push(sprite('projectiles_shot_spirit', p.x + Math.cos(a) * 14, p.y + Math.sin(a) * 14, 10, undefined, `${k}sp`));
      }
      const look = p.cast > 0 ? castLook(p, g.time) : null;
      const dodge = p.dash > 0 ? DODGE_STYLE[p.def.id] : null;
      if (dodge === 'dash') {
        // afterimages in the hero's wake
        dashTrail(p).forEach((t, i) => nodes.push(sprite(t.key, t.x, t.y, t.size, { transform: [{ scaleX: p.facing }], opacity: t.opacity, tintColor: p.def.color }, `${k}tr${i}`)));
      }
      if (dodge === 'blink') {
        // gone in a glint of light, back a step further on
        nodes.push(sprite(`fx_sparkle_${Math.floor(g.time * 20) % 2}`, p.x, p.y - 2, 14, { opacity: 0.9 }, `${k}bl`));
      }
      if (look) {
        // the casting glow: the hero's own color, swelling then fading
        const k2 = Math.min(1, p.cast / 0.35);
        const r = 10 + (1 - k2) * 6;
        nodes.push(
          <View key={`${k}cg`} style={{ position: 'absolute', left: (p.x - r) * s, top: (p.y + 6 - r * 0.5) * s, width: r * 2 * s, height: r * s, borderRadius: r * s, backgroundColor: p.def.color, opacity: 0.35 * k2 + 0.15 }} />,
        );
      }
      if (p.slow > 0) nodes.push(sprite('projectiles_shot_star', p.x, p.y - 14 + Math.sin(g.time * 8), 7, undefined, `${k}ch`));
      if (p.rally > 0) nodes.push(sprite('fx_ring_rally', p.x, p.y + 3, 22 + Math.sin(g.time * 10) * 2, { opacity: Math.min(1, p.rally) * 0.8 }, `${k}ra`));
      if (p.rise > 0) nodes.push(sprite(`fx_sparkle_${Math.floor(g.time * 6) % 2}`, p.x, p.y - 15, 8, undefined, `${k}ri`));
      const bx = p.x + (look?.dx ?? 0);
      const by = p.y + (look?.dy ?? 0);
      const bodyAlpha = blink ? (calm ? 0.6 : 0.35) : dodge === 'blink' ? 0.15 : p.dash > 0 || p.dagit > 0 ? 0.55 : p.shade > 0 ? 0.45 + 0.15 * Math.sin(g.time * 12) : 1;
      if (p.shade > 0) {
        // Tuwaang among the dead: a cold aura and a trail of wisps where he passes
        nodes.push(<View key={`${k}sd`} style={{ position: 'absolute', left: (p.x - 12) * s, top: (p.y + 2) * s, width: 24 * s, height: 10 * s, borderRadius: 12 * s, backgroundColor: 'rgba(130,150,255,0.25)' }} />);
      }
      nodes.push(
        sprite(`heroes_${p.def.id}_${pose}`, bx, by, 16, {
          transform: [{ rotate: `${look?.rotate ?? 0}deg` }, { scaleX: p.facing * (look?.sx ?? 1) }, { scaleY: look?.sy ?? 1 }],
          opacity: bodyAlpha,
          tintColor: p.shade > 0 ? '#9aa8ff' : p.slow > 0 && strobe(6) ? '#ff8ad8' : undefined,
        }, `${k}b`),
      );
      // the weapon is put away for a moment while a hero casts with both hands
      if (!look || look.rotate !== 0 || look.pose.startsWith('attack')) {
        nodes.push(sprite(weaponSprite(p.weapon, p.forge), bx + Math.cos(p.aim) * reach, by + 3 + Math.sin(p.aim) * reach, 14, { transform: [{ rotate: `${deg}deg` }, { scaleY: p.facing }], opacity: dodge === 'blink' ? 0.15 : 1 }, `${k}w`));
      }
      look?.ghosts.forEach((gh, i) => nodes.push(sprite(gh.key, gh.x, gh.y, gh.size, { opacity: gh.opacity ?? 1, transform: [{ rotate: `${gh.rotate ?? 0}deg` }] }, `${k}gh${i}`)));
      if (p.swing > 0 && weapon.id === 'agung') {
        // the gong rings out all around
        const r = weapon.radius * (1.2 - p.swing * 2);
        nodes.push(
          <View key={`${k}ag`} style={{ position: 'absolute', left: (p.x - r) * s, top: (p.y + 3 - r * 0.7) * s, width: r * 2 * s, height: r * 1.4 * s, borderRadius: r * s, borderWidth: 1.5 * s, borderColor: 'rgba(255,186,72,0.8)' }} />,
        );
      } else if (p.swing > 0) {
        const sa = (p.swingAim * 180) / Math.PI;
        // a forged blade leaves its metal's colour in the swing
        nodes.push(sprite('fx_slash_0', p.x + Math.cos(p.swingAim) * 8, p.y + 3 + Math.sin(p.swingAim) * 8, 34, { transform: [{ rotate: `${sa}deg` }], opacity: Math.min(1, p.swing * 10), tintColor: p.forge ? FORGES[p.forge].color : undefined }, `${k}sl`));
      }
      if (p.spin > 0) {
        for (let i = 0; i < 4; i++) {
          nodes.push(sprite('fx_slash_1', p.x, p.y + 3, 70, { transform: [{ rotate: `${g.time * 1400 + i * 90}deg` }] }, `${k}sp${i}`));
        }
      }
    }
    if (g.heroes.length > 1) {
      nodes.push(
        <PixelText key={`${k}n`} size={Math.max(6, 2.6 * s)} color={p.def.color} style={{ position: 'absolute', left: p.x * s - 20, width: 40, textAlign: 'center', top: (p.y - 15) * s - 8 }}>
          {p.slot === slot ? 'IKAW' : `P${p.slot + 1}`}
        </PixelText>,
      );
    }
    layers.push({ y: p.y, node: nodes });
    if (p.ally > 0 && !p.down) {
      // Pumbakhayon at his brother's shoulder: the same build, in the green of his own house
      const ax = p.x - p.facing * 14;
      const ay = p.y - 4 + Math.sin(g.time * 4) * 1.5;
      layers.push({
        y: ay,
        node: [
          shadow(ax, ay + 8, 9, `${k}as`),
          sprite(`heroes_aliguyon_${Math.floor(g.time * 6) % 2 ? 'attack_1' : 'idle_0'}`, ax, ay, 16, { transform: [{ scaleX: p.facing }], tintColor: '#9be36d', opacity: Math.min(1, p.ally * 2) * 0.85 }, `${k}al`),
        ],
      });
    }
    if (p.turret) {
      // Pira's swivel gun on its post, turned toward whatever it is shooting at
      const tu = p.turret;
      const target = g.enemies.filter((e) => e.hp > 0).sort((a, b) => Math.hypot(a.x - tu.x, a.y - tu.y) - Math.hypot(b.x - tu.x, b.y - tu.y))[0];
      const ta = target ? Math.atan2(target.y - tu.y, target.x - tu.x) : p.aim;
      layers.push({
        y: tu.y,
        node: [
          shadow(tu.x, tu.y + 5, 8, `${k}ts`),
          <View key={`${k}tp`} style={{ position: 'absolute', left: (tu.x - 1.5) * s, top: (tu.y - 1) * s, width: 3 * s, height: 6 * s, backgroundColor: '#5c3820' }} />,
          sprite('weapons_lantaka', tu.x, tu.y - 3, 14, { transform: [{ rotate: `${(ta * 180) / Math.PI}deg` }, { scaleY: Math.cos(ta) < 0 ? -1 : 1 }], opacity: tu.t < 1 ? tu.t : 1 }, `${k}tu`),
        ],
      });
    }
    if (p.dog) {
      // Lam-ang's white dog
      const dg = p.dog;
      layers.push({
        y: dg.y,
        node: [shadow(dg.x, dg.y + 5, 8, `${k}ds`), sprite(`heroes_aso_${Math.floor(g.time * 10) % 2}`, dg.x, dg.y, 12, { opacity: Math.min(1, dg.t * 2) }, `${k}dog`)],
      });
    }
  }

  // the way down into a cave, and the steps on inside it
  for (const [spot, key, label] of [
    [g.caveDoor, 'deco_yungib', 'YUNGIB'],
    [g.exit, 'deco_hagdan', g.cave && g.cave.depth >= 3 ? 'PALABAS' : 'PABABA'],
  ] as const) {
    if (!spot) continue;
    const glow = 0.25 + 0.2 * Math.sin(g.time * 3);
    layers.push({
      y: spot.y - 8,
      node: [
        <View key={`${key}g`} style={{ position: 'absolute', left: (spot.x - 12) * s, top: (spot.y - 4) * s, width: 24 * s, height: 14 * s, borderRadius: 12 * s, backgroundColor: `rgba(130,238,214,${glow})` }} />,
        sprite(key, spot.x, spot.y, 18, undefined, key),
        <PixelText key={`${key}t`} size={Math.max(6, 2.6 * s)} color={COLORS.light} style={{ position: 'absolute', left: spot.x * s - 50, width: 100, textAlign: 'center', top: (spot.y - 17) * s }}>
          {label}
        </PixelText>,
      ],
    });
  }

  if (tr?.kind === 'portal') {
    // the cave mouth opens into a turning ring of light that swallows the crew
    const nodes: React.ReactNode[] = [];
    for (let i = 0; i < 3; i++) {
      const r = (6 + 10 * trK) * (1 - i * 0.25);
      nodes.push(
        <View
          key={`portal${i}`}
          style={{
            position: 'absolute',
            left: (tr.x - r) * s,
            top: (tr.y - 4 - r * 0.8) * s,
            width: r * 2 * s,
            height: r * 1.6 * s,
            borderRadius: r * s,
            borderWidth: 2 * s,
            borderColor: i === 1 ? COLORS.gold : COLORS.armor,
            opacity: 0.9 - i * 0.2,
            transform: [{ rotate: `${(g.time * 240 * (i % 2 ? -1 : 1)) % 360}deg` }],
          }}
        />,
      );
    }
    layers.push({ y: tr.y + 20, node: nodes });
  }

  if (g.chest) {
    const c = g.chest;
    const glow = c.open ? 0 : 0.3 + 0.2 * Math.sin(g.time * 4);
    layers.push({
      y: c.y,
      node: [
        <View key="chestGlow" style={{ position: 'absolute', left: (c.x - 12) * s, top: (c.y - 2) * s, width: 24 * s, height: 12 * s, borderRadius: 12 * s, backgroundColor: `rgba(255,232,130,${glow})` }} />,
        shadow(c.x, c.y + 7, 12, 'chestS'),
        sprite(`deco_chest_${c.open ? 1 : 0}`, c.x, c.y, c.big ? 22 : 16, undefined, 'chest'),
      ],
    });
  }

  /** The Bakunawa: coils and tail along its wake in the sea, then the head, its reach when it bites, and its daze. */
  function bossLayers(e: Enemy, b: Boss) {
    const sink = bossSink(b);
    const fade = b.mode === 'dying' ? 1 - sink : 1;
    BOSS_COILS.forEach((idx, i) => {
      const p = b.trail[idx];
      if (!p || !isWater(g, p.x, p.y)) return;
      const tail = i === BOSS_COILS.length - 1;
      const ahead = b.trail[idx - 3] ?? p;
      const name = tail ? `enemies_bakunawa_tail_${anim}` : `enemies_bakunawa_hump_${(anim + i) % 2}`;
      layers.push({ y: p.y, node: [sprite(name, p.x, p.y - 4, 16, { opacity: fade, transform: [{ scaleX: ahead.x < p.x ? 1 : -1 }] }, `coil${i}`)] });
    });
    const nodes: React.ReactNode[] = [];
    if (b.mode === 'lunge') {
      // the neck stretches from the water to the head across the sand
      const n = Math.max(1, Math.floor(dist(b.home.x, b.home.y, e.x, e.y) / 7));
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const x = b.home.x + (e.x - b.home.x) * t;
        const y = b.home.y + (e.y - b.home.y) * t + 4;
        nodes.push(
          <View key={`neck${i}`} style={{ position: 'absolute', left: (x - 6) * s, top: (y - 6) * s, width: 12 * s, height: 12 * s, borderRadius: 6 * s, backgroundColor: '#36a4a0', borderWidth: s, borderColor: '#0c161c' }} />,
        );
      }
    }
    if (sink < 1) {
      const frame = b.mode === 'roar' || b.mode === 'lunge' ? 2 : b.mode === 'stun' ? 0 : anim;
      const flash = e.flash > 0 || (b.mode === 'dying' && !calm && Math.floor(g.time * 12) % 2 === 0);
      const tint = flash ? '#ffffff' : e.poison > 0 && strobe(6) ? '#9be36d' : undefined;
      const wobble = b.mode === 'stun' ? Math.sin(g.time * 9) * 6 : 0;
      nodes.push(
        sprite(`enemies_bakunawa_${frame}`, e.x, e.y - 8 + sink * 16, 32, {
          opacity: 1 - sink * 0.85,
          tintColor: tint,
          transform: [{ scaleX: e.facing }, { rotate: `${wobble}deg` }],
        }, 'bossHead'),
      );
    } else {
      // only a wake shows where it swims
      const r = 7 + Math.sin(g.time * 10) * 1.5;
      nodes.push(
        <View key="wake" style={{ position: 'absolute', left: (e.x - r * 1.6) * s, top: (e.y - r * 0.7) * s, width: r * 3.2 * s, height: r * 1.4 * s, borderRadius: r * 2 * s, borderWidth: 1.5 * s, borderColor: 'rgba(214,255,238,0.7)' }} />,
      );
    }
    if (b.mode === 'stun') {
      for (let i = 0; i < 3; i++) {
        const a = g.time * 4 + (i * Math.PI * 2) / 3;
        nodes.push(sprite('ui_star', e.x + Math.cos(a) * 12, e.y - 24 + Math.sin(a) * 4, 8, undefined, `daze${i}`));
      }
    }
    layers.push({ y: e.y + 6, node: nodes });
  }

  for (const gong of g.gongs) {
    const lit = gong.rung > 0;
    const pulse = 0.25 + 0.2 * Math.sin(g.time * 5 + gong.id);
    const r = lit ? 13 + Math.sin(g.time * 20) * 1.5 : 11;
    layers.push({
      y: gong.y,
      node: [
        <View
          key={`gglow${gong.id}`}
          style={{ position: 'absolute', left: (gong.x - r) * s, top: (gong.y - r) * s, width: r * 2 * s, height: r * 2 * s, borderRadius: r * s, backgroundColor: lit ? `rgba(255,232,130,${0.25 + gong.rung / 20})` : `rgba(255,186,72,${pulse})` }}
        />,
        sprite('deco_agung', gong.x, gong.y, 16, { transform: [{ rotate: lit ? `${Math.sin(g.time * 30) * 6}deg` : '0deg' }] }, `gong${gong.id}`),
      ],
    });
  }

  // what beats a great spirit: salt on the ground, salt sacks, bamboo tubes, and his beetle guard
  for (const e of g.enemies) {
    const lb = e.lb;
    if (!lb || lb.mode === 'gone') continue;
    for (const z of lb.salt) {
      // grains in a ring on the ground, fading in their last moments
      const fade = Math.min(1, z.t / 1.5);
      layers.push({ y: z.y - 12, node: [img('deco_asin_kalat', z.x, z.y, SALT_R * 2 + 4, SALT_R * 1.2 + 3, { opacity: fade }, `salt${z.id}`)] });
    }
    for (const p of lb.props) {
      const shake = p.cd > 0 ? Math.sin(g.time * 60) : 0;
      if (p.kind === 'sack') {
        if (p.hp > 0) layers.push({ y: p.y, node: [shadow(p.x, p.y + 6, 11, `ps${p.id}`), sprite('deco_asin_sako', p.x + shake, p.y - 2, 16, undefined, `p${p.id}`)] });
        continue;
      }
      // a bamboo tube: whole, cracked (the beetles' eyes in the split), or a broken stump
      const frame = p.hp >= 3 ? 0 : p.hp > 0 ? 1 : 2;
      layers.push({ y: p.y, node: [shadow(p.x, p.y + 6, 10, `ps${p.id}`), sprite(`deco_bumbong_${frame}`, p.x + shake, p.y - 3, 18, undefined, `p${p.id}`)] });
    }
    if (landBossGuard(e) < 1) {
      // his guard: beetles wheeling round him
      const nodes: React.ReactNode[] = [];
      for (let i = 0; i < 6; i++) {
        const a = g.time * 2.4 + (i * Math.PI * 2) / 6;
        nodes.push(sprite('fx_salagubang', e.x + Math.cos(a) * 15, e.y - 4 + Math.sin(a) * 9, 7, { transform: [{ rotate: `${(a * 180) / Math.PI + 180}deg` }] }, `bug${e.id}${i}`));
      }
      layers.push({ y: e.y + 2, node: nodes });
    }
    if (lb.type === 'oryol' && lb.move === 'song' && lb.mode === 'tele') {
      // she draws breath: notes rise, and a blow turns one red (two break the song)
      const nodes: React.ReactNode[] = [];
      for (let i = 0; i < 3; i++) {
        const k = (lb.t * 1.4 + i / 3) % 1;
        nodes.push(sprite('fx_nota', e.x - 10 + i * 10, e.y - 18 - k * 16, 7, { opacity: 1 - k, tintColor: i < lb.sung ? '#ff4c38' : undefined }, `note${e.id}${i}`));
      }
      layers.push({ y: e.y + 3, node: nodes });
    }
  }

  for (const e of g.enemies) {
    if (e.boss) {
      bossLayers(e, e.boss);
      continue;
    }
    const def = ENEMIES[e.type];
    const spawning = e.spawn > 0;
    const tint = e.flash > 0 ? '#ffffff' : e.stun > 0 ? '#ffe882' : e.poison > 0 && strobe(6) ? '#9be36d' : undefined;
    const size = def.size * (e.elite ? (g.cave ? 2 : 1.5) : 1);
    const nodes: React.ReactNode[] = [shadow(e.x, e.y + size / 2, size * 0.6, `es${e.id}`)];
    if (e.elite) {
      nodes.push(
        <View key={`el${e.id}`} style={{ position: 'absolute', left: (e.x - size * 0.45) * s, top: (e.y + size * 0.35) * s, width: size * 0.9 * s, height: 5 * s, borderRadius: 3 * s, borderWidth: s, borderColor: COLORS.gold }} />,
      );
    }
    // each creature walks its own four-step cycle, out of step with the rest of the pack
    const step = Math.floor(g.time * (def.flies ? 10 : 7) + e.id * 0.37) % 4;
    let name = `enemies_${e.type}_${e.type === 'amomongo' && e.ai.mode === 'crouch' ? 'crouch' : step}`;
    let flip = -e.facing;
    // the tell before an attack: shooters swell and glow as they draw breath; chargers shiver
    const tell =
      !e.lb && !spawning && e.stun <= 0 &&
      (e.ai.mode === 'aim' || e.ai.mode === 'crouch' || (SHOOTERS.includes(e.type) && e.cd < 0.35 && e.cd > 0));
    const shiver = tell && (e.ai.mode === 'aim' || e.ai.mode === 'crouch') ? Math.sin(g.time * 70) * 0.8 : 0;
    // a leaping amomongo rises in an arc; a swooping wakwak stretches out along its dive
    const lift = e.type === 'amomongo' && e.ai.mode === 'leap' ? Math.sin((1 - Math.max(0, e.ai.t) / 0.45) * Math.PI) * 18 : 0;
    const swoop = e.ai.mode === 'swoop' || e.ai.mode === 'charge';
    if (e.lb) {
      // the great spirits on land: frames follow what they are doing
      const f = landBossFrame(e.lb, anim);
      name = `enemies_${e.type}_${f}`;
      flip = e.type === 'aswang' && e.lb.form === 1 ? e.facing : 1;
      if (e.lb.mode === 'stun') {
        for (let i = 0; i < 3; i++) {
          const a = g.time * 4 + (i * Math.PI * 2) / 3;
          nodes.push(sprite('ui_star', e.x + Math.cos(a) * 12, e.y - 22 + Math.sin(a) * 4, 8, undefined, `lz${e.id}${i}`));
        }
      }
    }
    if (spawning && !e.lb) {
      // it climbs up out of the ground inside a ring of dust
      const r = size * (0.5 + 0.3 * Math.sin(g.time * 12));
      nodes.push(<View key={`sp${e.id}`} style={{ position: 'absolute', left: (e.x - r) * s, top: (e.y + size * 0.35 - r * 0.3) * s, width: r * 2 * s, height: r * 0.6 * s, borderRadius: r * s, borderWidth: s, borderColor: `rgba(210,190,150,${0.4 + e.spawn * 0.5})` }} />);
    }
    const rise = spawning && !e.lb ? Math.min(1, 1 - e.spawn / 0.7) : 1;
    const hitK = Math.min(1, e.flash / 0.1);
    nodes.push(
      sprite(name, e.x + shiver, e.y - lift + (1 - rise) * size * 0.5, size, {
        // squash on a hit (wide and low), springing back as the flash fades; stretch along a dive;
        // swell before a shot; and grow up out of the ground while spawning
        transform: [
          { scaleX: flip * (1 + 0.25 * hitK + (swoop ? 0.18 : 0) + (tell && !shiver ? 0.12 : 0)) },
          { scaleY: (1 - 0.2 * hitK - (swoop ? 0.12 : 0) + (tell && !shiver ? 0.12 : 0)) * (0.2 + 0.8 * rise) },
        ],
        opacity: e.lb?.mode === 'tele' && (e.lb.move === 'shift' || e.lb.move === 'blink') ? 0.5 : 1,
        tintColor: tint ?? (tell && strobe(16) ? '#ffd27a' : undefined),
      }, `e${e.id}`),
    );
    layers.push({ y: e.y, node: nodes });
  }

  // things on the ground: jars about to burst, venom, a falling boulder, falling shells
  for (const z of g.hazards) layers.push({ y: z.y - 2, node: [hazardView(z)] });

  if (g.shrine) {
    const glow = h.shrineUsed ? 0 : 0.35 + 0.25 * Math.sin(g.time * 4);
    layers.push({
      y: g.shrine.y,
      node: [
        <View
          key="shrineGlow"
          style={{ position: 'absolute', left: (g.shrine.x - 14) * s, top: (g.shrine.y - 6) * s, width: 28 * s, height: 20 * s, borderRadius: 14 * s, backgroundColor: `rgba(255,220,130,${glow})` }}
        />,
        sprite('deco_dambana', g.shrine.x, g.shrine.y, 16, h.shrineUsed ? { opacity: 0.7 } : undefined, 'shrine'),
      ],
    });
  }

  if (g.npc) {
    layers.push({
      y: g.npc.y,
      node: [
        shadow(g.npc.x, g.npc.y + 8, 10, 'npcs'),
        sprite(`${g.npc.sprite}_${Math.floor(g.time * 1.5) % 2}`, g.npc.x, g.npc.y, 16, { transform: [{ scaleX: h.x < g.npc.x ? -1 : 1 }] }, 'npc'),
      ],
    });
  }

  if (g.shop) {
    // Aling Nena behind her mat; each ware glows until it is sold, its price beneath it
    const shop = g.shop;
    layers.push({
      y: shop.y,
      node: [
        shadow(shop.x, shop.y + 8, 10, 'nenaS'),
        sprite(`npc_nena_${Math.floor(g.time * 1.5) % 2}`, shop.x, shop.y, 16, undefined, 'nena'),
      ],
    });
    shop.items.forEach((it, i) => {
      if (it.sold) return;
      const key = it.kind === 'weapon' ? `weapons_${it.weapon}` : it.kind === 'herb' ? 'items_potion_health' : it.kind === 'whetstone' ? 'items_whetstone' : it.kind === 'light' ? 'items_energy_orb' : 'ui_pip_armor';
      const afford = g.coins >= it.price;
      layers.push({
        y: it.y - 4,
        node: [
          <View key={`mat${i}`} style={{ position: 'absolute', left: (it.x - 9) * s, top: (it.y + 3) * s, width: 18 * s, height: 6 * s, borderRadius: 3 * s, backgroundColor: `rgba(186,120,62,${0.55 + 0.15 * Math.sin(g.time * 3 + i)})` }} />,
          sprite(key, it.x, it.y - 2 + Math.sin(g.time * 3 + i), 14, undefined, `ware${i}`),
          <PixelText key={`price${i}`} size={Math.max(6, 3 * s)} color={afford ? COLORS.gold : '#ff8a7a'} style={{ position: 'absolute', left: it.x * s - 30, width: 60, textAlign: 'center', top: (it.y + 9) * s }}>
            {`${it.price}`}
          </PixelText>,
        ],
      });
    });
  }

  for (const j of g.jars) {
    // a banga: it wobbles on its base after a blow
    const wob = j.shake > 0 ? Math.sin(j.shake * 60) * 14 * (j.shake / 0.25) : 0;
    layers.push({
      y: j.y,
      node: [shadow(j.x, j.y + 6, 9, `js${j.id}`), sprite('deco_banga', j.x, j.y - 2, 15, { transform: [{ rotate: `${wob}deg` }] }, `j${j.id}`)],
    });
  }

  for (const p of g.pickups) {
    // loot pops out in a little arc when it drops, then sits bobbing
    const k = Math.min(1, p.t / POP_TIME);
    const pop = k < 1 ? -Math.sin(k * Math.PI) * 12 : 0;
    const bob = (k < 1 ? 0 : Math.sin(p.t * 4 + p.id) * 1.5) + pop;
    const grow = 0.6 + 0.4 * k;
    if (p.kind === 'weapon') {
      // a weapon lying on the ground, glowing in its forge's colour; a rare one sends up a beam of
      // light. One just put down is dimmer until walked away from.
      const f = p.forge ? FORGES[p.forge] : null;
      const glow = rgba(f?.color ?? '#ffba48', p.armed ? 0.35 + 0.2 * Math.sin(g.time * 5) : 0.12);
      const rare = p.forge === 'ginto' || p.forge === 'bulalakaw' || p.forge === 'diwata';
      const nodes: React.ReactNode[] = [
        <View key={`pg${p.id}`} style={{ position: 'absolute', left: (p.x - 9) * s, top: (p.y + 2) * s, width: 18 * s, height: 6 * s, borderRadius: 4 * s, backgroundColor: glow }} />,
      ];
      if (rare && p.armed) {
        const beam = 0.25 + 0.15 * Math.sin(g.time * 3 + p.id);
        nodes.push(<View key={`pb${p.id}`} style={{ position: 'absolute', left: (p.x - 2) * s, top: (p.y - 34) * s, width: 4 * s, height: 36 * s, backgroundColor: rgba(f!.color, beam) }} />);
      }
      if (p.bisa && p.armed) {
        // a weapon with a bisa breathes its power: a ring in the bisa's colour, pulsing
        const r = 9 + 2 * Math.sin(g.time * 4 + p.id);
        nodes.push(<View key={`pr${p.id}`} style={{ position: 'absolute', left: (p.x - r) * s, top: (p.y + 4 - r * 0.4) * s, width: r * 2 * s, height: r * 0.8 * s, borderRadius: r * s, borderWidth: s, borderColor: BISA[p.bisa].color, opacity: 0.8 }} />);
      }
      nodes.push(sprite(weaponSprite(p.weapon!, p.forge), p.x, p.y + bob, 15 * grow, { transform: [{ rotate: '-30deg' }] }, `p${p.id}`));
      // close by, it says what it is, and how it compares with what you carry
      const near = g.heroes.find((o) => !o.down && Math.hypot(o.x - p.x, o.y - p.y) < 34);
      if (near && p.armed && k >= 1) {
        const mine = WEAPONS[near.weapon].damage * (near.forge ? FORGES[near.forge].dmg : 1);
        const theirs = WEAPONS[p.weapon!].damage * (p.forge ? FORGES[p.forge].dmg : 1);
        const delta = Math.round((theirs / WEAPONS[p.weapon!].rate - mine / WEAPONS[near.weapon].rate) * 10) / 10;
        const nameColor = p.bisa ? BISA[p.bisa].color : f?.color ?? COLORS.light;
        nodes.push(
          <View key={`pl${p.id}`} pointerEvents="none" style={{ position: 'absolute', left: p.x * s - 70, width: 140, top: (p.y - 26) * s, alignItems: 'center' }}>
            <PixelText size={Math.max(6, 2.6 * s)} color={nameColor} style={{ textAlign: 'center' }}>
              {weaponName(p.weapon!, p.forge, p.bisa).toUpperCase()}
            </PixelText>
            <PixelText size={Math.max(5, 2.2 * s)} color={delta > 0 ? '#9be36d' : delta < 0 ? '#ff8a7a' : COLORS.light} style={{ textAlign: 'center' }}>
              {`${delta > 0 ? '+' : ''}${delta} LAKAS/SEG${p.bisa ? ` · ${BISA[p.bisa].short.toUpperCase()}` : ''}`}
            </PixelText>
          </View>,
        );
      }
      layers.push({ y: p.y - 4, node: nodes });
      continue;
    }
    layers.push({ y: p.y - 4, node: [sprite(`items_${p.kind}`, p.x, p.y + bob, 16 * grow, undefined, `p${p.id}`)] });
  }
  layers.sort((a, b) => a.y - b.y);

  // caves are dark: a pool of light around the crew, black beyond it
  let darkness: React.ReactNode = null;
  if (g.cave) {
    const lit = standing(g).length ? standing(g) : g.heroes;
    const cx = lit.reduce((a, o) => a + o.x, 0) / lit.length;
    const cy = lit.reduce((a, o) => a + o.y, 0) / lit.length;
    const spread = Math.max(...lit.map((o) => Math.hypot(o.x - cx, o.y - cy)));
    // the clear middle of the light pool is a fifth of its size; keep every hero inside it
    const half = Math.max(200, (spread + 30) / 0.2);
    const l = (cx - half) * s;
    const t = (cy - half) * s;
    const size = half * 2 * s;
    const black = 'rgba(4,2,10,0.94)';
    darkness = (
      <>
        <Image source={IMG.fx_darkness} fadeDuration={0} resizeMode="stretch" style={{ position: 'absolute', left: l, top: t, width: size, height: size }} />
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: Math.max(0, t), backgroundColor: black }} />
        <View style={{ position: 'absolute', left: 0, right: 0, top: t + size, bottom: 0, backgroundColor: black }} />
        <View style={{ position: 'absolute', left: 0, width: Math.max(0, l), top: t, height: size, backgroundColor: black }} />
        <View style={{ position: 'absolute', left: l + size, right: 0, top: t, height: size, backgroundColor: black }} />
      </>
    );
  }

  const stop = currentStop(g);
  // any great spirit on the field gets the bar: its title, its phase, and its notches
  const boss = g.enemies.find((e) => ENEMIES[e.type].boss && (e.hp > 0 || e.boss));
  const bossDef = boss ? ENEMIES[boss.type].boss! : null;
  const bossInfo =
    boss && bossDef
      ? boss.boss
        ? { title: bossDef.title, phase: boss.boss.mode === 'stun' ? 'NABINGI' : bossDef.phases[boss.boss.phase - 1], dazed: boss.boss.mode === 'stun', notches: [34, 67] }
        : { title: bossDef.title, phase: boss.lb?.mode === 'stun' ? boss.lb.why || 'NATISOD' : bossDef.phases[(boss.lb?.phase ?? 1) - 1], dazed: boss.lb?.mode === 'stun', notches: [50] }
      : null;
  const ultReady = h.ult >= ULT_MAX;
  const lightFrac = h.light / LIGHT_MAX;
  const ready = h.light >= LIGHT_MAX;

  return (
    <View style={styles.root} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={onTouchEnd}>
      {/* world */}
      <View pointerEvents="none" style={{ position: 'absolute', left: ox, top: oy, width: ROOM_W * s, height: ROOM_H * s, overflow: 'hidden' }}>
        <Image source={IMG[`rooms_${g.room}` as ImgKey]} style={{ width: ROOM_W * s, height: ROOM_H * s }} resizeMode="stretch" fadeDuration={0} />
        {g.eclipse > 0.01 && <View style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(24,4,18,${g.eclipse * 0.7})` }]} />}
        {h.sinceHit < 0.3 && !h.down && <View style={[StyleSheet.absoluteFill, { borderWidth: 10 * s, borderColor: `rgba(220,40,40,${0.5 * (1 - h.sinceHit / 0.3)})` }]} />}
        {g.slowmo > 0 && <View style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(40,120,140,${Math.min(0.22, g.slowmo * 0.4)})` }]} />}
        {g.marks.map((m) => markView(m))}
        {g.boat && (() => {
          // the balangay: waits at the dock with its label, then sails off with the crew aboard
          const boat = g.boat;
          const sail = tr?.kind === 'sail' ? trK : 0;
          const bx = boat.x + 14 + sail * sail * 170;
          const by = boat.y - 2 + Math.sin(g.time * 3) * (sail ? 1.5 : 0.6);
          const crew = sail > 0.2 ? standing(g) : [];
          return (
            <>
              {sail > 0.25 &&
                [0, 1, 2, 3].map((i) => (
                  <View key={`wake${i}`} style={{ position: 'absolute', left: (bx - 18 - i * 8) * s, top: (by + 7 + (i % 2) * 2) * s, width: (6 - i) * s, height: 1.5 * s, backgroundColor: `rgba(255,255,255,${0.6 - i * 0.13})` }} />
                ))}
              {crew.map((p, i) => sprite(`heroes_${p.def.id}_idle_${Math.floor(g.time * 2) % 2}`, bx - 8 + i * 6, by - 9, 12, undefined, `aboard${p.slot}`))}
              {img(`deco_balangay_${Math.floor(g.time * 2) % 2}`, bx, by, 32, 20, undefined, 'boat')}
              {/* the label sits centred over the boat, but never past the island's right edge (the dock is by it) */}
              {!tr && (
                <PixelText size={Math.max(6, 2.6 * s)} color={g.home ? COLORS.gold : COLORS.light} style={{ position: 'absolute', left: Math.min(bx * s - 60, ROOM_W * s - 122), width: 120, textAlign: 'center', top: (by - 20) * s }}>
                  {g.home ? 'PAUWI' : 'SUNOD NA ISLA'}
                </PixelText>
              )}
            </>
          );
        })()}
        {layers.map((l) => l.node)}
        {ambient(g.cave ? 'cave' : g.room, g.time, s)}
        {/* shots and numbers stay readable above the cave darkness */}
        {darkness}
        {g.bullets.map((b) => {
          const rot = b.sprite === 'shot_arrow' || b.sprite === 'shot_dart' || b.sprite === 'shot_spear' || b.sprite === 'shot_beetle';
          const deg = (Math.atan2(b.vy, b.vx) * 180) / Math.PI;
          return sprite(`projectiles_${b.sprite}`, b.x, b.y, b.r > 3 ? 10 : rot ? 9 : 7, rot ? { transform: [{ rotate: `${deg}deg` }] } : undefined, `b${b.id}`);
        })}
        {g.fx.map((f) => {
          const k = 1 - f.t / f.max;
          if (f.kind === 'bolt') return img('fx_bolt', f.x, f.y - 18, 8, 40, { opacity: 1 - k * 0.6 }, `fx${f.id}`);
          if (f.kind === 'boom') return sprite(`fx_boom_${k < 0.5 ? 0 : 1}`, f.x, f.y, 26 + k * 10, { opacity: 1 - k * 0.5 }, `fx${f.id}`);
          if (f.kind === 'ring') {
            // a gong's sound wave or a thrown net, widening
            const r = 12 + k * 70;
            return (
              <View key={`fx${f.id}`} style={{ position: 'absolute', left: (f.x - r) * s, top: (f.y - r * 0.7) * s, width: r * 2 * s, height: r * 1.4 * s, borderRadius: r * s, borderWidth: 2 * s, borderColor: `rgba(255,232,130,${1 - k})` }} />
            );
          }
          if (f.kind === 'rally') {
            const r = 12 + k * 80;
            return img('fx_ring_rally', f.x, f.y, r * 2, r * 1.4, { opacity: 1 - k }, `fx${f.id}`);
          }
          if (f.kind === 'cast') {
            // a hero's cast: two rings in their color racing out, with a bright core
            const big = f.max > 0.5;
            const r = 8 + k * (big ? 60 : 40);
            const r2 = 4 + k * (big ? 36 : 24);
            const c = f.color ?? '#ffe882';
            return (
              <View key={`fx${f.id}`} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
                <View style={{ position: 'absolute', left: (f.x - r) * s, top: (f.y - r * 0.6) * s, width: r * 2 * s, height: r * 1.2 * s, borderRadius: r * s, borderWidth: 2.5 * s, borderColor: c, opacity: 1 - k }} />
                <View style={{ position: 'absolute', left: (f.x - r2) * s, top: (f.y - r2 * 0.6) * s, width: r2 * 2 * s, height: r2 * 1.2 * s, borderRadius: r2 * s, borderWidth: 1.5 * s, borderColor: '#fff6e4', opacity: (1 - k) * 0.9 }} />
                {k < 0.4 && <View style={{ position: 'absolute', left: (f.x - 6) * s, top: (f.y - 18) * s, width: 12 * s, height: 22 * s, borderRadius: 6 * s, backgroundColor: c, opacity: 0.5 * (1 - k / 0.4) }} />}
              </View>
            );
          }
          if (f.kind === 'star') return sprite('projectiles_shot_star', f.x, f.y - k * 10, 10, { opacity: 1 - k }, `fx${f.id}`);
          if (f.kind === 'spark') {
            // a chip of light: a tiny square that shrinks as it falls
            const z = (2.2 - k * 1.4) * s;
            return <View key={`fx${f.id}`} style={{ position: 'absolute', left: f.x * s - z / 2, top: f.y * s - z / 2, width: z, height: z, backgroundColor: f.color, opacity: 1 - k * 0.7 }} />;
          }
          if (f.kind === 'wisp') {
            // the creature's spirit leaving: a soft glow that rises, sways and thins away
            const z = (3 + k * 3) * s;
            const sway = Math.sin(k * 9 + f.id) * 2 * s;
            return <View key={`fx${f.id}`} style={{ position: 'absolute', left: f.x * s - z / 2 + sway, top: f.y * s - z / 2, width: z, height: z, borderRadius: z, backgroundColor: f.color, opacity: 0.75 * (1 - k) }} />;
          }
          if (f.kind === 'death') {
            // its last moment: a white flash, then it flattens into the ground and fades
            const big = f.color === 'elite' ? 1.5 : 1;
            const z = ENEMIES[f.sprite as EnemyType].size * big;
            return sprite(`enemies_${f.sprite}_0`, f.x, f.y + k * z * 0.3, z, { transform: [{ scaleX: (f.flip ?? 1) * (1 + k * 0.5) }, { scaleY: 1 - k * 0.85 }], tintColor: k < 0.45 ? '#ffffff' : undefined, opacity: 1 - k * 0.8 }, `fx${f.id}`);
          }
          if (f.kind === 'muzzle') {
            // the flash at a gun's mouth: big on the first frame, gone in a blink
            const deg = ((f.angle ?? 0) * 180) / Math.PI;
            return sprite('fx_muzzle', f.x, f.y, 14 * (1.2 - k * 0.6), { transform: [{ rotate: `${deg}deg` }], opacity: 1 - k * 0.5 }, `fx${f.id}`);
          }
          if (f.kind === 'smoke') {
            // powder smoke: a grey puff that swells, drifts up and thins out
            return sprite(`fx_poof_${Math.min(2, Math.floor(k * 3))}`, f.x, f.y - k * 8, 12 + k * 10, { tintColor: '#c9c4b8', opacity: 0.7 * (1 - k) }, `fx${f.id}`);
          }
          const n = FX_FRAMES[f.kind as keyof typeof FX_FRAMES];
          const size = f.kind === 'poof' ? 18 : f.kind === 'heal' ? 10 : 8;
          return sprite(`fx_${f.kind}_${Math.min(n - 1, Math.floor(k * n))}`, f.x, f.y - (f.kind === 'heal' ? k * 8 : 0), size, undefined, `fx${f.id}`);
        })}
        {g.texts.map((t) => {
          // pop in big, overshoot, settle (ease-out-back over the first 0.15 s)
          const age = Math.min(1, (0.8 - t.t) / 0.15);
          const pop = 1 + 0.6 * (1 - age) * (1 - age) - 0.12 * Math.sin(age * Math.PI);
          return (
            <PixelText
              key={`t${t.id}`}
              size={t.big ? Math.max(11, 6.5 * s) : Math.max(7, 4 * s)}
              color={t.color}
              style={{ position: 'absolute', left: t.x * s - 50, width: 100, textAlign: 'center', top: t.y * s - 6, opacity: Math.min(1, t.t * 2), transform: [{ scale: pop }] }}
            >
              {t.text}
            </PixelText>
          );
        })}
        {(() => {
          const dark = tr ? Math.max(0, (trK - 0.6) / 0.4) : g.arrive / ARRIVE_TIME;
          return dark > 0.01 ? <View style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(4,2,10,${dark})` }]} /> : null;
        })()}
      </View>

      {!h.down && !g.result && h.hp <= Math.max(1, Math.floor(h.maxHp / 4)) && (
        // low health: the screen's edge pulses red
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderWidth: 14, borderColor: `rgba(220,40,40,${0.25 + 0.2 * Math.sin(g.time * 7)})` }]} />
      )}

      {tr?.kind === 'sail' && tr.to === 'island' && g.run.mode === 'voyage' && g.route[g.stage + 1] && (() => {
        // the voyage map: the route, the balangay crossing to the next island, and what waits there
        const stops = g.route;
        const next = stops[g.stage + 1];
        const k = Math.min(1, Math.max(0, (trK - 0.15) / 0.3));
        const mapW = Math.min(W * 0.8, 560);
        const x0 = (W - mapW) / 2;
        const px = (i: number) => x0 + 30 + (i / (stops.length - 1)) * (mapW - 60);
        const boatX = px(g.stage) + (px(g.stage + 1) - px(g.stage)) * Math.min(1, trK * 1.2);
        return (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(6,10,24,${0.85 * k})`, alignItems: 'center', justifyContent: 'center', opacity: k }]}>
            <PixelText size={10} color={COLORS.dim} style={{ marginBottom: 18 }}>
              PAGLALAKBAY
            </PixelText>
            <View style={{ width: W, height: 60 }}>
              <View style={{ position: 'absolute', left: px(0), width: px(stops.length - 1) - px(0), top: 22, height: 2, backgroundColor: '#2c4a60' }} />
              {stops.map((st, i) => (
                <View key={i} style={{ position: 'absolute', left: px(i) - 6, top: 17, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: i <= g.stage ? COLORS.gold : '#5a6a80', backgroundColor: i < g.stage + 1 ? COLORS.gold : i === g.stage + 1 ? '#ffba48' : '#0e0c1c' }} />
              ))}
              {stops.map((st, i) => (
                <PixelText key={`l${i}`} size={6} color={i === g.stage + 1 ? COLORS.gold : COLORS.dim} style={{ position: 'absolute', left: px(i) - 45, width: 90, textAlign: 'center', top: 36 }}>
                  {st.label}
                </PixelText>
              ))}
              <Image source={IMG.deco_balangay_0} fadeDuration={0} style={{ position: 'absolute', left: boatX - 14, top: -4 + Math.sin(g.time * 5) * 2, width: 28, height: 28 }} />
            </View>
            <PixelText size={14} color={COLORS.gold} style={{ marginTop: 14 }}>
              {next.title}
            </PixelText>
            <PixelText size={8} color={COLORS.text} style={{ marginTop: 6, maxWidth: mapW, textAlign: 'center' }}>
              {next.line}
            </PixelText>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              {[...new Set(next.pool.length ? next.pool : next.boss ? [next.boss] : [])].map((t) => (
                <Sprite key={t} name={`enemies_${t}_0` as ImgKey} size={28} />
              ))}
            </View>
          </View>
        );
      })()}

      {g.banner && !tr && <TitleDrop banner={g.banner} age={bannerAge} width={W} top={H * 0.26} />}

      {g.titleCard && !g.dialog && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {/* letterbox bars slide in, the name rises between them */}
          {(() => {
            const age = 2.6 - g.titleCard.t;
            const k = Math.min(1, age / 0.3) * Math.min(1, g.titleCard.t / 0.4);
            return (
              <>
                <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: H * 0.14 * k, backgroundColor: '#000' }} />
                <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: H * 0.14 * k, backgroundColor: '#000' }} />
                <View style={[styles.banner, { top: H * 0.4, opacity: k }]}>
                  <PixelText size={22} color={COLORS.gold}>
                    {g.titleCard.name}
                  </PixelText>
                  <PixelText size={9} color={COLORS.text} style={{ marginTop: 6 }}>
                    {g.titleCard.sub}
                  </PixelText>
                </View>
              </>
            );
          })()}
        </View>
      )}

      {g.npc?.talking && !g.dialog && (
        <View pointerEvents="none" style={[styles.bubble, { left: ox + g.npc.x * s - 100, top: oy + (g.npc.y - 12) * s - 56, width: 210 }]}>
          <PixelText size={7} color={COLORS.light} shadow={false}>
            {g.npc.name}
          </PixelText>
          <PixelText size={7} shadow={false}>
            {g.npc.line}
          </PixelText>
        </View>
      )}

      {/* HUD: portrait medallion with bead rows */}
      <View pointerEvents="none" style={[styles.hud, { left: 8 + safe.left, top: 8 + safe.top }]}>
        <View style={styles.medal}>
          <Image source={IMG.ui_medallion} fadeDuration={0} style={styles.medalFrame} />
          <Image source={IMG[`portraits_${h.def.id}` as ImgKey]} fadeDuration={0} style={styles.medalPortrait} />
        </View>
        <View style={{ marginLeft: 6, gap: 3 }}>
          <Pips value={h.hp} max={h.maxHp} full="ui_pip_hp" empty="ui_pip_hp_empty" />
          <Pips value={h.armor} max={h.maxArmor} full="ui_pip_armor" empty="ui_pip_armor_empty" />
          <View style={styles.lamp}>
            <Sprite name="ui_energy" size={12} />
            <View style={styles.lampTrack}>
              <View style={[styles.lampFill, { width: `${lightFrac * 100}%`, backgroundColor: ready ? COLORS.gold : COLORS.light }]} />
            </View>
          </View>
          <View style={styles.lamp}>
            <Sprite name="ui_star" size={12} />
            <View style={styles.lampTrack}>
              <View style={[styles.lampFill, { width: `${(h.ult / ULT_MAX) * 100}%`, backgroundColor: h.ult >= ULT_MAX ? '#ff8ad8' : '#a0508c' }]} />
            </View>
          </View>
          <View style={styles.lamp}>
            <PixelText size={7} color={COLORS.gold}>
              {`ANTAS ${h.lv}`}
            </PixelText>
            <View style={[styles.lampTrack, { width: 52, height: 5 }]}>
              <View style={[styles.lampFill, { width: `${h.lv >= LEVEL_MAX ? 100 : Math.min(1, h.xp / xpToNext(h.lv)) * 100}%`, backgroundColor: COLORS.light }]} />
            </View>
          </View>
          <View style={styles.lamp}>
            <Sprite name={weaponSprite(h.weapon, h.forge) as ImgKey} size={16} />
            <PixelText size={7} color={h.forge ? FORGES[h.forge].color : COLORS.light}>
              {`${weaponName(h.weapon, h.forge, h.bisa).toUpperCase()}${h.weaponLv ? ` +${h.weaponLv}` : ''}`}
            </PixelText>
          </View>
          {h.boons.length > 0 && (
            <View style={styles.pips}>
              {h.boons.map((b) => (
                <Sprite key={b} name={`ui_boon_${b}` as ImgKey} size={16} />
              ))}
            </View>
          )}
          {g.relics.length > 0 && (
            <View style={styles.pips}>
              {g.relics.map((r) => (
                <Sprite key={r} name={`relics_${r}` as ImgKey} size={16} />
              ))}
            </View>
          )}
          {g.heroes.filter((p) => p.slot !== h.slot).map((p) => (
            <Teammate key={p.slot} p={p} />
          ))}
        </View>
      </View>
      <View style={[styles.topRight, { right: 8 + safe.right, top: 16 + safe.top }]} pointerEvents="none">
        <Sprite name="items_coin" size={20} />
        <PixelText size={10} color={COLORS.gold} style={{ marginRight: 14 }}>
          {g.coins}
        </PixelText>
        {g.lamon > 0 && (
          // lamon ng buwan: how much moon is left before the creatures grow wilder
          <PixelText size={9} color={g.galit ? COLORS.red : COLORS.light} style={{ marginRight: 14 }}>
            {`BUWAN ${Math.max(0, Math.round(100 - (g.lamon / (LAMON_STEP * LAMON_MAX)) * 100))}%${g.galit ? ` GALIT ${g.galit}` : ''}`}
          </PixelText>
        )}
        <PixelText size={9} style={{ marginRight: 52 }}>
          {g.run.mode === 'voyage' ? `${stageLabel(g)}  ${g.stage}/${g.route.length - 1}` : g.route.length > 1 ? `${stageLabel(g)}  PULO ${g.stage + 1}/${g.route.length}` : stageLabel(g)}
        </PixelText>
      </View>
      {!!objective(g, slot) && (
        <PixelText size={7} color={COLORS.text} style={{ position: 'absolute', right: 60 + safe.right, top: 40 + safe.top, textAlign: 'right' }}>
          {objective(g, slot)}
        </PixelText>
      )}
      {button('ui_btn_pause', pauseBtn)}
      {g.combo.n >= 2 && (() => {
        // sunod-sunod: the chain, its tier's call, and the time left to keep it going
        const tier = comboTier(g.combo.n);
        const color = tier ? COMBO_TIERS[tier - 1].color : COLORS.text;
        const fresh = Math.max(0, g.combo.t - (COMBO_TIME - 0.15)) / 0.15; // pops on each new kill
        return (
          <View pointerEvents="none" style={[styles.combo, { right: 12 + safe.right, top: 52 + safe.top }]}>
            <PixelText size={18 + tier * 2} color={color} style={{ transform: [{ scale: 1 + fresh * 0.35 }] }}>
              {`x${g.combo.n}`}
            </PixelText>
            <PixelText size={7} color={color}>
              {tier ? COMBO_TIERS[tier - 1].name : 'SUNOD'}
            </PixelText>
            <View style={[styles.lampTrack, { width: 56, height: 4, marginTop: 3 }]}>
              <View style={[styles.lampFill, { width: `${(g.combo.t / COMBO_TIME) * 100}%`, backgroundColor: color }]} />
            </View>
          </View>
        );
      })()}

      {stop.kind === 'survive' && g.timer > 0 && (
        <View pointerEvents="none" style={[styles.bossBar, { left: W * 0.3, width: W * 0.4 }]}>
          <PixelText size={8} color={COLORS.gold}>
            {`HOLD UNTIL DAWN  ${Math.floor(g.timer / 60)}:${String(Math.ceil(g.timer % 60) % 60).padStart(2, '0')}`}
          </PixelText>
          <View style={styles.bossTrack}>
            <View style={[styles.lampFill, { width: `${(1 - g.timer / (stop.seconds ?? 1)) * 100}%`, backgroundColor: COLORS.light }]} />
          </View>
        </View>
      )}
      {stop.kind === 'endless' && !bossInfo && (
        <View pointerEvents="none" style={[styles.bossBar, { left: W * 0.3, width: W * 0.4 }]}>
          <PixelText size={10} color={COLORS.gold}>{`ALON ${g.wave}`}</PixelText>
        </View>
      )}
      {bossInfo && boss && (
        <View pointerEvents="none" style={[styles.bossBar, { left: W * 0.3, width: W * 0.4 }]}>
          <PixelText size={8} color={bossInfo.dazed ? COLORS.gold : '#ff8a7a'}>
            {`${bossInfo.title} · ${bossInfo.phase}`}
          </PixelText>
          <View style={styles.bossTrack}>
            <View style={[styles.lampFill, { width: `${(Math.max(0, boss.hp) / boss.maxHp) * 100}%`, backgroundColor: bossInfo.dazed ? COLORS.gold : COLORS.red }]} />
            {bossInfo.notches.map((p) => (
              <View key={p} style={[styles.bossNotch, { left: `${p}%` }]} />
            ))}
          </View>
          {g.gongs.length > 0 && (
            <View style={[styles.pips, { marginTop: 3 }]}>
              {g.gongs.map((x) => (
                <Sprite key={x.id} name="deco_agung" size={14} style={{ opacity: x.rung > 0 ? 1 : 0.35 }} />
              ))}
            </View>
          )}
        </View>
      )}

      {/* controls */}
      {stick ? (
        <>
          <Image source={IMG.ui_joystick_base} fadeDuration={0} style={[styles.abs, { left: stick.ox - 60, top: stick.oy - 60, width: 120, height: 120 }]} />
          <Image source={IMG.ui_joystick_knob} fadeDuration={0} style={[styles.abs, { left: stick.kx - 26, top: stick.ky - 26, width: 52, height: 52 }]} />
        </>
      ) : (
        <View pointerEvents="none" style={[styles.abs, { left: 40 + safe.left, bottom: 30 + safe.bottom, opacity: 0.3 }]}>
          <Image source={IMG.ui_joystick_base} fadeDuration={0} style={{ width: 120, height: 120 }} />
        </View>
      )}
      {button('ui_btn_attack', attackBtn, input.attack ? 0.75 : 1)}
      {button('ui_btn_dodge', dodgeBtn, h.dodgeCd > 0 ? 0.45 : 1)}
      {chargeFill(skillBtn, lightFrac, h.def.color, 'sk')}
      {chargeFill(ultBtn, h.ult / ULT_MAX, h.def.color, 'ul')}
      {ready && (
        // a ready skill glows in its hero's color
        <View
          pointerEvents="none"
          style={[styles.abs, { left: skillBtn.x - skillBtn.r, top: skillBtn.y - skillBtn.r, width: skillBtn.r * 2, height: skillBtn.r * 2, borderRadius: skillBtn.r, backgroundColor: h.def.color, opacity: 0.25 + 0.2 * Math.sin(g.time * 8), transform: [{ scale: 1.15 + 0.08 * Math.sin(g.time * 8) }] }]}
        />
      )}
      {button(`ui_skill_${h.def.id}` as ImgKey, skillBtn, ready ? 1 : 0.4, ready ? 1 + 0.06 * Math.sin(g.time * 8) : 1)}
      {button('ui_btn_ult', ultBtn, ultReady ? 1 : 0.35, ultReady ? 1 + 0.08 * Math.sin(g.time * 10) : 1)}
      <View pointerEvents="none" style={[styles.abs, { left: skillBtn.x - 50, top: skillBtn.y - skillBtn.r - 12, width: 100, alignItems: 'center' }]}>
        <PixelText size={6} color={ready ? h.def.color : COLORS.dim}>
          {h.def.skill.name.toUpperCase()}
        </PixelText>
      </View>
      <View pointerEvents="none" style={[styles.abs, { left: ultBtn.x - 50, top: ultBtn.y + ultBtn.r, width: 100, alignItems: 'center' }]}>
        <PixelText size={6} color={ultReady ? '#ff8ad8' : COLORS.dim}>
          {ultReady ? h.def.ult.name.toUpperCase() : `${Math.floor((h.ult / ULT_MAX) * 100)}%`}
        </PixelText>
      </View>
      {!ready && (
        <View pointerEvents="none" style={[styles.abs, { left: skillBtn.x - 24, top: skillBtn.y - 8, width: 48, alignItems: 'center' }]}>
          <PixelText size={9}>{`${Math.floor(lightFrac * 100)}%`}</PixelText>
        </View>
      )}

      {/* the dambana: choose a blessing */}
      {h.choice && (
        <View style={[styles.overlay, { paddingTop: 16 + safe.top, paddingBottom: 16 + safe.bottom, paddingLeft: 16 + safe.left, paddingRight: 16 + safe.right }]}>
          <BaybayinText size={20} color={COLORS.light}>ᜇᜋ᜔ᜊᜈ</BaybayinText>
          <PixelText size={14} color={COLORS.gold}>
            DAMBANA
          </PixelText>
          <PixelText size={8} color={COLORS.text} style={{ marginBottom: 12 }}>
            An old god answers your offering. Choose one blessing.
          </PixelText>
          <View style={styles.cards}>
            {h.choice.map((id, i) => {
              const b = BOONS[id];
              return (
                <Pressable key={id} onPress={() => choose(id)} style={({ pressed }) => [styles.card, pressed && { borderColor: COLORS.gold }]}>
                  <Sprite name={`ui_boon_${id}` as ImgKey} size={48} />
                  <PixelText size={11} color={COLORS.gold} style={{ marginTop: 6 }}>
                    {b.deity}
                  </PixelText>
                  <PixelText size={7} color={COLORS.dim} shadow={false} style={{ textAlign: 'center' }}>
                    {b.domain}
                  </PixelText>
                  <PixelText size={8} color={COLORS.light} style={{ marginTop: 6 }}>
                    {b.name}
                  </PixelText>
                  <PixelText size={7} shadow={false} style={{ textAlign: 'center' }}>
                    {b.desc}
                  </PixelText>
                  {Platform.OS === 'web' && (
                    <PixelText size={7} color={COLORS.dim} shadow={false} style={{ marginTop: 4 }}>
                      {`[${i + 1}]`}
                    </PixelText>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {coop && !h.choice && g.boat && g.heroes.some((p) => p.choice) && (
        <View pointerEvents="none" style={[styles.banner, { top: H * 0.7 }]}>
          <PixelText size={8} color={COLORS.dim}>
            Waiting at the dambana for your crew to choose…
          </PixelText>
        </View>
      )}

      {h.down && !g.result && (
        <View pointerEvents="none" style={[styles.banner, { top: H * 0.62 }]}>
          <PixelText size={12} color="#ff8a7a">
            {h.gone ? 'YOU LEFT THE GAME' : 'YOU ARE DOWN'}
          </PixelText>
          {!h.gone && (
            <PixelText size={8} color={COLORS.text}>
              A teammate standing beside you will lift you up.
            </PixelText>
          )}
        </View>
      )}

      {lost && (
        <View style={[styles.overlay, { paddingTop: 16 + safe.top, paddingBottom: 16 + safe.bottom, paddingLeft: 16 + safe.left, paddingRight: 16 + safe.right }]}>
          <Panel style={{ alignItems: 'center', padding: 24, maxWidth: 420 }}>
            <PixelText size={14} color={COLORS.gold} style={{ marginBottom: 8 }}>
              THE TIDE PARTED US
            </PixelText>
            <PixelText size={8} style={{ marginBottom: 16, textAlign: 'center' }}>
              {lost}
            </PixelText>
            <PixelButton label="RETURN TO TONDO" onPress={onQuit} style={{ width: 220 }} />
          </Panel>
        </View>
      )}

      {g.dialog && (() => {
        const line = g.dialog.lines[g.dialog.i];
        const left = line.side === 'left';
        const enemy = line.speaker === 'BAKUNAWA';
        return (
          <View pointerEvents="none" style={[styles.dialogWrap, { paddingTop: 16 + safe.top, paddingBottom: 16 + safe.bottom, paddingLeft: 16 + safe.left, paddingRight: 16 + safe.right }]}>
            {link?.role !== 'client' && (
              <View style={[styles.skip, { top: 12 + safe.top, right: 12 + safe.right }]}>
                <PixelText size={8} color={COLORS.light}>
                  LAKTAWAN ▸▸
                </PixelText>
              </View>
            )}
            <View style={[styles.dialog, { flexDirection: left ? 'row' : 'row-reverse' }]}>
              <Image source={IMG[line.portrait]} fadeDuration={0} resizeMode="stretch" style={styles.dialogPortrait} />
              <View style={{ flex: 1, marginHorizontal: 12 }}>
                <PixelText size={11} color={enemy ? '#ff8a7a' : COLORS.light} style={{ textAlign: left ? 'left' : 'right' }}>
                  {line.speaker}
                </PixelText>
                <PixelText size={9} shadow={false} style={{ textAlign: left ? 'left' : 'right' }}>
                  {line.text.slice(0, typedChars(g))}
                </PixelText>
                <PixelText size={7} color={COLORS.dim} shadow={false} style={{ marginTop: 4, textAlign: left ? 'right' : 'left' }}>
                  {`${g.dialog.i + 1}/${g.dialog.lines.length}  ${typedChars(g) >= line.text.length ? (Math.floor(Date.now() / 400) % 2 ? '▸' : ' ') : '…'}`}
                </PixelText>
              </View>
            </View>
          </View>
        );
      })()}

      {paused && (
        <View style={[styles.overlay, { paddingTop: 16 + safe.top, paddingBottom: 16 + safe.bottom, paddingLeft: 16 + safe.left, paddingRight: 16 + safe.right }]}>
          <Panel style={{ alignItems: 'center', padding: 24 }}>
            <PixelText size={16} color={COLORS.gold} style={{ marginBottom: 18 }}>
              PAUSED
            </PixelText>
            {coop && (
              <PixelText size={7} color={COLORS.dim} style={{ marginTop: -10, marginBottom: 12 }}>
                The others are still fighting.
              </PixelText>
            )}
            <PixelButton label="RESUME" onPress={() => setPause(false)} style={{ marginBottom: 10, width: 200 }} />
            <PixelButton
              label={muted ? 'SOUND: OFF' : 'SOUND: ON'}
              onPress={() => {
                setMuted(!muted);
                setMutedSave(!muted);
                setMutedState(!muted);
              }}
              color="#2c5a60"
              style={{ marginBottom: 10, width: 200 }}
            />
            <PixelButton label={coop ? 'LEAVE THE GAME' : 'RETURN TO TONDO'} onPress={onQuit} color="#5a4a78" style={{ width: 200 }} />
          </Panel>
        </View>
      )}
    </View>
  );

  function hazardView(z: Hazard) {
    const k = 1 - z.t / z.max; // 0 when placed, 1 when it goes off
    if (z.kind === 'pool') {
      return (
        <View key={`z${z.id}`} style={{ position: 'absolute', left: (z.x - z.r) * s, top: (z.y - z.r * 0.6) * s, width: z.r * 2 * s, height: z.r * 1.2 * s, borderRadius: z.r * s, backgroundColor: 'rgba(98,178,74,0.45)', borderWidth: s, borderColor: 'rgba(42,106,58,0.9)' }} />
      );
    }
    if (z.kind === 'jar') {
      const shake = Math.sin(g.time * 40) * k * 1.5;
      return (
        <View key={`z${z.id}`} style={{ position: 'absolute', left: (z.x - 5 + shake) * s, top: (z.y - 7) * s, width: 10 * s, height: 12 * s, borderRadius: 4 * s, backgroundColor: '#5c3820', borderWidth: s, borderColor: '#0c161c' }} />
      );
    }
    // a boulder or a shell, falling from the sky onto its mark
    const drop = (1 - k) * 60;
    return (
      <View key={`z${z.id}`} style={StyleSheet.absoluteFill}>
        {sprite(z.kind === 'boulder' ? 'tiles_boulder' : 'projectiles_shot_ball', z.x, z.y - drop, z.kind === 'boulder' ? 18 : 8)}
      </View>
    );
  }

  /** Telegraphs: a bite's path, where it will surface, and the tidal wave's wall with its gap. */
  function markView(m: Mark) {
    const pulse = 0.25 + 0.25 * Math.abs(Math.sin(g.time * 14));
    const fresh = 1 - m.t / m.max;
    if (m.kind === 'line') {
      const len = dist(m.x, m.y, m.x2, m.y2);
      const deg = (Math.atan2(m.y2 - m.y, m.x2 - m.x) * 180) / Math.PI;
      return (
        <View
          key={`m${m.id}`}
          style={{ position: 'absolute', left: ((m.x + m.x2) / 2 - len / 2) * s, top: ((m.y + m.y2) / 2 - m.w / 2) * s, width: len * s, height: m.w * s, borderRadius: (m.w / 2) * s, backgroundColor: `rgba(214,58,48,${pulse})`, borderWidth: s, borderColor: 'rgba(255,90,70,0.9)', transform: [{ rotate: `${deg}deg` }] }}
        />
      );
    }
    if (m.kind === 'ring') {
      const r = m.w * (0.6 + 0.4 * ((g.time * 2) % 1));
      return (
        <View
          key={`m${m.id}`}
          style={{ position: 'absolute', left: (m.x - r) * s, top: (m.y - r * 0.6) * s, width: r * 2 * s, height: r * 1.2 * s, borderRadius: r * s, borderWidth: 1.5 * s, borderColor: `rgba(214,255,238,${0.4 + 0.5 * fresh})` }}
        />
      );
    }
    const gap = 26;
    const band = { position: 'absolute' as const, left: (m.x - m.w / 2) * s, width: m.w * s, backgroundColor: `rgba(214,58,48,${pulse})` };
    return (
      <View key={`m${m.id}`} style={StyleSheet.absoluteFill}>
        <View style={[band, { top: 0, height: (m.y2 - gap) * s }]} />
        <View style={[band, { top: (m.y2 + gap) * s, height: (ROOM_H - m.y2 - gap) * s }]} />
      </View>
    );
  }

  /** A power button filling from the bottom in its hero's color as the power charges. */
  function chargeFill(b: { x: number; y: number; r: number }, frac: number, color: string, key: string) {
    const f = Math.max(0, Math.min(1, frac));
    return (
      <View key={key} pointerEvents="none" style={[styles.abs, { left: b.x - b.r, top: b.y - b.r, width: b.r * 2, height: b.r * 2, borderRadius: b.r, overflow: 'hidden', borderWidth: 2, borderColor: f >= 1 ? color : 'rgba(8,18,24,0.6)' }]}>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${f * 100}%`, backgroundColor: color, opacity: 0.45 }} />
      </View>
    );
  }

  function button(key: ImgKey, b: { x: number; y: number; r: number }, opacity = 1, scale = 1) {
    return (
      <Image
        key={key}
        source={IMG[key]}
        fadeDuration={0}
        style={[styles.abs, { left: b.x - b.r, top: b.y - b.r, width: b.r * 2, height: b.r * 2, opacity, transform: [{ scale }] }]}
      />
    );
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SEA },
  abs: { position: 'absolute' },
  banner: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  hud: { position: 'absolute', left: 8, top: 8, flexDirection: 'row', alignItems: 'flex-start' },
  medal: { width: 56, height: 56 },
  medalFrame: { position: 'absolute', width: 56, height: 56 },
  medalPortrait: { position: 'absolute', left: 12, top: 10, width: 32, height: 32 },
  pips: { flexDirection: 'row', gap: 2 },
  mate: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  matePortrait: { width: 18, height: 18, borderWidth: 1 },
  lamp: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  lampTrack: { width: 84, height: 8, backgroundColor: 'rgba(8,18,24,0.8)', borderWidth: 1, borderColor: '#7a5a2a' },
  lampFill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  topRight: { position: 'absolute', right: 8, top: 16, flexDirection: 'row', alignItems: 'center' },
  combo: { position: 'absolute', alignItems: 'flex-end' },
  bossBar: { position: 'absolute', top: 10, alignItems: 'center' },
  bossNotch: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: '#0c161c' },
  bossTrack: { height: 10, alignSelf: 'stretch', backgroundColor: '#0c161c', borderWidth: 2, borderColor: '#7e1e22', marginTop: 2 },
  bubble: { position: 'absolute', padding: 6, backgroundColor: 'rgba(8,18,24,0.92)', borderWidth: 2, borderColor: '#ffe882' },
  overlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5,10,18,0.78)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  cards: { flexDirection: 'row', gap: 12 },
  card: { width: 170, alignItems: 'center', padding: 12, backgroundColor: 'rgba(20,16,34,0.95)', borderWidth: 3, borderColor: '#b07a30' },
  skip: { position: 'absolute', paddingHorizontal: 10, paddingVertical: 6, borderWidth: 2, borderColor: COLORS.edge, backgroundColor: 'rgba(8,18,24,0.85)' },
  dialogWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, top: 0, justifyContent: 'flex-end', padding: 16, backgroundColor: 'rgba(5,12,16,0.45)' },
  dialog: { alignItems: 'center', padding: 12, backgroundColor: 'rgba(8,18,24,0.95)', borderWidth: 3, borderColor: '#ffba48' },
  dialogPortrait: { width: 84, height: 84, borderWidth: 2, borderColor: '#2c4a50', backgroundColor: '#1c3a40' },
});
