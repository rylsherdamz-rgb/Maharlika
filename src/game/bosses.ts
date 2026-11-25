import { BossType, ENEMIES } from './data';
import {
  addFx,
  addHazard,
  addMark,
  addText,
  boxFree,
  CENTER,
  dist,
  Enemy,
  Game,
  hurtHero,
  moveBody,
  nearestHero,
  pick,
  rand,
  randomFloor,
  ROOM_H,
  ROOM_W,
  sfx,
  shoot,
  spawnEnemy,
  TILE,
} from './engine';

/**
 * The great spirits who fight on land: the Aswang, the Mambabarang, the Bungisngis and Oryol.
 * Each has two phases (the second at half health) and a handful of moves, every one shown on
 * the ground before it lands.
 */
export interface LandBoss {
  type: Exclude<BossType, 'bakunawa'>;
  phase: 1 | 2;
  mode: 'idle' | 'tele' | 'act' | 'stun' | 'gone';
  t: number; // seconds in the current mode
  move: string;
  count: number; // moves since the last blink (Mambabarang), lunges left (Aswang)
  tx: number; // target point
  ty: number;
  dx: number; // direction of a lunge or charge
  dy: number;
  form: 0 | 1; // the Aswang: villager or hound
  spots: { x: number; y: number }[]; // where jars or pools will appear
  /** The Aswang's salt sacks, the Mambabarang's bamboo tubes: what its own story beats it with. */
  props: BossProp[];
  salt: { id: number; x: number; y: number; t: number }[]; // salt spilled on the ground, seconds left
  regrow: number; // seconds until spent props come back
  sung: number; // blows Oryol has taken while drawing breath for her song
  armed: boolean; // the props are out (once the fight's opening words are done)
  why: string; // what set it reeling, for the boss bar: NATISOD, NAPASO, WALANG BANTAY, NAPUTOL
}

/** A thing in a great spirit's arena the crew can strike. `hp` counts blows, not damage. */
export interface BossProp {
  id: number;
  kind: 'sack' | 'tube';
  x: number;
  y: number;
  hp: number;
  cd: number; // a moment between blows, so one swing or one spread of shots counts once
}

const PROP_HP = { sack: 1, tube: 4 };
const SALT_TIME = 9; // seconds a spilled circle of salt lasts
export const SALT_R = 18;
const GUARD = 0.35; // what a blow does to the Mambabarang while any of his tubes stands
const REGROW = [9, 6]; // seconds before spent sacks and tubes come back, by phase
const SONG_BREAK = 2; // blows that break Oryol's song while she draws breath
const REEL = 2.5; // seconds a great spirit reels (and takes double from every blow)

/** What the crew is told when each spirit's counter appears. */
const COUNTER: Record<LandBoss['type'], [string, string]> = {
  aswang: ['ASIN', 'Salt burns her. Break a sack and let her cross it.'],
  mambabarang: ['ANG MGA BUMBONG', 'His beetles guard him while the bamboo tubes stand. Break them.'],
  oryol: ['PUTULIN ANG AWIT', 'Strike her as she draws breath, and the song breaks.'],
  bungisngis: ['ANG HIGANTE', 'He charges blind. Stand before a rock and step aside.'],
};

type Move = { tele: number; act: number };
const MOVES: Record<LandBoss['type'], Record<string, Move>> = {
  aswang: { curse: { tele: 0.6, act: 0.35 }, shift: { tele: 0.55, act: 0.1 }, lunge: { tele: 0.5, act: 0.4 }, howl: { tele: 0.6, act: 0.1 }, pounce: { tele: 0.8, act: 0.35 } },
  mambabarang: { swarm: { tele: 0.6, act: 0.1 }, jars: { tele: 0.4, act: 0.1 }, spiral: { tele: 0.4, act: 1.6 }, blink: { tele: 0.5, act: 0.1 }, summon: { tele: 0.5, act: 0.1 } },
  bungisngis: { stomp: { tele: 0.7, act: 0.1 }, boulder: { tele: 0.35, act: 0.1 }, charge: { tele: 0.8, act: 1.4 }, laugh: { tele: 0.5, act: 0.75 } },
  oryol: { song: { tele: 1.0, act: 0.1 }, tail: { tele: 0.4, act: 0.8 }, pools: { tele: 0.7, act: 0.1 }, dash: { tele: 0.4, act: 0.5 }, summon: { tele: 0.5, act: 0.1 } },
};
const PLAN: Record<LandBoss['type'], [string[], string[]]> = {
  aswang: [['curse', 'shift', 'lunge'], ['lunge', 'howl', 'pounce', 'lunge']],
  mambabarang: [['swarm', 'jars', 'spiral'], ['swarm', 'jars', 'spiral', 'summon']],
  bungisngis: [['stomp', 'boulder', 'charge'], ['stomp', 'boulder', 'charge', 'laugh']],
  oryol: [['song', 'tail', 'pools'], ['song', 'tail', 'pools', 'dash', 'summon']],
};
const PAUSE = [0.8, 0.5]; // breath between moves, by phase

export function newLandBoss(type: BossType): LandBoss {
  return { type: type as LandBoss['type'], phase: 1, mode: 'idle', t: -0.6, move: '', count: 0, tx: 0, ty: 0, dx: 0, dy: 0, form: 0, spots: [], props: [], salt: [], regrow: 0, sung: 0, armed: false, why: '' };
}

/** Everything in great spirits' arenas that can still be struck. */
export function bossProps(g: Game): BossProp[] {
  const out: BossProp[] = [];
  for (const e of g.enemies) if (e.lb && e.hp > 0) for (const p of e.lb.props) if (p.hp > 0) out.push(p);
  return out;
}

/** Sacks or tubes in a ring around the middle of the arena, clear of rocks and of the crew. */
function placeProps(g: Game, b: LandBoss) {
  const kind = b.type === 'aswang' ? 'sack' : b.type === 'mambabarang' ? 'tube' : null;
  if (!kind) return;
  const n = 3;
  const base = Math.random() * Math.PI * 2;
  b.props = [];
  for (let i = 0; i < n; i++) {
    const a = base + (i / n) * Math.PI * 2;
    let p = { x: CENTER.x + Math.cos(a) * 80, y: CENTER.y + Math.sin(a) * 48 };
    for (let k = 0; k < 12 && !boxFree(g, p.x, p.y, 7); k++) p = spotNear(g, p.x, p.y, 14 + k * 4);
    b.props.push({ id: g.nextId++, kind, x: p.x, y: p.y, hp: PROP_HP[kind], cd: 0 });
    addFx(g, 'ring', p.x, p.y, 0.5);
  }
}

/** The moment a great spirit reels: its move is broken off, and every blow does double. */
function reel(g: Game, e: Enemy, b: LandBoss, text: string, why: string) {
  setMode(b, 'stun');
  b.why = why;
  b.t = 2.5 - REEL;
  g.marks = g.marks.filter((m) => dist(m.x, m.y, e.x, e.y) > 4); // its own telegraph is gone
  addText(g, e.x, e.y - 24, text, '#ffe882');
  addFx(g, 'boom', e.x, e.y, 0.4);
  g.shake = Math.max(g.shake, 0.45);
  sfx(g, 'stun');
}

/** A hero strikes a sack or a tube. */
export function strikeProp(g: Game, p: BossProp) {
  if (p.hp <= 0 || p.cd > 0) return;
  p.cd = 0.12;
  p.hp--;
  addFx(g, 'hit', p.x, p.y - 6, 0.18);
  const owner = g.enemies.find((e) => e.lb?.props.includes(p));
  const b = owner?.lb;
  if (!owner || !b) return;
  if (p.kind === 'sack') {
    // the sack bursts, and its salt lies in a circle on the ground
    b.salt.push({ id: g.nextId++, x: p.x, y: p.y, t: SALT_TIME });
    addFx(g, 'sparkle', p.x, p.y - 4, 0.5);
    addText(g, p.x, p.y - 14, 'ASIN!', '#ffffff');
    sfx(g, 'splash');
    return;
  }
  sfx(g, p.hp > 0 ? 'hit' : 'slam');
  if (p.hp > 0) return;
  addText(g, p.x, p.y - 16, 'BASAG!', '#9be36d');
  // the beetles kept in it scatter, harmless now
  addFx(g, 'boom', p.x, p.y - 6, 0.35);
  if (b.props.every((x) => x.hp <= 0) && b.mode !== 'gone') {
    g.banner = { text: 'BASAG ANG MGA BUMBONG', sub: 'His guard is broken. Strike now!', t: 2 };
    reel(g, owner, b, 'WALANG BANTAY!', 'WALANG BANTAY');
  }
}

/** How much of a blow lands on a great spirit: the Mambabarang's beetles take most of it while a tube stands. */
export function landBossGuard(e: Enemy) {
  const b = e.lb;
  if (!b || b.type !== 'mambabarang' || b.mode === 'stun') return 1;
  return b.props.some((p) => p.hp > 0) ? GUARD : 1;
}

/** A hero's blow has landed on a great spirit. */
export function landBossHurt(g: Game, e: Enemy) {
  const b = e.lb;
  if (!b || e.hp <= 0) return;
  // Oryol draws breath for her song: two blows then, and it breaks
  if (b.type === 'oryol' && b.move === 'song' && b.mode === 'tele' && ++b.sung >= SONG_BREAK) {
    g.banner = { text: 'NAPUTOL ANG AWIT', sub: 'The song is broken. She reels!', t: 1.8 };
    reel(g, e, b, 'NAPUTOL!', 'NAPUTOL ANG AWIT');
  }
}

/** Salt, sacks and tubes: their clocks, and the Aswang burning where she crosses salt. */
function updateProps(g: Game, e: Enemy, b: LandBoss, dt: number) {
  for (const p of b.props) p.cd = Math.max(0, p.cd - dt);
  for (const s of b.salt) s.t -= dt;
  b.salt = b.salt.filter((s) => s.t > 0);
  if (b.type === 'aswang' && b.mode !== 'stun') {
    const burnt = b.salt.find((s) => dist(s.x, s.y, e.x, e.y) < SALT_R + 4);
    if (burnt) {
      b.salt = b.salt.filter((s) => s !== burnt);
      for (let i = 0; i < 6; i++) addFx(g, 'sparkle', e.x + rand(-8, 8), e.y - rand(0, 16), 0.5);
      reel(g, e, b, 'NAPASO SA ASIN!', 'NAPASO');
      return;
    }
  }
  // spent sacks (and their salt) or broken tubes come back after a while
  const spent = b.props.length > 0 && b.props.every((p) => p.hp <= 0) && b.salt.length === 0;
  if (!spent) return;
  if (b.regrow <= 0) b.regrow = REGROW[b.phase - 1];
  b.regrow -= dt;
  if (b.regrow <= 0) {
    placeProps(g, b);
    if (b.type === 'mambabarang') addText(g, e.x, e.y - 24, 'TUMUBO MULI', '#9be36d');
  }
}

/** Which sprite frame the screen should draw for a land boss. */
export function landBossFrame(b: LandBoss, anim: number) {
  const casting = b.mode === 'tele' || b.mode === 'act';
  switch (b.type) {
    case 'aswang':
      return b.form === 1 ? 2 + anim : anim;
    case 'mambabarang':
      return casting ? 2 : anim;
    case 'bungisngis':
      return casting && b.move !== 'laugh' ? 2 : anim;
    case 'oryol':
      return casting && b.move === 'song' ? 2 : anim;
  }
}

function setMode(b: LandBoss, mode: LandBoss['mode']) {
  b.mode = mode;
  b.t = 0;
}

function ring(g: Game, e: Enemy, n: number, speed: number, off = 0, sprite: 'shot_enemy' | 'shot_star' | 'shot_bug' = 'shot_enemy') {
  for (let i = 0; i < n; i++) shoot(g, e.x, e.y, off + (i / n) * Math.PI * 2, speed, 1, false, sprite, 3);
}

/** A free spot `r` pixels from (x, y), or anywhere open if there is none. */
function spotNear(g: Game, x: number, y: number, r: number) {
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (px > TILE && px < ROOM_W - TILE && py > TILE && py < ROOM_H - TILE && boxFree(g, px, py, 8)) return { x: px, y: py };
  }
  return randomFloor(g, 40);
}

function minions(g: Game) {
  return g.enemies.filter((x) => !ENEMIES[x.type].boss).length;
}

function startMove(g: Game, e: Enemy, b: LandBoss) {
  const h = nearestHero(g, e.x, e.y);
  const options = PLAN[b.type][b.phase - 1].filter((m) => m !== b.move || PLAN[b.type][b.phase - 1].length < 2);
  b.move = b.type === 'mambabarang' && b.count >= 2 ? 'blink' : pick(options);
  if (b.move === 'summon' && minions(g) > 3) b.move = 'swarm' in MOVES[b.type] ? 'swarm' : 'tail';
  if (b.move === 'howl' && minions(g) > 4) b.move = 'pounce';
  setMode(b, 'tele');
  if (b.move === 'song') b.sung = 0;
  const d = dist(h.x, h.y, e.x, e.y) || 1;
  b.dx = (h.x - e.x) / d;
  b.dy = (h.y - e.y) / d;
  const tele = MOVES[b.type][b.move].tele / (b.phase === 2 ? 1.25 : 1);
  switch (b.move) {
    case 'lunge':
      addMark(g, 'line', e.x, e.y, e.x + b.dx * 120, e.y + b.dy * 120, 16, tele);
      if (b.count <= 0) b.count = b.phase === 2 ? 3 : 1;
      break;
    case 'charge':
      addMark(g, 'line', e.x, e.y, e.x + b.dx * 220, e.y + b.dy * 220, 24, tele);
      break;
    case 'dash':
      addMark(g, 'line', e.x, e.y, e.x + b.dx * 130, e.y + b.dy * 130, 18, tele);
      break;
    case 'shift':
    case 'blink': {
      const p = b.move === 'blink' ? spotNear(g, CENTER.x, CENTER.y, rand(40, 90)) : spotNear(g, h.x, h.y, 50);
      b.tx = p.x;
      b.ty = p.y;
      addMark(g, 'ring', p.x, p.y, 0, 0, 16, tele);
      break;
    }
    case 'pounce':
      b.tx = h.x;
      b.ty = h.y;
      addMark(g, 'ring', h.x, h.y, 0, 0, 28, tele);
      break;
    case 'stomp':
      addMark(g, 'ring', e.x, e.y, 0, 0, 50, tele);
      break;
    case 'song':
      addMark(g, 'ring', e.x, e.y, 0, 0, 72, tele);
      break;
    case 'jars':
    case 'pools': {
      const n = b.phase === 2 ? 5 : 3;
      b.spots = [];
      for (let i = 0; i < n; i++) {
        const target = pick(g.heroes.filter((x) => !x.down).length ? g.heroes.filter((x) => !x.down) : g.heroes);
        const p = spotNear(g, target.x, target.y, rand(0, 40));
        b.spots.push(p);
        if (b.move === 'pools') addMark(g, 'ring', p.x, p.y, 0, 0, 16, tele);
      }
      break;
    }
  }
  if (b.move !== 'tail' && b.move !== 'spiral') sfx(g, b.type === 'bungisngis' && b.move === 'laugh' ? 'roar' : 'summon');
}

/** The moment a move lands (once), then whatever it keeps doing while it lasts. */
function act(g: Game, e: Enemy, b: LandBoss, dt: number, first: boolean) {
  const h = nearestHero(g, e.x, e.y);
  switch (b.move) {
    case 'curse':
      if (first) ring(g, e, 14, 62);
      if (b.t >= 0.3 && b.t - dt < 0.3) ring(g, e, 14, 48, 0.22);
      break;
    case 'shift':
    case 'blink':
      if (first) {
        addFx(g, 'boom', e.x, e.y, 0.3);
        e.x = b.tx;
        e.y = b.ty;
        if (b.move === 'blink') b.count = 0;
        else ring(g, e, 8, 55);
      }
      break;
    case 'lunge':
    case 'dash': {
      const speed = b.move === 'lunge' ? 300 : 260;
      moveBody(g, e, b.dx * speed * dt, b.dy * speed * dt, 9);
      break;
    }
    case 'howl':
      if (first) {
        ring(g, e, 16, 70);
        for (let i = 0; i < 3; i++) {
          const p = spotNear(g, e.x, e.y, 30);
          spawnEnemy(g, 'tiyanak', p.x, p.y);
        }
        addText(g, e.x, e.y - 22, 'AWOOO!', '#ff8a7a');
      }
      break;
    case 'pounce': {
      const k = Math.min(1, b.t / MOVES.aswang.pounce.act);
      e.x += (b.tx - e.x) * k;
      e.y += (b.ty - e.y) * k;
      if (b.t + dt >= MOVES.aswang.pounce.act) {
        for (const o of g.heroes) if (dist(o.x, o.y, b.tx, b.ty) < 28) hurtHero(g, o, 2);
        ring(g, e, 10, 70);
        g.shake = 0.35;
        sfx(g, 'slam');
      }
      break;
    }
    case 'swarm':
      if (first) {
        // the beetles pour from his standing tubes; with none left, from his own sleeves
        const tubes = b.props.filter((p) => p.hp > 0);
        const from = tubes.length ? tubes : [e];
        const n = Math.ceil((b.phase === 2 ? 8 : 5) / from.length);
        for (const o of from)
          for (let i = 0; i < n; i++) {
            const s = shoot(g, o.x, o.y - 6, (i / n) * Math.PI * 2 + rand(0, 1), 58, 1, false, 'shot_bug', 3);
            s.homing = 1.7;
            s.life = 4.5;
          }
      }
      break;
    case 'jars':
      if (first) for (const p of b.spots) {
        addHazard(g, 'jar', p.x, p.y, 0, 1.6, 1);
        addMark(g, 'ring', p.x, p.y, 0, 0, 14, 1.6);
      }
      b.count++;
      break;
    case 'spiral':
      if (Math.floor(b.t / 0.08) !== Math.floor((b.t - dt) / 0.08)) {
        const a = b.t * 6;
        shoot(g, e.x, e.y, a, 70, 1, false, 'shot_bug', 3);
        shoot(g, e.x, e.y, a + Math.PI, 70, 1, false, 'shot_bug', 3);
      }
      if (first) b.count++;
      break;
    case 'summon':
      if (first) {
        for (let i = 0; i < 2; i++) {
          const p = spotNear(g, e.x, e.y, 34);
          spawnEnemy(g, b.type === 'oryol' ? 'santelmo' : 'manananggal', p.x, p.y);
        }
        b.count++;
      }
      break;
    case 'stomp':
      if (first) {
        for (const o of g.heroes) if (dist(o.x, o.y, e.x, e.y) < 50) hurtHero(g, o, 2);
        ring(g, e, 12, 75);
        g.shake = 0.4;
        sfx(g, 'slam');
      }
      break;
    case 'boulder':
      if (first) {
        const n = b.phase === 2 ? 2 : 1;
        for (let i = 0; i < n; i++) {
          const p = i === 0 ? { x: h.x, y: h.y } : spotNear(g, h.x, h.y, 40);
          addHazard(g, 'boulder', p.x, p.y, 24, 1.0, 2);
          addMark(g, 'ring', p.x, p.y, 0, 0, 24, 1.0);
        }
      }
      break;
    case 'charge': {
      const bx = e.x;
      const by = e.y;
      moveBody(g, e, b.dx * 240 * dt, b.dy * 240 * dt, 11);
      if (!first && e.x === bx && e.y === by) {
        // crashed into a rock or the shore: the giant reels, his eye wide open
        setMode(b, 'stun');
        b.why = 'NATISOD';
        addText(g, e.x, e.y - 24, 'NATISOD!', '#ffe882');
        g.shake = 0.5;
        sfx(g, 'stun');
        return true;
      }
      break;
    }
    case 'laugh':
      if (Math.floor(b.t / 0.25) !== Math.floor((b.t - dt) / 0.25) || first) {
        ring(g, e, 10, 65, b.t);
        if (first) addText(g, e.x, e.y - 24, 'HEE HEE HEE!', '#ffe882');
      }
      break;
    case 'song':
      if (first) {
        for (const o of g.heroes) {
          if (!o.down && dist(o.x, o.y, e.x, e.y) < 72) {
            o.slow = 2.5;
            addText(g, o.x, o.y - 14, 'NABIGHANI', '#82eed6');
          }
        }
        ring(g, e, 12, 50, 0, 'shot_star');
        ring(g, e, 12, 36, 0.26, 'shot_star');
      }
      break;
    case 'tail': {
      const base = Math.atan2(h.y - e.y, h.x - e.x);
      if (Math.floor(b.t / 0.05) !== Math.floor((b.t - dt) / 0.05)) {
        const k = b.t / MOVES.oryol.tail.act;
        shoot(g, e.x, e.y, base - 1.2 + 2.4 * k, 110, 1, false, 'shot_enemy', 3);
      }
      break;
    }
    case 'pools':
      if (first) for (const p of b.spots) addHazard(g, 'pool', p.x, p.y, 16, 5, 1);
      break;
  }
  return false;
}

export function updateLandBoss(g: Game, e: Enemy, b: LandBoss, dt: number) {
  const def = ENEMIES[e.type];
  b.t += dt;
  e.t += dt;
  const h = nearestHero(g, e.x, e.y);
  e.facing = h.x < e.x ? -1 : 1;

  // once the opening words and the name card are done, what beats this spirit is laid out, and the crew is told
  if (!b.armed && !g.titleCard) {
    b.armed = true;
    placeProps(g, b);
    const [text, sub] = COUNTER[b.type];
    g.banner = { text, sub, t: 3 };
  }

  // the second phase at half health
  if (b.phase === 1 && e.hp < e.maxHp / 2) {
    b.phase = 2;
    b.form = 1;
    g.bullets = g.bullets.filter((x) => x.fromHero);
    g.shake = 0.5;
    sfx(g, 'roar');
    g.banner = { text: def.boss!.phases[1], sub: PHASE_TWO[b.type], t: 2.4 };
    setMode(b, 'idle');
    // fresh sacks and whole tubes for the second half
    b.salt = [];
    b.regrow = 0;
    placeProps(g, b);
  }

  updateProps(g, e, b, dt);

  if (b.mode === 'stun') {
    if (b.t >= 2.5) setMode(b, 'idle');
    return;
  }
  if (b.mode === 'idle') {
    // between moves: the villager and the giant walk toward you, the serpent circles, the sorcerer hovers
    if (b.type === 'oryol') {
      // as the serpent (the second phase) she is quicker and keeps wider of the crew
      const serpent = b.phase === 2;
      const a = Math.atan2(e.y - CENTER.y, e.x - CENTER.x) + dt * (serpent ? 1.1 : 0.6);
      const tx = CENTER.x + Math.cos(a) * (serpent ? 100 : 80);
      const ty = CENTER.y + Math.sin(a) * (serpent ? 60 : 50);
      moveBody(g, e, (tx - e.x) * (serpent ? 3 : 2) * dt, (ty - e.y) * (serpent ? 3 : 2) * dt, 9);
    } else if (b.type !== 'mambabarang') {
      const d = dist(h.x, h.y, e.x, e.y) || 1;
      const speed = def.speed * (b.form === 1 ? 1.6 : 1);
      if (d > 40) moveBody(g, e, ((h.x - e.x) / d) * speed * dt, ((h.y - e.y) / d) * speed * dt, 9);
    }
    if (b.t >= PAUSE[b.phase - 1]) startMove(g, e, b);
  } else if (b.mode === 'tele') {
    if (b.t >= MOVES[b.type][b.move].tele / (b.phase === 2 ? 1.25 : 1)) setMode(b, 'act');
  } else if (b.mode === 'act') {
    const first = b.t === dt || b.t <= dt + 1e-9;
    if (act(g, e, b, dt, first)) return;
    if (b.t >= MOVES[b.type][b.move].act) {
      // the Aswang chains her lunges
      if (b.move === 'lunge' && --b.count > 0) {
        startMove(g, e, b);
        b.move = 'lunge';
      } else setMode(b, 'idle');
    }
  }

  // touching a great spirit hurts, except while it reels
  for (const o of g.heroes) if (dist(o.x, o.y, e.x, e.y) < def.radius + 5) hurtHero(g, o, def.contact);
}

const PHASE_TWO: Record<LandBoss['type'], string> = {
  aswang: 'The villager is gone. Only the hound remains.',
  mambabarang: 'Every tube is open. The hills crawl.',
  bungisngis: 'The laughing stops being funny.',
  oryol: 'She stops singing for you, and starts singing at you.',
};

const DEFEATED: Record<LandBoss['type'], [string, string]> = {
  aswang: ['NAITABOY ANG ASWANG', 'She flees into the cane fields before dawn finds her.'],
  mambabarang: ['BASAG ANG MGA BUMBONG', 'The bamboo tubes crack; the beetles scatter into the grass.'],
  bungisngis: ['NALINLANG ANG HIGANTE', 'Tricked, as in every story. The giant stumbles off, still giggling.'],
  oryol: ['TUMAHIMIK ANG AWIT', 'The song stops. Oryol remembers whose side she chose in the epic.'],
};

/** A great spirit falls: its creatures scatter, its curses lift. */
export function landBossDefeated(g: Game, e: Enemy) {
  const b = e.lb!;
  b.mode = 'gone';
  b.props = [];
  b.salt = [];
  g.enemies = g.enemies.filter((x) => x === e || ENEMIES[x.type].boss);
  g.bullets = g.bullets.filter((x) => x.fromHero);
  g.hazards = [];
  g.marks = [];
  g.shake = 0.7;
  for (const o of g.heroes) o.slow = 0;
  const [text, sub] = DEFEATED[b.type];
  g.banner = { text, sub, t: 3 };
  addFx(g, 'boom', e.x, e.y, 0.6);
  sfx(g, 'defeat');
}
