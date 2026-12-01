import { BossType, ENEMIES } from './data';
import type * as Engine from './engine';
import { CENTER, dist, pick, rand, ROOM_H, ROOM_W, TILE } from './geometry';

type Enemy = Engine.Enemy;
type Game = Engine.Game;
type Hero = Engine.Hero;

/**
 * What the great spirits do to the world, lent by the engine when it loads (bindWorld). Importing
 * these from engine.ts directly would make the two modules require each other in a cycle.
 */
type World = Pick<typeof Engine, 'addFx' | 'addHazard' | 'addMark' | 'addText' | 'boxFree' | 'hurtHero' | 'moveBody' | 'nearestHero' | 'randomFloor' | 'sfx' | 'shoot' | 'spawnEnemy'>;
let W: World;
export function bindWorld(world: World) {
  W = world;
}

/**
 * The great spirits who fight on land: the Aswang, the Mambabarang, the Bungisngis, Oryol and the
 * Berberoka.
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
  held: number; // the Berberoka: the slot of the hero it has swallowed, or -1
  cuts: number; // blows that hero has struck from inside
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
const SWALLOW_TIME = 3.2; // seconds the Berberoka holds a swallowed hero before spitting them out
const CUTS_TO_BURST = 4; // blows from inside that cut the hero free
const INSIDE = 2; // a blow struck from inside the Berberoka counts double
const PULL = 110; // how far its drinking breath reaches
const HAND_R = 30; // Hukluban's raised hand: the circle where it kills
const STAY = 3; // blows that stop her raising her hand to mend herself
const MEND = 0.12; // the share of her health one mending gives back

/** What the crew is told when each spirit's counter appears. */
const COUNTER: Record<LandBoss['type'], [string, string]> = {
  aswang: ['ASIN', 'Salt burns her. Break a sack and let her cross it.'],
  mambabarang: ['ANG MGA BUMBONG', 'His beetles guard him while the bamboo tubes stand. Break them.'],
  oryol: ['PUTULIN ANG AWIT', 'Strike her as she draws breath, and the song breaks.'],
  bungisngis: ['ANG HIGANTE', 'He charges blind. Stand before a rock and step aside.'],
  berberoka: ['ANG PALAKOL', 'If it swallows you, strike from inside and cut your way out.'],
  hukluban: ['ANG KAMAY', 'Her raised hand kills: leave its circle. When she raises it to mend herself, strike and stop her.'],
};

type Move = { tele: number; act: number };
const MOVES: Record<LandBoss['type'], Record<string, Move>> = {
  aswang: { curse: { tele: 0.6, act: 0.35 }, shift: { tele: 0.55, act: 0.1 }, lunge: { tele: 0.5, act: 0.4 }, howl: { tele: 0.6, act: 0.1 }, pounce: { tele: 0.8, act: 0.35 } },
  mambabarang: { swarm: { tele: 0.6, act: 0.1 }, jars: { tele: 0.4, act: 0.1 }, spiral: { tele: 0.4, act: 1.6 }, blink: { tele: 0.5, act: 0.1 }, summon: { tele: 0.5, act: 0.1 } },
  bungisngis: { stomp: { tele: 0.7, act: 0.1 }, boulder: { tele: 0.35, act: 0.1 }, charge: { tele: 0.8, act: 1.4 }, laugh: { tele: 0.5, act: 0.75 } },
  oryol: { song: { tele: 1.0, act: 0.1 }, tail: { tele: 0.4, act: 0.8 }, pools: { tele: 0.7, act: 0.1 }, dash: { tele: 0.4, act: 0.5 }, summon: { tele: 0.5, act: 0.1 } },
  // higop: it drinks, drawing the crew in; baha: the flood let go; lunok: a lunge that swallows;
  // busog: full, a hero inside (never chosen, it follows a swallow)
  berberoka: { higop: { tele: 0.7, act: 1.4 }, baha: { tele: 0.6, act: 0.45 }, lunok: { tele: 0.55, act: 0.35 }, busog: { tele: 0, act: SWALLOW_TIME } },
  // kamay: the raised hand that kills, on the ground under a hero; anyo: she wears other faces (calls
  // creatures and steps elsewhere); hininga: a breath of slow curses; lunas: the same hand raised to
  // mend herself, which enough blows stop
  hukluban: { kamay: { tele: 1.0, act: 0.1 }, anyo: { tele: 0.6, act: 0.1 }, hininga: { tele: 0.5, act: 0.1 }, lunas: { tele: 1.6, act: 0.1 } },
};
const PLAN: Record<LandBoss['type'], [string[], string[]]> = {
  aswang: [['curse', 'shift', 'lunge'], ['lunge', 'howl', 'pounce', 'lunge']],
  mambabarang: [['swarm', 'jars', 'spiral'], ['swarm', 'jars', 'spiral', 'summon']],
  bungisngis: [['stomp', 'boulder', 'charge'], ['stomp', 'boulder', 'charge', 'laugh']],
  oryol: [['song', 'tail', 'pools'], ['song', 'tail', 'pools', 'dash', 'summon']],
  berberoka: [['higop', 'baha', 'lunok'], ['higop', 'baha', 'lunok', 'baha']],
  hukluban: [['kamay', 'hininga', 'anyo'], ['kamay', 'lunas', 'hininga', 'kamay', 'anyo']],
};
const PAUSE = [0.8, 0.5]; // breath between moves, by phase

export function newLandBoss(type: BossType): LandBoss {
  return { type: type as LandBoss['type'], phase: 1, mode: 'idle', t: -0.6, move: '', count: 0, tx: 0, ty: 0, dx: 0, dy: 0, form: 0, spots: [], props: [], salt: [], regrow: 0, sung: 0, armed: false, why: '', held: -1, cuts: 0 };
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
    for (let k = 0; k < 12 && !W.boxFree(g, p.x, p.y, 7); k++) p = spotNear(g, p.x, p.y, 14 + k * 4);
    b.props.push({ id: g.nextId++, kind, x: p.x, y: p.y, hp: PROP_HP[kind], cd: 0 });
    W.addFx(g, 'ring', p.x, p.y, 0.5);
  }
}

/** The moment a great spirit reels: its move is broken off, and every blow does double. */
function reel(g: Game, e: Enemy, b: LandBoss, text: string, why: string) {
  setMode(b, 'stun');
  b.why = why;
  b.t = 2.5 - REEL;
  g.marks = g.marks.filter((m) => dist(m.x, m.y, e.x, e.y) > 4); // its own telegraph is gone
  W.addText(g, e.x, e.y - 24, text, '#ffe882');
  W.addFx(g, 'boom', e.x, e.y, 0.4);
  g.shake = Math.max(g.shake, 0.45);
  W.sfx(g, 'stun');
}

/** A hero strikes a sack or a tube. */
export function strikeProp(g: Game, p: BossProp) {
  if (p.hp <= 0 || p.cd > 0) return;
  p.cd = 0.12;
  p.hp--;
  W.addFx(g, 'hit', p.x, p.y - 6, 0.18);
  const owner = g.enemies.find((e) => e.lb?.props.includes(p));
  const b = owner?.lb;
  if (!owner || !b) return;
  if (p.kind === 'sack') {
    // the sack bursts, and its salt lies in a circle on the ground
    b.salt.push({ id: g.nextId++, x: p.x, y: p.y, t: SALT_TIME });
    W.addFx(g, 'sparkle', p.x, p.y - 4, 0.5);
    W.addText(g, p.x, p.y - 14, 'ASIN!', '#ffffff');
    W.sfx(g, 'splash');
    return;
  }
  W.sfx(g, p.hp > 0 ? 'hit' : 'slam');
  if (p.hp > 0) return;
  W.addText(g, p.x, p.y - 16, 'BASAG!', '#9be36d');
  // the beetles kept in it scatter, harmless now
  W.addFx(g, 'boom', p.x, p.y - 6, 0.35);
  if (b.props.every((x) => x.hp <= 0) && b.mode !== 'gone') {
    g.banner = { text: 'BASAG ANG MGA BUMBONG', sub: 'His guard is broken. Strike now!', t: 2 };
    reel(g, owner, b, 'WALANG BANTAY!', 'WALANG BANTAY');
  }
}

/** How much of a blow lands on a great spirit: the Mambabarang's beetles take most of it while a tube stands. */
export function landBossGuard(e: Enemy, by?: Hero) {
  const b = e.lb;
  if (!b) return 1;
  // the Berberoka: a blow struck from inside it, by the one it swallowed, counts double
  if (b.type === 'berberoka') return by && b.held === by.slot ? INSIDE : 1;
  if (b.type !== 'mambabarang' || b.mode === 'stun') return 1;
  return b.props.some((p) => p.hp > 0) ? GUARD : 1;
}

/** A hero's blow has landed on a great spirit. */
export function landBossHurt(g: Game, e: Enemy, by?: Hero) {
  const b = e.lb;
  if (!b || e.hp <= 0) return;
  // the swallowed hero cuts their way out, as the woman with the hatchet in her hair did
  if (b.type === 'berberoka' && by && b.held === by.slot && ++b.cuts >= CUTS_TO_BURST) {
    release(g, e, b, true);
    return;
  }
  // Oryol draws breath for her song: two blows then, and it breaks
  if (b.type === 'oryol' && b.move === 'song' && b.mode === 'tele' && ++b.sung >= SONG_BREAK) {
    g.banner = { text: 'NAPUTOL ANG AWIT', sub: 'The song is broken. She reels!', t: 1.8 };
    reel(g, e, b, 'NAPUTOL!', 'NAPUTOL ANG AWIT');
  }
  // Hukluban raises her hand to mend herself: enough blows, and the hand comes down empty
  if (b.type === 'hukluban' && b.move === 'lunas' && b.mode === 'tele' && ++b.sung >= STAY) {
    g.banner = { text: 'NAPIGIL ANG KAMAY', sub: 'The hand is stopped before it mends her. She reels!', t: 1.8 };
    reel(g, e, b, 'NAPIGIL!', 'NAPIGIL ANG KAMAY');
  }
}

/** The Berberoka swallows a hero whole. Inside, every blow they strike counts double. */
function swallow(g: Game, e: Enemy, b: LandBoss, h: Hero) {
  b.held = h.slot;
  b.cuts = 0;
  b.move = 'busog';
  setMode(b, 'act');
  g.marks = g.marks.filter((m) => dist(m.x, m.y, e.x, e.y) > 4);
  W.addText(g, e.x, e.y - 24, 'NILAMON!', '#ff8a7a');
  g.banner = { text: 'NILAMON', sub: 'Strike from inside! Cut your way out.', t: 2.2 };
  g.shake = Math.max(g.shake, 0.3);
  W.sfx(g, 'bite');
}

/** The swallowed hero comes out: cut free (the Berberoka reels) or spat onto the bank. */
function release(g: Game, e: Enemy, b: LandBoss, cut: boolean) {
  const h = g.heroes.find((o) => o.slot === b.held);
  b.held = -1;
  if (h) {
    const p = spotNear(g, e.x, e.y, 26);
    h.x = p.x;
    h.y = p.y;
    h.invuln = Math.max(h.invuln, 1);
  }
  if (cut) {
    b.why = 'PINUTOL';
    g.banner = { text: 'ANG PALAKOL SA BUHOK', sub: 'Like the woman with the hatchet in her hair, you cut your way out.', t: 2.4 };
    reel(g, e, b, 'PUTOK!', 'PINUTOL');
  } else {
    W.addText(g, e.x, e.y - 24, 'IDINURA', '#82eed6');
    if (b.mode !== 'gone') setMode(b, 'idle');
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
      for (let i = 0; i < 6; i++) W.addFx(g, 'sparkle', e.x + rand(-8, 8), e.y - rand(0, 16), 0.5);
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
    if (b.type === 'mambabarang') W.addText(g, e.x, e.y - 24, 'TUMUBO MULI', '#9be36d');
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
    case 'berberoka':
      return b.held >= 0 ? 3 : casting && b.move === 'higop' ? 2 : anim;
    case 'hukluban':
      // her hand raised: red to kill, green to mend
      return casting && b.move === 'kamay' ? 2 : casting && b.move === 'lunas' ? 3 : anim;
  }
}

function setMode(b: LandBoss, mode: LandBoss['mode']) {
  b.mode = mode;
  b.t = 0;
}

function ring(g: Game, e: Enemy, n: number, speed: number, off = 0, sprite: 'shot_enemy' | 'shot_star' | 'shot_bug' = 'shot_enemy') {
  for (let i = 0; i < n; i++) W.shoot(g, e.x, e.y, off + (i / n) * Math.PI * 2, speed, 1, false, sprite, 3);
}

/** A free spot `r` pixels from (x, y), or anywhere open if there is none. */
function spotNear(g: Game, x: number, y: number, r: number) {
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (px > TILE && px < ROOM_W - TILE && py > TILE && py < ROOM_H - TILE && W.boxFree(g, px, py, 8)) return { x: px, y: py };
  }
  return W.randomFloor(g, 40);
}

function minions(g: Game) {
  return g.enemies.filter((x) => !ENEMIES[x.type].boss).length;
}

function startMove(g: Game, e: Enemy, b: LandBoss) {
  const h = W.nearestHero(g, e.x, e.y);
  const options = PLAN[b.type][b.phase - 1].filter((m) => m !== b.move || PLAN[b.type][b.phase - 1].length < 2);
  b.move = b.type === 'mambabarang' && b.count >= 2 ? 'blink' : pick(options);
  if (b.move === 'summon' && minions(g) > 3) b.move = 'swarm' in MOVES[b.type] ? 'swarm' : 'tail';
  if (b.move === 'howl' && minions(g) > 4) b.move = 'pounce';
  setMode(b, 'tele');
  if (b.move === 'song' || b.move === 'lunas') b.sung = 0;
  const d = dist(h.x, h.y, e.x, e.y) || 1;
  b.dx = (h.x - e.x) / d;
  b.dy = (h.y - e.y) / d;
  const tele = MOVES[b.type][b.move].tele / (b.phase === 2 ? 1.25 : 1);
  switch (b.move) {
    case 'lunge':
      W.addMark(g, 'line', e.x, e.y, e.x + b.dx * 120, e.y + b.dy * 120, 16, tele);
      if (b.count <= 0) b.count = b.phase === 2 ? 3 : 1;
      break;
    case 'charge':
      W.addMark(g, 'line', e.x, e.y, e.x + b.dx * 220, e.y + b.dy * 220, 24, tele);
      break;
    case 'dash':
      W.addMark(g, 'line', e.x, e.y, e.x + b.dx * 130, e.y + b.dy * 130, 18, tele);
      break;
    case 'shift':
    case 'blink': {
      const p = b.move === 'blink' ? spotNear(g, CENTER.x, CENTER.y, rand(40, 90)) : spotNear(g, h.x, h.y, 50);
      b.tx = p.x;
      b.ty = p.y;
      W.addMark(g, 'ring', p.x, p.y, 0, 0, 16, tele);
      break;
    }
    case 'pounce':
      b.tx = h.x;
      b.ty = h.y;
      W.addMark(g, 'ring', h.x, h.y, 0, 0, 28, tele);
      break;
    case 'stomp':
      W.addMark(g, 'ring', e.x, e.y, 0, 0, 50, tele);
      break;
    case 'song':
      W.addMark(g, 'ring', e.x, e.y, 0, 0, 72, tele);
      break;
    case 'higop':
      W.addMark(g, 'ring', e.x, e.y, 0, 0, PULL, tele);
      break;
    case 'baha':
      b.tx = Math.random() * Math.PI * 2; // where the flood's ring leaves a way through
      W.addMark(g, 'ring', e.x, e.y, 0, 0, 40, tele);
      break;
    case 'lunok':
      W.addMark(g, 'line', e.x, e.y, e.x + b.dx * 110, e.y + b.dy * 110, 20, tele);
      break;
    case 'kamay': {
      // the hand is raised over whoever stands nearest; in the second phase over two of the crew
      const marked = g.heroes.filter((o) => !o.down).sort((p, q) => dist(p.x, p.y, e.x, e.y) - dist(q.x, q.y, e.x, e.y)).slice(0, b.phase === 2 ? 2 : 1);
      b.spots = (marked.length ? marked : [h]).map((o) => ({ x: o.x, y: o.y }));
      for (const p of b.spots) W.addMark(g, 'ring', p.x, p.y, 0, 0, HAND_R, tele);
      break;
    }
    case 'anyo': {
      const p = spotNear(g, CENTER.x, CENTER.y, rand(40, 90));
      b.tx = p.x;
      b.ty = p.y;
      W.addMark(g, 'ring', p.x, p.y, 0, 0, 16, tele);
      break;
    }
    case 'lunas':
      W.addMark(g, 'ring', e.x, e.y, 0, 0, 24, tele);
      W.addText(g, e.x, e.y - 26, 'PATIGILIN!', '#9be36d');
      break;
    case 'jars':
    case 'pools': {
      const n = b.phase === 2 ? 5 : 3;
      b.spots = [];
      for (let i = 0; i < n; i++) {
        const target = pick(g.heroes.filter((x) => !x.down).length ? g.heroes.filter((x) => !x.down) : g.heroes);
        const p = spotNear(g, target.x, target.y, rand(0, 40));
        b.spots.push(p);
        if (b.move === 'pools') W.addMark(g, 'ring', p.x, p.y, 0, 0, 16, tele);
      }
      break;
    }
  }
  if (b.move !== 'tail' && b.move !== 'spiral') W.sfx(g, b.type === 'bungisngis' && b.move === 'laugh' ? 'roar' : 'summon');
}

/** The moment a move lands (once), then whatever it keeps doing while it lasts. */
function act(g: Game, e: Enemy, b: LandBoss, dt: number, first: boolean) {
  const h = W.nearestHero(g, e.x, e.y);
  switch (b.move) {
    case 'curse':
      if (first) ring(g, e, 14, 62);
      if (b.t >= 0.3 && b.t - dt < 0.3) ring(g, e, 14, 48, 0.22);
      break;
    case 'shift':
    case 'blink':
      if (first) {
        W.addFx(g, 'boom', e.x, e.y, 0.3);
        e.x = b.tx;
        e.y = b.ty;
        if (b.move === 'blink') b.count = 0;
        else ring(g, e, 8, 55);
      }
      break;
    case 'lunge':
    case 'dash': {
      const speed = b.move === 'lunge' ? 300 : 260;
      W.moveBody(g, e, b.dx * speed * dt, b.dy * speed * dt, 9);
      break;
    }
    case 'howl':
      if (first) {
        ring(g, e, 16, 70);
        for (let i = 0; i < 3; i++) {
          const p = spotNear(g, e.x, e.y, 30);
          W.spawnEnemy(g, 'tiyanak', p.x, p.y);
        }
        W.addText(g, e.x, e.y - 22, 'AWOOO!', '#ff8a7a');
      }
      break;
    case 'pounce': {
      const k = Math.min(1, b.t / MOVES.aswang.pounce.act);
      e.x += (b.tx - e.x) * k;
      e.y += (b.ty - e.y) * k;
      if (b.t + dt >= MOVES.aswang.pounce.act) {
        for (const o of g.heroes) if (dist(o.x, o.y, b.tx, b.ty) < 28) W.hurtHero(g, o, 2);
        ring(g, e, 10, 70);
        g.shake = 0.35;
        W.sfx(g, 'slam');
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
            const s = W.shoot(g, o.x, o.y - 6, (i / n) * Math.PI * 2 + rand(0, 1), 58, 1, false, 'shot_bug', 3);
            s.homing = 1.7;
            s.life = 4.5;
          }
      }
      break;
    case 'jars':
      if (first) for (const p of b.spots) {
        W.addHazard(g, 'jar', p.x, p.y, 0, 1.6, 1);
        W.addMark(g, 'ring', p.x, p.y, 0, 0, 14, 1.6);
      }
      b.count++;
      break;
    case 'spiral':
      if (Math.floor(b.t / 0.08) !== Math.floor((b.t - dt) / 0.08)) {
        const a = b.t * 6;
        W.shoot(g, e.x, e.y, a, 70, 1, false, 'shot_bug', 3);
        W.shoot(g, e.x, e.y, a + Math.PI, 70, 1, false, 'shot_bug', 3);
      }
      if (first) b.count++;
      break;
    case 'summon':
      if (first) {
        for (let i = 0; i < 2; i++) {
          const p = spotNear(g, e.x, e.y, 34);
          W.spawnEnemy(g, b.type === 'oryol' ? 'santelmo' : 'manananggal', p.x, p.y);
        }
        b.count++;
      }
      break;
    case 'stomp':
      if (first) {
        for (const o of g.heroes) if (dist(o.x, o.y, e.x, e.y) < 50) W.hurtHero(g, o, 2);
        ring(g, e, 12, 75);
        g.shake = 0.4;
        W.sfx(g, 'slam');
      }
      break;
    case 'boulder':
      if (first) {
        const n = b.phase === 2 ? 2 : 1;
        for (let i = 0; i < n; i++) {
          const p = i === 0 ? { x: h.x, y: h.y } : spotNear(g, h.x, h.y, 40);
          W.addHazard(g, 'boulder', p.x, p.y, 24, 1.0, 2);
          W.addMark(g, 'ring', p.x, p.y, 0, 0, 24, 1.0);
        }
      }
      break;
    case 'charge': {
      const bx = e.x;
      const by = e.y;
      W.moveBody(g, e, b.dx * 240 * dt, b.dy * 240 * dt, 11);
      if (!first && e.x === bx && e.y === by) {
        // crashed into a rock or the shore: the giant reels, his eye wide open
        setMode(b, 'stun');
        b.why = 'NATISOD';
        W.addText(g, e.x, e.y - 24, 'NATISOD!', '#ffe882');
        g.shake = 0.5;
        W.sfx(g, 'stun');
        return true;
      }
      break;
    }
    case 'laugh':
      if (Math.floor(b.t / 0.25) !== Math.floor((b.t - dt) / 0.25) || first) {
        ring(g, e, 10, 65, b.t);
        if (first) W.addText(g, e.x, e.y - 24, 'HEE HEE HEE!', '#ffe882');
      }
      break;
    case 'song':
      if (first) {
        for (const o of g.heroes) {
          if (!o.down && dist(o.x, o.y, e.x, e.y) < 72) {
            o.slow = 2.5;
            W.addText(g, o.x, o.y - 14, 'NABIGHANI', '#82eed6');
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
        W.shoot(g, e.x, e.y, base - 1.2 + 2.4 * k, 110, 1, false, 'shot_enemy', 3);
      }
      break;
    }
    case 'pools':
      if (first) for (const p of b.spots) W.addHazard(g, 'pool', p.x, p.y, 16, 5, 1);
      break;
    case 'higop': {
      // it drinks the stream: everyone near is drawn in, and at the end whoever is closest is swallowed
      for (const o of g.heroes) {
        if (o.down) continue;
        const d = dist(o.x, o.y, e.x, e.y) || 1;
        if (d < PULL) W.moveBody(g, o, ((e.x - o.x) / d) * 46 * dt, ((e.y - o.y) / d) * 46 * dt, 5);
        if (d < PULL && Math.random() < dt * 8) W.addFx(g, 'sparkle', o.x + (e.x - o.x) * 0.5, o.y + (e.y - o.y) * 0.5, 0.3, '#82eed6');
      }
      if (b.t + dt >= MOVES.berberoka.higop.act) {
        const prey = g.heroes.filter((o) => !o.down && dist(o.x, o.y, e.x, e.y) < ENEMIES.berberoka.radius + 14);
        if (prey.length) {
          swallow(g, e, b, prey[0]);
          return true;
        }
      }
      break;
    }
    case 'baha': {
      // the flood let go: a ring of water with a way through, and in the second phase another behind it
      const wave = (off: number) => {
        const n = 20;
        for (let i = 0; i < n; i++) {
          const a = b.tx + off + (i / n) * Math.PI * 2;
          if (i < 3) continue; // the gap
          W.shoot(g, e.x, e.y, a, 72, 1, false, 'shot_enemy', 3);
        }
      };
      if (first) {
        wave(0);
        g.shake = Math.max(g.shake, 0.25);
        W.sfx(g, 'splash');
      }
      if (b.phase === 2 && b.t >= 0.3 && b.t - dt < 0.3) wave(Math.PI);
      break;
    }
    case 'lunok': {
      W.moveBody(g, e, b.dx * 250 * dt, b.dy * 250 * dt, 9);
      const prey = g.heroes.find((o) => !o.down && o.dash <= 0 && dist(o.x, o.y, e.x, e.y) < ENEMIES.berberoka.radius + 6);
      if (prey) {
        swallow(g, e, b, prey);
        return true;
      }
      break;
    }
    case 'kamay':
      if (first) {
        for (const p of b.spots) {
          for (const o of g.heroes) if (!o.down && dist(o.x, o.y, p.x, p.y) < HAND_R) W.hurtHero(g, o, 3);
          W.addFx(g, 'boom', p.x, p.y, 0.4);
        }
        g.shake = Math.max(g.shake, 0.3);
        W.sfx(g, 'slam');
      }
      break;
    case 'anyo':
      if (first) {
        // she wears other faces: two of the night's creatures stand where she was, and she is elsewhere
        if (minions(g) <= 4) {
          for (let i = 0; i < 2; i++) {
            const p = spotNear(g, e.x, e.y, 24);
            W.spawnEnemy(g, pick(['manananggal', 'wakwak', 'tikbalang'] as const), p.x, p.y);
          }
        }
        W.addFx(g, 'boom', e.x, e.y, 0.3);
        e.x = b.tx;
        e.y = b.ty;
        W.addText(g, e.x, e.y - 24, 'IBANG MUKHA', '#c7b8ff');
      }
      break;
    case 'hininga':
      if (first) {
        // a breath of curses that drift after the crew
        const n = b.phase === 2 ? 10 : 7;
        for (let i = 0; i < n; i++) {
          const s = W.shoot(g, e.x, e.y - 4, (i / n) * Math.PI * 2, 50, 1, false, 'shot_curse', 3);
          s.homing = 1.1;
          s.life = 4.5;
        }
      }
      break;
    case 'lunas':
      if (first) {
        // nobody stopped the hand: it mends her
        const gain = Math.round(e.maxHp * MEND);
        e.hp = Math.min(e.maxHp, e.hp + gain);
        W.addText(g, e.x, e.y - 24, `+${gain}`, '#9be36d');
        W.addFx(g, 'heal', e.x, e.y - 6, 0.6);
        W.sfx(g, 'heal');
      }
      break;
    case 'busog': {
      // full: the hero inside is held, and the stomach stings once a second
      const h = g.heroes.find((o) => o.slot === b.held);
      if (!h || h.down) {
        release(g, e, b, false);
        return true;
      }
      h.x = e.x;
      h.y = e.y + 1;
      if (Math.floor(b.t) !== Math.floor(b.t - dt)) W.hurtHero(g, h, 1);
      if (b.t + dt >= SWALLOW_TIME) {
        release(g, e, b, false);
        return true;
      }
      break;
    }
  }
  return false;
}

export function updateLandBoss(g: Game, e: Enemy, b: LandBoss, dt: number) {
  const def = ENEMIES[e.type];
  b.t += dt;
  e.t += dt;
  const h = W.nearestHero(g, e.x, e.y);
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
    W.sfx(g, 'roar');
    g.banner = { text: def.boss!.phases[1], sub: PHASE_TWO[b.type], t: 2.4 };
    if (b.held >= 0) release(g, e, b, false);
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
      W.moveBody(g, e, (tx - e.x) * (serpent ? 3 : 2) * dt, (ty - e.y) * (serpent ? 3 : 2) * dt, 9);
    } else if (b.type !== 'mambabarang') {
      const d = dist(h.x, h.y, e.x, e.y) || 1;
      const speed = def.speed * (b.form === 1 ? 1.6 : 1);
      if (d > 40) W.moveBody(g, e, ((h.x - e.x) / d) * speed * dt, ((h.y - e.y) / d) * speed * dt, 9);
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
  for (const o of g.heroes) if (o.slot !== b.held && dist(o.x, o.y, e.x, e.y) < def.radius + 5) W.hurtHero(g, o, def.contact);
}

const PHASE_TWO: Record<LandBoss['type'], string> = {
  aswang: 'The villager is gone. Only the hound remains.',
  mambabarang: 'Every tube is open. The hills crawl.',
  bungisngis: 'The laughing stops being funny.',
  oryol: 'She stops singing for you, and starts singing at you.',
  berberoka: 'It drinks the whole terrace. Now the flood comes twice.',
  hukluban: 'She has decided. Now the hand that kills also mends her: stop it.',
};

const DEFEATED: Record<LandBoss['type'], [string, string]> = {
  aswang: ['NAITABOY ANG ASWANG', 'She flees into the cane fields before dawn finds her.'],
  mambabarang: ['BASAG ANG MGA BUMBONG', 'The bamboo tubes crack; the beetles scatter into the grass.'],
  bungisngis: ['NALINLANG ANG HIGANTE', 'Tricked, as in every story. The giant stumbles off, still giggling.'],
  oryol: ['TUMAHIMIK ANG AWIT', 'The song stops. Oryol remembers whose side she chose in the epic.'],
  berberoka: ['DUMALOY MULI ANG SAPA', 'The stream runs again, and the stranded fish slip home.'],
  hukluban: ['IBINABA ANG KAMAY', 'Hukluban lowers her hand, and keeps it lowered.'],
};

/** A great spirit falls: its creatures scatter, its curses lift. */
export function landBossDefeated(g: Game, e: Enemy) {
  const b = e.lb!;
  if (b.held >= 0) release(g, e, b, false);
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
  W.addFx(g, 'boom', e.x, e.y, 0.6);
  W.sfx(g, 'defeat');
}
