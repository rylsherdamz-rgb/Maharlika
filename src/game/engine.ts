import roomData from './rooms.json';
import {
  BoonId,
  BOONS,
  BulletSprite,
  ENEMIES,
  EnemyType,
  HEROES,
  HeroDef,
  HeroId,
  LIGHT_MAX,
  WEAPONS,
} from './data';
import { bossDialogue, DialogueLine, HALIYA_LINES, PORT, SHORE, STAGES } from './story';

export const TILE = roomData.tile;
export const ROOM_W = roomData.width * TILE;
export const ROOM_H = roomData.height * TILE;
export type RoomName = keyof typeof roomData.rooms;

const FLOOR = 0;
const WATER = 4;
const ENTRY = { x: 2.5 * TILE, y: 7.5 * TILE };
const CENTER = { x: 11.5 * TILE, y: 7.5 * TILE };
const DOCK = { x: 20.5 * TILE, y: 7.5 * TILE };

export interface Mods {
  dmg: number;
  rate: number;
  speed: number;
  pierce: boolean;
  reach: number;
  regen: number; // multiplier on armor recharge speed
  dodgeCd: number;
  herbs: number; // extra herb drop chance
  harvest: boolean;
}

export interface Hero {
  slot: number; // player number, 0 = the host
  def: HeroDef;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  light: number;
  facing: 1 | -1;
  aim: number;
  moving: boolean;
  atkCd: number;
  swing: number; // >0 while a kampilan slash is showing
  swingAim: number;
  spin: number; // >0 while the Bagyo whirl is showing
  invuln: number;
  sinceHit: number;
  armorTick: number;
  dodgeCd: number;
  dash: number;
  dashDx: number;
  dashDy: number;
  walk: number;
  skillHits: number; // skill-burst shots that may still strike the Bakunawa this cast
  mods: Mods;
  boons: BoonId[];
  choice: BoonId[] | null; // blessings offered at the dambana, waiting for this player to pick
  shrineUsed: boolean;
  down: boolean; // out of health: a teammate standing close brings them back
  revive: number; // seconds of a teammate's help so far
  gone: boolean; // the player's phone left the game
}

export interface Enemy {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  cd: number;
  t: number;
  spawn: number;
  flash: number;
  facing: 1 | -1;
  poison: number;
  poisonTick: number;
  boss?: Boss;
}

export type BossMode = 'rise' | 'idle' | 'roar' | 'lunge' | 'dive' | 'swim' | 'stun' | 'dying';
type BossMove = 'burst' | 'fan' | 'bite' | 'wave' | 'summon';
type Point = { x: number; y: number };

/** The Bakunawa lives in the sea around the shore: it surfaces at the coast, attacks, and dives again. */
export interface Boss {
  mode: BossMode;
  t: number; // seconds spent in the current mode
  phase: 1 | 2 | 3;
  move: BossMove;
  moves: number; // attacks left before it dives
  volleys: number;
  home: Point; // the coast spot it surfaced at
  to: Point; // where a bite lands
  path: Point[]; // swim route along the coast
  trail: Point[]; // recent head positions, newest first: the coils follow this
  gapY: number; // the opening in a tidal wave
  waveDir: 1 | -1;
}

/** A telegraph drawn on the ground before an attack lands. */
export interface Mark {
  id: number;
  kind: 'line' | 'ring' | 'wave';
  x: number;
  y: number;
  x2: number;
  y2: number;
  w: number;
  t: number;
  max: number;
}

/** An agung on the shore. Ring all three together and the noise deafens the Bakunawa. */
export interface Gong {
  id: number;
  x: number;
  y: number;
  rung: number; // seconds this gong keeps sounding
}

export type SoundId =
  | 'slash' | 'bow' | 'orb' | 'dart' | 'hit' | 'kill' | 'hurt' | 'dodge' | 'skill' | 'coin' | 'light' | 'heal'
  | 'boon' | 'sail' | 'roar' | 'splash' | 'burst' | 'shot' | 'bite' | 'slam' | 'wave' | 'summon' | 'gong'
  | 'stun' | 'defeat' | 'victory' | 'lose';

export interface Bullet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  fromHero: boolean;
  sprite: BulletSprite;
  r: number;
  life: number;
  pierce: boolean;
  poison?: number;
  hit?: Set<number>;
  skill?: boolean; // part of a skill burst
  owner?: number; // slot of the hero who fired it
}

export type PickupKind = 'coin' | 'energy_orb' | 'potion_health';

export interface Pickup {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  t: number;
}

export interface FloatText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  t: number;
}

export interface Input {
  mx: number;
  my: number;
  attack: boolean;
  skill: boolean; // edge-triggered, cleared by engine
  dodge: boolean; // edge-triggered, cleared by engine
}

export interface Game {
  heroes: Hero[];
  enemies: Enemy[];
  bullets: Bullet[];
  pickups: Pickup[];
  texts: FloatText[];
  shrine: { x: number; y: number } | null;
  boat: { x: number; y: number } | null;
  route: RoomName[];
  stage: number;
  room: RoomName;
  grid: number[][];
  wave: number;
  waves: number;
  coins: number;
  kills: number;
  time: number;
  shake: number;
  banner: { text: string; baybayin?: string; sub?: string; t: number } | null;
  dialog: { lines: DialogueLine[]; i: number } | null;
  marks: Mark[];
  gongs: Gong[];
  eclipse: number; // 0..1, how dark the eclipse has made the shore
  sounds: SoundId[]; // played and cleared by the screen each frame
  npc: { x: number; y: number; talking: boolean; line: string } | null;
  result: 'dead' | 'victory' | null;
  nextId: number;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export function stageLabel(g: Game) {
  if (g.room === 'port') return 'TONDO';
  if (g.room === 'shore') return 'ALBAY';
  return STAGES[g.stage - 1].title;
}

export const REVIVE_TIME = 2;
const REVIVE_RANGE = 20;
const NO_INPUT: Input = { mx: 0, my: 0, attack: false, skill: false, dodge: false };

function makeHero(heroId: HeroId, slot: number): Hero {
  const def = HEROES.find((h) => h.id === heroId)!;
  return {
    slot,
    def,
    x: ENTRY.x,
    y: ENTRY.y,
    hp: def.hp,
    maxHp: def.hp,
    armor: def.armor,
    maxArmor: def.armor,
    light: 0,
    facing: 1,
    aim: 0,
    moving: false,
    atkCd: 0,
    swing: 0,
    swingAim: 0,
    spin: 0,
    invuln: 0,
    sinceHit: 10,
    armorTick: 0,
    dodgeCd: 0,
    dash: 0,
    dashDx: 0,
    dashDy: 0,
    walk: 0,
    skillHits: 0,
    mods: { dmg: 1, rate: 1, speed: 1, pierce: false, reach: 1, regen: 1, dodgeCd: 1, herbs: 0, harvest: false },
    boons: [],
    choice: null,
    shrineUsed: false,
    down: false,
    revive: 0,
    gone: false,
  };
}

/** Heroes still on their feet. */
export function standing(g: Game) {
  return g.heroes.filter((h) => !h.down);
}

/** The closest hero still standing (or the host's, if everyone is down). */
function nearestHero(g: Game, x: number, y: number) {
  let best = g.heroes[0];
  let bd = Infinity;
  for (const h of g.heroes) {
    if (h.down) continue;
    const d = dist(h.x, h.y, x, y);
    if (d < bd) {
      bd = d;
      best = h;
    }
  }
  return best;
}

/** More players, tougher creatures: +60% health per extra hero. */
function partyScale(g: Game) {
  return 1 + 0.6 * (g.heroes.length - 1);
}

/** One hero per player; slot 0 is the host (or the only player). */
export function newGame(heroIds: HeroId[]): Game {
  const route: RoomName[] = ['port'];
  for (let i = 1; i <= STAGES.length; i++) route.push(pick([`pulo${i}_a`, `pulo${i}_b`]) as RoomName);
  route.push('shore');
  const g: Game = {
    heroes: heroIds.map(makeHero),
    enemies: [],
    bullets: [],
    pickups: [],
    texts: [],
    shrine: null,
    boat: null,
    route,
    stage: 0,
    room: 'port',
    grid: roomData.rooms.port.grid,
    wave: 0,
    waves: 0,
    coins: 0,
    kills: 0,
    time: 0,
    shake: 0,
    banner: null,
    dialog: null,
    marks: [],
    gongs: [],
    eclipse: 0,
    sounds: [],
    npc: null,
    result: null,
    nextId: 1,
  };
  enterRoom(g, 0);
  return g;
}

function enterRoom(g: Game, stage: number) {
  g.stage = stage;
  g.room = g.route[stage];
  g.grid = roomData.rooms[g.room].grid;
  g.enemies = [];
  g.bullets = [];
  g.pickups = [];
  g.shrine = null;
  g.boat = null;
  g.npc = null;
  g.marks = [];
  g.gongs = [];
  g.eclipse = 0;
  if (stage > 0) sfx(g, 'sail');
  g.heroes.forEach((h, i) => {
    // land side by side on the beach
    h.x = ENTRY.x + (i % 2) * 12;
    h.y = ENTRY.y + (i < 2 ? 0 : 1) * 14 - (g.heroes.length > 1 ? 7 : 0);
    h.spin = h.swing = h.dash = 0;
    h.shrineUsed = false;
    h.choice = null;
    if (h.down && !h.gone) {
      // the crew pulls the fallen aboard; they wake on the next shore
      h.down = false;
      h.revive = 0;
      h.hp = Math.min(h.maxHp, 2);
    }
    if (h.mods.harvest && stage > 0) {
      h.hp = Math.min(h.maxHp, h.hp + 1);
      addText(g, h.x, h.y - 12, '+1 LAKAPATI', '#62b24a');
    }
  });
  g.wave = 0;
  if (g.room === 'port') {
    g.waves = 0;
    g.boat = { ...DOCK };
    g.banner = { text: PORT.title, baybayin: PORT.baybayin, sub: PORT.line, t: 3 };
    g.npc = { x: 5.5 * TILE, y: 6.2 * TILE, talking: false, line: HALIYA_LINES[0] };
  } else if (g.room === 'shore') {
    g.waves = 1;
    g.banner = { text: SHORE.title, baybayin: SHORE.baybayin, sub: SHORE.line, t: 3 };
    g.dialog = { lines: bossDialogue(g.heroes[0].def.id), i: 0 };
    // it surfaces off the far (east) shore, away from the landing beach
    const ring = coastRing(g);
    const start = ring[nearestRing(ring, ROOM_W, ENTRY.y, true)];
    spawnEnemy(g, 'bakunawa', start.x, start.y);
    g.wave = 1;
  } else {
    g.waves = 2;
    const info = STAGES[stage - 1];
    g.banner = { text: info.title, baybayin: info.baybayin, sub: info.line, t: 3.2 };
    spawnWave(g);
  }
}

// ---------------------------------------------------------------- map helpers
/** True where a body cannot walk: off the map, water, or an obstacle. */
export function solidAt(g: Game, x: number, y: number) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  if (ty < 0 || ty >= g.grid.length || tx < 0 || tx >= g.grid[0].length) return true;
  return g.grid[ty][tx] !== FLOOR;
}

/** True where a shot stops: off the map or an obstacle. Shots fly over water. */
function shotBlocked(g: Game, x: number, y: number) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  if (ty < 0 || ty >= g.grid.length || tx < 0 || tx >= g.grid[0].length) return true;
  const t = g.grid[ty][tx];
  return t !== FLOOR && t !== WATER;
}

function boxFree(g: Game, x: number, y: number, hw: number) {
  return (
    !solidAt(g, x - hw, y - 1) &&
    !solidAt(g, x + hw, y - 1) &&
    !solidAt(g, x - hw, y + 7) &&
    !solidAt(g, x + hw, y + 7)
  );
}

function moveBody(g: Game, o: { x: number; y: number }, dx: number, dy: number, hw: number) {
  if (boxFree(g, o.x + dx, o.y, hw)) o.x += dx;
  if (boxFree(g, o.x, o.y + dy, hw)) o.y += dy;
}

function lineOfSight(g: Game, ax: number, ay: number, bx: number, by: number) {
  const d = dist(ax, ay, bx, by);
  const steps = Math.ceil(d / 6);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (shotBlocked(g, ax + (bx - ax) * t, ay + (by - ay) * t)) return false;
  }
  return true;
}

/** Sea tiles touching the island, sorted around it: where the Bakunawa can surface. */
let ringCache: { room: RoomName; pts: Point[] } | null = null;
function coastRing(g: Game): Point[] {
  if (ringCache?.room === g.room) return ringCache.pts;
  const H = g.grid.length;
  const W = g.grid[0].length;
  const pts: (Point & { a: number })[] = [];
  for (let ty = 0; ty < H; ty++) {
    for (let tx = 0; tx < W; tx++) {
      if (g.grid[ty][tx] !== WATER) continue;
      const coast = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ox, oy]) => {
        const v = g.grid[ty + oy]?.[tx + ox];
        return v !== undefined && v !== WATER;
      });
      if (!coast) continue;
      const x = (tx + 0.5) * TILE;
      const y = (ty + 0.5) * TILE;
      pts.push({ x, y, a: Math.atan2((y - CENTER.y) * 1.8, x - CENTER.x) });
    }
  }
  pts.sort((a, b) => a.a - b.a);
  ringCache = { room: g.room, pts: pts.map(({ x, y }) => ({ x, y })) };
  return ringCache.pts;
}

export function isWater(g: Game, x: number, y: number) {
  return g.grid[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] === WATER;
}

/** Queue a sound for the screen to play; repeats within a frame collapse into one. */
function sfx(g: Game, id: SoundId) {
  if (!g.sounds.includes(id)) g.sounds.push(id);
}

function randomFloor(g: Game, minDistFromHero: number) {
  for (let i = 0; i < 300; i++) {
    const tx = 3 + Math.floor(Math.random() * (roomData.width - 6));
    const ty = 2 + Math.floor(Math.random() * (roomData.height - 4));
    if (g.grid[ty][tx] !== FLOOR || g.grid[ty + 1]?.[tx] !== FLOOR) continue;
    const x = (tx + 0.5) * TILE;
    const y = (ty + 0.5) * TILE;
    if (g.heroes.some((h) => dist(x, y, h.x, h.y) < minDistFromHero)) continue;
    return { x, y };
  }
  return { x: CENTER.x, y: CENTER.y };
}

// ---------------------------------------------------------------- spawning
function spawnEnemy(g: Game, type: EnemyType, x: number, y: number) {
  const def = ENEMIES[type];
  const scale = 1 + (g.stage - 1) * 0.15;
  const hp = Math.round(def.hp * (type === 'bakunawa' ? 1 : scale) * partyScale(g));
  g.enemies.push({
    id: g.nextId++,
    type,
    x,
    y,
    hp,
    maxHp: hp,
    cd: rand(0.8, 2),
    t: Math.random() * 10,
    spawn: type === 'bakunawa' ? 0 : 0.7,
    flash: 0,
    facing: -1,
    poison: 0,
    poisonTick: 0,
    boss: type === 'bakunawa' ? newBoss(g, x, y) : undefined,
  });
}

function spawnWave(g: Game) {
  g.wave++;
  const pool = STAGES[Math.min(g.stage, STAGES.length) - 1].pool;
  const n = 3 + g.stage + (g.wave - 1) + (g.heroes.length - 1) * 2;
  for (let i = 0; i < n; i++) {
    const p = randomFloor(g, 90);
    spawnEnemy(g, pick(pool), p.x, p.y);
  }
}

function addText(g: Game, x: number, y: number, text: string, color: string) {
  g.texts.push({ id: g.nextId++, x, y, text, color, t: 0.8 });
}

function dropPickup(g: Game, kind: PickupKind, x: number, y: number) {
  g.pickups.push({ id: g.nextId++, kind, x: x + rand(-4, 4), y: y + rand(-4, 4), t: 0 });
}

function shoot(g: Game, x: number, y: number, angle: number, speed: number, dmg: number, fromHero: boolean, sprite: BulletSprite, r = 2.5, pierce = false, poison?: number) {
  const b: Bullet = {
    id: g.nextId++,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    dmg,
    fromHero,
    sprite,
    r,
    life: 2.5,
    pierce,
    poison,
    hit: pierce ? new Set() : undefined,
  };
  g.bullets.push(b);
  return b;
}

function hurtHero(g: Game, h: Hero, dmg: number) {
  if (h.down || h.invuln > 0 || h.dash > 0 || g.result) return;
  let left = dmg;
  const absorbed = Math.min(h.armor, left);
  h.armor -= absorbed;
  left -= absorbed;
  h.hp -= left;
  h.invuln = 0.8;
  h.sinceHit = 0;
  g.shake = 0.25;
  addText(g, h.x, h.y - 10, `-${dmg}`, left > 0 ? '#ff5a5a' : '#82eed6');
  sfx(g, 'hurt');
  if (h.hp <= 0) {
    h.hp = 0;
    h.down = true;
    h.revive = 0;
    h.choice = null;
    if (standing(g).length === 0) {
      g.result = 'dead';
      sfx(g, 'lose');
    } else {
      addText(g, h.x, h.y - 16, `${h.def.name.toUpperCase()} IS DOWN`, '#ff5a5a');
    }
  }
}

/** `by` is the hero who struck (their blessings apply and they gain light); poison has no striker. */
function damageEnemy(g: Game, e: Enemy, dmg: number, by?: Hero) {
  if (e.hp <= 0 || (e.boss && bossHidden(e.boss))) return;
  const stunned = e.boss?.mode === 'stun';
  const d = Math.round(dmg * (by?.mods.dmg ?? 1) * (stunned ? 2 : 1) * 10) / 10;
  e.hp -= d;
  e.flash = 0.1;
  if (by) by.light = Math.min(LIGHT_MAX, by.light + d * 1.3);
  addText(g, e.x, e.y - 10, `${Math.round(d)}`, stunned ? '#ffe882' : '#ffffff');
  sfx(g, 'hit');
  if (e.hp <= 0) {
    killEnemy(g, e);
    if (e.boss) bossDefeated(g, e);
    else sfx(g, 'kill');
  }
}

function killEnemy(g: Game, e: Enemy) {
  g.kills++;
  const def = ENEMIES[e.type];
  for (let i = 0; i < def.coins; i++) dropPickup(g, 'coin', e.x, e.y);
  const orbs = e.type === 'bakunawa' ? 10 : 1 + Math.floor(Math.random() * 2);
  for (let i = 0; i < orbs; i++) dropPickup(g, 'energy_orb', e.x, e.y);
  if (Math.random() < 0.06 + Math.max(...g.heroes.map((h) => h.mods.herbs))) dropPickup(g, 'potion_health', e.x, e.y);
}

// ---------------------------------------------------------------- blessings
function boonOptions(h: Hero): BoonId[] {
  const left = (Object.keys(BOONS) as BoonId[]).filter((b) => !h.boons.includes(b));
  const out: BoonId[] = [];
  while (out.length < 3 && left.length) out.push(left.splice(Math.floor(Math.random() * left.length), 1)[0]);
  return out;
}

/** Apply the blessing a player picked at the dambana. */
export function chooseBoon(g: Game, slot: number, id: BoonId) {
  const h = g.heroes[slot];
  if (!h?.choice?.includes(id)) return;
  const m = h.mods;
  h.boons.push(id);
  h.choice = null;
  switch (id) {
    case 'apolaki':
      m.dmg *= 1.25;
      break;
    case 'mayari':
      m.pierce = true;
      m.reach *= 1.3;
      break;
    case 'tala':
      h.maxHp += 1;
      h.hp = Math.min(h.maxHp, h.hp + 1);
      break;
    case 'anitun_tabu':
      m.speed *= 1.15;
      m.dodgeCd *= 0.7;
      break;
    case 'dumakulem':
      h.maxArmor += 2;
      h.armor = h.maxArmor;
      break;
    case 'lakapati':
      m.harvest = true;
      m.herbs += 0.1;
      break;
    case 'aman_sinaya':
      m.rate *= 0.8;
      break;
    case 'lakan_bakod':
      m.regen *= 2;
      break;
  }
  addText(g, h.x, h.y - 14, BOONS[id].deity.toUpperCase(), '#ffe882');
  sfx(g, 'boon');
}

/** Moves the open dialogue on by one line; closes it after the last. */
export function advanceDialog(g: Game) {
  if (!g.dialog) return;
  g.dialog.i++;
  if (g.dialog.i >= g.dialog.lines.length) g.dialog = null;
}

// ---------------------------------------------------------------- update
/** Advance the world by `dt`. `inputs[slot]` drives each hero; a missing input stands still. */
export function update(g: Game, inputs: Input[], dt: number) {
  if (g.result) return;
  if (g.dialog) {
    for (const input of inputs) input.skill = input.dodge = false;
    return;
  }
  g.time += dt;
  g.shake = Math.max(0, g.shake - dt);
  if (g.banner) {
    g.banner.t -= dt;
    if (g.banner.t <= 0) g.banner = null;
  }
  for (const h of g.heroes) updateHero(g, h, inputs[h.slot] ?? NO_INPUT, dt);
  updateRevives(g, dt);
  updateEnemies(g, dt);
  updateBullets(g, dt);
  updatePickups(g, dt);
  updateShore(g, dt);
  if (g.npc) {
    const npc = g.npc;
    npc.talking = g.heroes.some((h) => dist(h.x, h.y, npc.x, npc.y) < 36);
    if (g.npc.talking) g.npc.line = HALIYA_LINES[Math.floor(g.time / 4) % HALIYA_LINES.length];
  }
  for (const t of g.texts) {
    t.t -= dt;
    t.y -= 18 * dt;
  }
  g.texts = g.texts.filter((t) => t.t > 0);

  // island flow: waves, then the shrine and the boat
  if (g.room !== 'port' && !g.boat && g.enemies.length === 0) {
    if (g.wave < g.waves) {
      spawnWave(g);
    } else if (g.room === 'shore') {
      g.result = 'victory';
      sfx(g, 'victory');
    } else {
      g.boat = { ...DOCK };
      g.shrine = { x: CENTER.x, y: CENTER.y - TILE };
      g.banner = { text: 'THE ISLAND IS SAFE', sub: 'Visit the dambana, then sail on.', t: 2 };
    }
  }
  // every hero gets their own blessing at the dambana
  const shrine = g.shrine;
  for (const h of standing(g)) {
    if (shrine && !h.shrineUsed && dist(h.x, h.y, shrine.x, shrine.y) < 20) {
      h.shrineUsed = true;
      const opts = boonOptions(h);
      if (opts.length) h.choice = opts;
    }
  }
  // anyone can launch the balangay once nobody is still choosing a blessing
  const boat = g.boat;
  if (boat && !g.heroes.some((h) => h.choice) && standing(g).some((h) => dist(h.x, h.y, boat.x, boat.y) < 10)) {
    enterRoom(g, g.stage + 1);
  }
}

/** A downed hero gets back up after a teammate stays beside them for a moment. */
function updateRevives(g: Game, dt: number) {
  for (const h of g.heroes) {
    if (!h.down || h.gone) continue;
    const helped = g.heroes.some((o) => !o.down && dist(o.x, o.y, h.x, h.y) < REVIVE_RANGE);
    h.revive = helped ? h.revive + dt : Math.max(0, h.revive - dt * 0.5);
    if (h.revive >= REVIVE_TIME) {
      h.down = false;
      h.revive = 0;
      h.hp = Math.min(h.maxHp, 2);
      h.invuln = 1.5;
      addText(g, h.x, h.y - 16, 'BANGON!', '#ffe882');
      sfx(g, 'heal');
    }
  }
}

/** A player's phone dropped out: their hero leaves the field for good. */
export function playerLeft(g: Game, slot: number) {
  const h = g.heroes[slot];
  if (!h || h.gone) return;
  h.gone = true;
  h.down = true;
  h.hp = 0;
  h.choice = null;
  addText(g, h.x, h.y - 16, `${h.def.name.toUpperCase()} LEFT`, '#b2a8c4');
  if (standing(g).length === 0) g.result = 'dead';
}

/** Whether a hero is shown the blessing cards right now. */
export function choosing(h: Hero) {
  return !!h.choice && !h.down;
}

function nearestTarget(g: Game, h: Hero) {
  let best: Enemy | null = null;
  let bd = 190;
  for (const e of g.enemies) {
    if (e.spawn > 0 || e.hp <= 0 || (e.boss && bossHidden(e.boss))) continue;
    const d = dist(h.x, h.y, e.x, e.y);
    if (d < bd && lineOfSight(g, h.x, h.y + 2, e.x, e.y)) {
      bd = d;
      best = e;
    }
  }
  return best;
}

function angleDiff(a: number, b: number) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

/** Melee strike: hits creatures in an arc and cuts enemy shots out of the air. */
function slash(g: Game, h: Hero, aim: number, reach: number, arc: number, dmg: number) {
  const cy = h.y + 3;
  for (const e of g.enemies) {
    if (e.spawn > 0 || e.hp <= 0) continue;
    const d = dist(h.x, cy, e.x, e.y);
    if (d < reach + ENEMIES[e.type].radius && angleDiff(Math.atan2(e.y - cy, e.x - h.x), aim) < arc) damageEnemy(g, e, dmg, h);
  }
  for (const b of g.bullets) {
    if (b.fromHero) continue;
    if (dist(h.x, cy, b.x, b.y) < reach + 6 && angleDiff(Math.atan2(b.y - cy, b.x - h.x), aim) < arc) b.life = 0;
  }
  for (const gong of g.gongs) {
    if (dist(h.x, cy, gong.x, gong.y) < reach + 6 && angleDiff(Math.atan2(gong.y - cy, gong.x - h.x), aim) < arc) ringGong(g, gong);
  }
}

function updateHero(g: Game, h: Hero, input: Input, dt: number) {
  const m = h.mods;
  if (h.down || h.choice) {
    // the fallen wait for help; a player at the dambana is busy choosing
    h.moving = false;
    input.skill = input.dodge = false;
    return;
  }
  h.invuln = Math.max(0, h.invuln - dt);
  h.atkCd = Math.max(0, h.atkCd - dt);
  h.dodgeCd = Math.max(0, h.dodgeCd - dt);
  h.swing = Math.max(0, h.swing - dt);
  h.spin = Math.max(0, h.spin - dt);
  h.sinceHit += dt;

  // amulets recharge after a quiet moment
  if (h.sinceHit > 3 / m.regen && h.armor < h.maxArmor) {
    h.armorTick += dt * m.regen;
    if (h.armorTick >= 1) {
      h.armorTick = 0;
      h.armor++;
    }
  } else {
    h.armorTick = 0;
  }

  let mx = input.mx;
  let my = input.my;
  const mag = Math.hypot(mx, my);
  if (mag > 1) {
    mx /= mag;
    my /= mag;
  }

  // dodge (iwas): a short roll through danger
  if (input.dodge) {
    input.dodge = false;
    if (h.dodgeCd <= 0) {
      const m2 = Math.hypot(mx, my);
      h.dashDx = m2 > 0.1 ? mx / m2 : h.facing;
      h.dashDy = m2 > 0.1 ? my / m2 : 0;
      h.dash = 0.2;
      h.invuln = Math.max(h.invuln, 0.3);
      h.dodgeCd = 0.9 * m.dodgeCd;
      sfx(g, 'dodge');
    }
  }
  if (h.dash > 0) {
    h.dash -= dt;
    moveBody(g, h, h.dashDx * 240 * dt, h.dashDy * 240 * dt, 5);
  } else {
    moveBody(g, h, mx * h.def.speed * m.speed * dt, my * h.def.speed * m.speed * dt, 5);
  }
  h.moving = mag > 0.15 || h.dash > 0;
  if (h.moving) h.walk += dt;

  const target = nearestTarget(g, h);
  if (target) h.aim = Math.atan2(target.y - h.y, target.x - h.x);
  else if (mag > 0.15) h.aim = Math.atan2(my, mx);
  h.facing = Math.cos(h.aim) < 0 ? -1 : 1;

  if (input.skill) {
    input.skill = false;
    if (h.light >= LIGHT_MAX) castSkill(g, h);
  }

  const w = WEAPONS[h.def.weapon];
  if (input.attack && h.atkCd <= 0) {
    if (w.melee) {
      slash(g, h, h.aim, w.radius * m.reach, (75 * Math.PI) / 180, w.damage);
      h.swing = 0.14;
      h.swingAim = h.aim;
      sfx(g, 'slash');
    } else {
      const gx = h.x + Math.cos(h.aim) * 9;
      const gy = h.y + 3 + Math.sin(h.aim) * 9;
      shoot(g, gx, gy, h.aim + rand(-w.spread, w.spread), w.speed, w.damage, true, w.sprite!, w.radius, w.pierce || m.pierce, w.poison).owner = h.slot;
      sfx(g, w.sprite === 'shot_arrow' ? 'bow' : w.sprite === 'shot_spirit' ? 'orb' : 'dart');
    }
    h.atkCd = w.rate * m.rate;
  }
}

function castSkill(g: Game, h: Hero) {
  h.light = 0;
  h.skillHits = BOSS_SKILL_HITS;
  sfx(g, 'skill');
  switch (h.def.id) {
    case 'kidlat':
      slash(g, h, 0, 46 * h.mods.reach, Math.PI + 0.01, 14);
      h.spin = 0.35;
      h.invuln = Math.max(h.invuln, 0.4);
      g.shake = 0.2;
      addText(g, h.x, h.y - 14, 'BAGYO!', '#ffe882');
      break;
    case 'liksi':
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        for (const [off, speed] of [[0, 260], [Math.PI / 24, 200]]) {
          const b = shoot(g, h.x, h.y + 2, a + off, speed, 4, true, 'shot_arrow', 2.5, true);
          b.skill = true;
          b.owner = h.slot;
        }
      }
      break;
    case 'mayumi':
      for (let i = 0; i < 16; i++) {
        const b = shoot(g, h.x, h.y + 2, (i / 16) * Math.PI * 2, 150, 7, true, 'shot_spirit', 4, true);
        b.skill = true;
        b.owner = h.slot;
      }
      g.shake = 0.15;
      break;
    case 'amihan':
      h.hp = Math.min(h.maxHp, h.hp + 2);
      h.armor = h.maxArmor;
      addText(g, h.x, h.y - 14, '+2 TAMBAL', '#62b24a');
      break;
  }
}

// ---------------------------------------------------------------- creatures
/** BFS distance (in tiles) from a hero's tile to every walkable tile. */
function flowField(g: Game, h: Hero) {
  const H = g.grid.length;
  const W = g.grid[0].length;
  const field = new Array<number>(W * H).fill(Infinity);
  const sx = Math.floor(h.x / TILE);
  const sy = Math.floor((h.y + 3) / TILE);
  if (g.grid[sy]?.[sx] !== FLOOR) return field;
  const queue = [sy * W + sx];
  field[queue[0]] = 0;
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i];
    const cx = c % W;
    const cy = (c - cx) / W;
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + ox;
      const ny = cy + oy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || g.grid[ny][nx] !== FLOOR) continue;
      const n = ny * W + nx;
      if (field[n] !== Infinity) continue;
      field[n] = field[c] + 1;
      queue.push(n);
    }
  }
  return field;
}

/** Walk straight at the hero when in sight, otherwise down the flow field. */
function chaseDir(g: Game, e: Enemy, h: Hero, field: number[], ux: number, uy: number): [number, number] {
  if (lineOfSight(g, e.x, e.y + 3, h.x, h.y + 3)) return [ux, uy];
  const W = g.grid[0].length;
  const tx = Math.floor(e.x / TILE);
  const ty = Math.floor((e.y + 3) / TILE);
  let best = field[ty * W + tx] ?? Infinity;
  let bx = 0;
  let by = 0;
  for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const v = field[(ty + oy) * W + (tx + ox)];
    if (v !== undefined && v < best) {
      best = v;
      bx = ox;
      by = oy;
    }
  }
  if (bx === 0 && by === 0) return [ux, uy];
  const cx = (tx + bx + 0.5) * TILE - e.x;
  const cy = (ty + by + 0.5) * TILE - (e.y + 3);
  const m = Math.hypot(cx, cy) || 1;
  return [cx / m, cy / m];
}

function updateEnemies(g: Game, dt: number) {
  // each creature hunts the closest hero still standing
  const fields = new Map<number, number[]>();
  const fieldFor = (h: Hero) => {
    let f = fields.get(h.slot);
    if (!f) fields.set(h.slot, (f = flowField(g, h)));
    return f;
  };
  for (const e of g.enemies) {
    e.flash = Math.max(0, e.flash - dt);
    if (e.spawn > 0) {
      e.spawn -= dt;
      continue;
    }
    if (e.poison > 0) {
      e.poison -= dt;
      e.poisonTick -= dt;
      if (e.poisonTick <= 0) {
        e.poisonTick = 0.5;
        damageEnemy(g, e, 1);
      }
    }
    if (e.boss) {
      updateBoss(g, e, e.boss, dt);
      continue;
    }
    if (e.hp <= 0) continue;
    e.t += dt;
    e.cd -= dt;
    const def = ENEMIES[e.type];
    const h = nearestHero(g, e.x, e.y);
    const dx = h.x - e.x;
    const dy = h.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const [ux, uy] = chaseDir(g, e, h, fieldFor(h), dx / d, dy / d);
    e.facing = dx < 0 ? -1 : 1;
    const hw = def.radius - 1;
    const aim = Math.atan2(dy, dx);

    switch (e.type) {
      case 'duwende': {
        const hop = Math.max(0, Math.sin(e.t * 5));
        moveBody(g, e, ux * def.speed * 1.8 * hop * dt, uy * def.speed * 1.8 * hop * dt, hw);
        break;
      }
      case 'manananggal': {
        const wob = Math.sin(e.t * 6) * 0.9;
        moveBody(g, e, (ux - uy * wob) * def.speed * dt, (uy + ux * wob) * def.speed * dt, hw);
        break;
      }
      case 'tikbalang': {
        const want = d > 80 ? 1 : d < 55 ? -1 : 0;
        const side = Math.sin(e.t * 1.3);
        moveBody(g, e, (ux * want - uy * side * 0.6) * def.speed * dt, (uy * want + ux * side * 0.6) * def.speed * dt, hw);
        if (e.cd <= 0 && d < 200 && lineOfSight(g, e.x, e.y, h.x, h.y)) {
          shoot(g, e.x, e.y + 2, aim + rand(-0.1, 0.1), 85, 1, false, 'shot_enemy');
          e.cd = rand(1.4, 2.0);
        }
        break;
      }
      case 'kapre': {
        const want = d > 100 ? 1 : d < 60 ? -1 : 0;
        moveBody(g, e, ux * want * def.speed * dt, uy * want * def.speed * dt, hw);
        if (e.cd <= 0 && d < 220 && lineOfSight(g, e.x, e.y, h.x, h.y)) {
          for (const off of [-0.25, 0, 0.25]) shoot(g, e.x, e.y + 2, aim + off, 75, 1, false, 'shot_enemy');
          e.cd = rand(2, 2.6);
        }
        break;
      }
    }
    for (const o of g.heroes) if (dist(o.x, o.y, e.x, e.y) < def.radius + 5) hurtHero(g, o, def.contact);
  }
  g.enemies = g.enemies.filter(present);
}

/** Still on the field: alive, or the Bakunawa sinking after its defeat. */
function present(e: Enemy) {
  return e.hp > 0 || (e.boss?.mode === 'dying' && e.boss.t < DEATH_TIME);
}

// ---------------------------------------------------------------- the Bakunawa
const DEATH_TIME = 2.6;
const BOSS_SKILL_HITS = 6;
const RISE_TIME = 0.7;
const DIVE_TIME = 0.5;
const SWIM_SPEED = 150;
const STUN_TIME = 4.5;
const GONG_RING = 6;
const BITE = { out: 0.26, hold: 0.75, back: 0.45 };
const TELEGRAPH: Record<BossMove, number> = { burst: 0.55, fan: 0.45, bite: 0.75, wave: 0.9, summon: 0.5 };
const MOVES: Record<1 | 2 | 3, BossMove[]> = {
  1: ['burst', 'fan', 'bite'],
  2: ['burst', 'fan', 'bite', 'wave', 'summon'],
  3: ['burst', 'fan', 'bite', 'wave', 'summon'],
};

export function bossHidden(b: Boss) {
  return b.mode === 'swim' || b.mode === 'dying';
}

/** How far the head has sunk under the water, 0 (up) to 1 (gone). */
export function bossSink(b: Boss) {
  if (b.mode === 'swim') return 1;
  if (b.mode === 'dive') return Math.min(1, b.t / DIVE_TIME);
  if (b.mode === 'rise') return Math.max(0, 1 - b.t / RISE_TIME);
  if (b.mode === 'dying') return Math.min(1, b.t / DEATH_TIME);
  return 0;
}

/** True while the head is up and can hurt the hero by touch. */
function bossBites(b: Boss) {
  return b.mode === 'idle' || b.mode === 'roar' || b.mode === 'lunge' || (b.mode === 'rise' && b.t > 0.3);
}

function newBoss(g: Game, x: number, y: number): Boss {
  const ring = coastRing(g);
  const i = nearestRing(ring, x, y);
  // the coils start laid out along the coast behind the head
  const trail: Point[] = [];
  for (let k = 0; k < 12; k++) {
    const a = ring[(i - k + ring.length) % ring.length];
    const b = ring[(i - k - 1 + ring.length) % ring.length];
    for (let s = 0; s < 4; s++) trail.push({ x: a.x + ((b.x - a.x) * s) / 4, y: a.y + ((b.y - a.y) * s) / 4 });
  }
  return {
    mode: 'rise',
    t: 0,
    phase: 1,
    move: 'burst',
    moves: 3,
    volleys: 0,
    home: { x, y },
    to: { x, y },
    path: [],
    trail,
    gapY: 0,
    waveDir: 1,
  };
}

/** Spots on the map's outer tiles are fine to swim through but too cut off to surface at. */
function inset(p: Point) {
  return p.x > TILE && p.x < ROOM_W - TILE && p.y > TILE && p.y < ROOM_H - TILE;
}

function nearestRing(ring: Point[], x: number, y: number, surfacing = false) {
  let best = -1;
  for (let i = 0; i < ring.length; i++) {
    if (surfacing && !inset(ring[i])) continue;
    if (best < 0 || dist(ring[i].x, ring[i].y, x, y) < dist(ring[best].x, ring[best].y, x, y)) best = i;
  }
  return Math.max(0, best);
}

function addMark(g: Game, kind: Mark['kind'], x: number, y: number, x2: number, y2: number, w: number, t: number) {
  g.marks.push({ id: g.nextId++, kind, x, y, x2, y2, w, t, max: t });
}

function setMode(b: Boss, mode: BossMode) {
  b.mode = mode;
  b.t = 0;
}

/** Plot a swim along the coast to a new spot near (not on top of) the hero. */
function planSwim(g: Game, e: Enemy, b: Boss) {
  const ring = coastRing(g);
  const h = nearestHero(g, e.x, e.y);
  const from = nearestRing(ring, e.x, e.y);
  const good = ring
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => {
      const d = dist(p.x, p.y, h.x, h.y);
      return inset(p) && d > 64 && d < 210 && dist(p.x, p.y, e.x, e.y) > 64;
    });
  const to = good.length ? pick(good).i : nearestRing(ring, ROOM_W - e.x, ROOM_H - e.y, true);
  // follow the coast the short way round
  const n = ring.length;
  const step = (to - from + n) % n <= n / 2 ? 1 : -1;
  const path: Point[] = [];
  for (let i = from; i !== to; i = (i + step + n) % n) path.push(ring[i]);
  path.push(ring[to]);
  b.path = path;
  b.home = { ...ring[to] };
  addMark(g, 'ring', ring[to].x, ring[to].y, 0, 0, 18, path.length * (TILE / SWIM_SPEED) + RISE_TIME);
}

function startRoar(g: Game, e: Enemy, b: Boss) {
  const h = nearestHero(g, e.x, e.y);
  b.move = pick(MOVES[b.phase].filter((m) => m !== b.move));
  if (b.move === 'summon' && g.enemies.length > (b.phase === 3 ? 5 : 3)) b.move = 'fan';
  setMode(b, 'roar');
  if (b.move === 'bite') {
    const a = Math.atan2(h.y - e.y, h.x - e.x);
    const len = Math.min(128, dist(e.x, e.y, h.x, h.y) + 24);
    b.to = {
      x: Math.max(TILE, Math.min(ROOM_W - TILE, e.x + Math.cos(a) * len)),
      y: Math.max(TILE, Math.min(ROOM_H - TILE, e.y + Math.sin(a) * len)),
    };
    addMark(g, 'line', e.x, e.y, b.to.x, b.to.y, 18, TELEGRAPH.bite);
  } else if (b.move === 'wave') {
    b.waveDir = e.x < CENTER.x ? 1 : -1;
    b.gapY = Math.max(2 * TILE, Math.min(ROOM_H - 2 * TILE, h.y + rand(-30, 30)));
    const x = b.waveDir === 1 ? TILE * 0.5 : ROOM_W - TILE * 0.5;
    addMark(g, 'wave', x, 0, x, b.gapY, 26, TELEGRAPH.wave);
  }
}

function fireMove(g: Game, e: Enemy, b: Boss) {
  switch (b.move) {
    case 'burst': {
      const n = [12, 16, 18][b.phase - 1];
      for (let i = 0; i < n; i++) shoot(g, e.x, e.y, b.t + (i / n) * Math.PI * 2, 72, 1, false, 'shot_enemy', 3);
      if (b.phase === 3) for (let i = 0; i < n; i++) shoot(g, e.x, e.y, ((i + 0.5) / n) * Math.PI * 2, 48, 1, false, 'shot_enemy', 3);
      g.shake = 0.12;
      sfx(g, 'burst');
      break;
    }
    case 'fan':
      b.volleys = b.phase + 1;
      e.cd = 0;
      break;
    case 'bite':
      setMode(b, 'lunge');
      sfx(g, 'bite');
      return;
    case 'wave': {
      const x = b.waveDir === 1 ? TILE * 0.5 : ROOM_W - TILE * 0.5;
      for (let y = TILE * 0.5; y < ROOM_H; y += 11) {
        if (Math.abs(y - b.gapY) < 26) continue;
        shoot(g, x, y, b.waveDir === 1 ? 0 : Math.PI, 78, 1, false, 'shot_enemy', 3).life = ROOM_W / 78 + 0.3;
      }
      g.shake = 0.2;
      sfx(g, 'wave');
      break;
    }
    case 'summon': {
      const a = Math.atan2(CENTER.y - e.y, CENTER.x - e.x);
      for (let i = 0; i < 2; i++) {
        const sx = e.x + Math.cos(a) * 26 + rand(-12, 12);
        const sy = e.y + Math.sin(a) * 26 + rand(-12, 12);
        const p = boxFree(g, sx, sy, 4) ? { x: sx, y: sy } : randomFloor(g, 60);
        spawnEnemy(g, 'manananggal', p.x, p.y);
      }
      sfx(g, 'summon');
      break;
    }
  }
  b.moves--;
  setMode(b, 'idle');
}

function updateBoss(g: Game, e: Enemy, b: Boss, dt: number) {
  const h = nearestHero(g, e.x, e.y);
  const first = b.t === 0;
  b.t += dt;
  e.t += dt;
  e.cd -= dt;
  e.facing = h.x < e.x ? -1 : 1;
  if (b.mode === 'dying') return;

  // phases: at two thirds the sea rises, at one third the eclipse begins
  const frac = e.hp / e.maxHp;
  const phase = frac < 0.34 ? 3 : frac < 0.67 ? 2 : 1;
  if (phase > b.phase) {
    b.phase = phase;
    g.bullets = g.bullets.filter((x) => x.fromHero);
    g.shake = 0.4;
    sfx(g, 'roar');
    if (phase === 2) {
      g.banner = { text: 'ANG ALON', sub: 'The sea rises with it. Hide behind the rocks.', t: 2.6 };
    } else {
      g.banner = { text: 'LAMON NG BUWAN', sub: 'It rises for the moon! Ring all three agung to deafen it.', t: 3.4 };
      g.gongs = [
        // placed clear of the touch controls in the bottom corners
        { id: g.nextId++, x: 7.5 * TILE, y: 4.5 * TILE, rung: 0 },
        { id: g.nextId++, x: 15.5 * TILE, y: 4.5 * TILE, rung: 0 },
        { id: g.nextId++, x: 11.5 * TILE, y: 10.5 * TILE, rung: 0 },
      ];
    }
    if (b.mode !== 'swim' && b.mode !== 'stun') {
      e.x = b.home.x;
      e.y = b.home.y;
      b.volleys = 0;
      setMode(b, 'dive');
    }
  }

  switch (b.mode) {
    case 'rise':
      if (first) {
        addMark(g, 'ring', e.x, e.y, 0, 0, 22, 0.6);
        sfx(g, 'splash');
      }
      if (b.t >= RISE_TIME) {
        b.moves = b.phase === 3 ? 4 : 3;
        if (b.phase >= 2) for (let i = 0; i < 10; i++) shoot(g, e.x, e.y, (i / 10) * Math.PI * 2, 60, 1, false, 'shot_enemy', 3);
        setMode(b, 'idle');
      }
      break;
    case 'idle':
      if (b.volleys > 0) {
        if (e.cd <= 0) {
          const aim = Math.atan2(h.y - e.y, h.x - e.x);
          const n = b.phase === 3 ? 3 : 2;
          for (let i = -n; i <= n; i++) shoot(g, e.x, e.y, aim + i * 0.17, 110, 1, false, 'shot_enemy', 3);
          sfx(g, 'shot');
          b.volleys--;
          e.cd = 0.38;
        }
        b.t = 0;
      } else if (b.t > (b.phase === 3 ? 0.45 : 0.7)) {
        if (b.moves <= 0) setMode(b, 'dive');
        else startRoar(g, e, b);
      }
      break;
    case 'roar':
      if (first && b.move !== 'fan') sfx(g, 'roar');
      if (b.t >= TELEGRAPH[b.move]) fireMove(g, e, b);
      break;
    case 'lunge': {
      const { out, hold, back } = BITE;
      const p = b.t < out ? b.t / out : b.t < out + hold ? 1 : Math.max(0, 1 - (b.t - out - hold) / back);
      const ease = 1 - (1 - p) * (1 - p);
      e.x = b.home.x + (b.to.x - b.home.x) * ease;
      e.y = b.home.y + (b.to.y - b.home.y) * ease;
      if (b.t - dt < out && b.t >= out) {
        g.shake = 0.3;
        if (b.phase >= 2) for (let i = 0; i < 8; i++) shoot(g, e.x, e.y, (i / 8) * Math.PI * 2, 64, 1, false, 'shot_enemy', 3);
        sfx(g, 'slam');
      }
      if (b.t >= out + hold + back) {
        e.x = b.home.x;
        e.y = b.home.y;
        b.moves--;
        setMode(b, 'idle');
      }
      break;
    }
    case 'dive':
      if (first) sfx(g, 'splash');
      if (b.t >= DIVE_TIME) {
        planSwim(g, e, b);
        setMode(b, 'swim');
      }
      break;
    case 'swim': {
      let move = SWIM_SPEED * dt;
      while (move > 0 && b.path.length) {
        const p = b.path[0];
        const d = dist(e.x, e.y, p.x, p.y);
        if (d <= move) {
          e.x = p.x;
          e.y = p.y;
          move -= d;
          b.path.shift();
        } else {
          e.x += ((p.x - e.x) / d) * move;
          e.y += ((p.y - e.y) / d) * move;
          move = 0;
        }
      }
      if (!b.path.length) setMode(b, 'rise');
      break;
    }
    case 'stun':
      if (b.t >= STUN_TIME) setMode(b, 'dive');
      break;
  }

  // the coils follow the path the head has taken through the water
  const last = b.trail[0];
  if (b.mode !== 'lunge' && (!last || dist(last.x, last.y, e.x, e.y) > 4)) {
    b.trail.unshift({ x: e.x, y: e.y });
    if (b.trail.length > 48) b.trail.pop();
  }

  if (bossBites(b)) {
    for (const o of g.heroes) if (dist(o.x, o.y, e.x, e.y) < ENEMIES.bakunawa.radius + 5) hurtHero(g, o, ENEMIES.bakunawa.contact);
  }
}

function ringGong(g: Game, gong: Gong) {
  if (gong.rung > GONG_RING - 0.4) return; // still ringing from this swing
  gong.rung = GONG_RING;
  addText(g, gong.x, gong.y - 12, 'DONG!', '#ffe882');
  sfx(g, 'gong');
}

/** When all three agung sound together, the noise deafens the Bakunawa. */
function deafen(g: Game) {
  const e = g.enemies.find((x) => x.boss);
  const b = e?.boss;
  if (!e || !b || b.mode === 'dying' || b.mode === 'stun') return;
  if (b.mode !== 'idle' && b.mode !== 'roar') {
    const ring = coastRing(g);
    const p = ring[nearestRing(ring, e.x, e.y, true)];
    e.x = p.x;
    e.y = p.y;
    b.home = { ...p };
    b.path = [];
  }
  b.volleys = 0;
  setMode(b, 'stun');
  g.bullets = g.bullets.filter((x) => x.fromHero);
  g.marks = [];
  g.shake = 0.5;
  addText(g, e.x, e.y - 22, 'NABINGI!', '#ffe882');
  for (const gong of g.gongs) gong.rung = 0;
  sfx(g, 'stun');
}

function bossDefeated(g: Game, e: Enemy) {
  const b = e.boss!;
  e.hp = 0;
  setMode(b, 'dying');
  b.path = [];
  g.bullets = g.bullets.filter((x) => x.fromHero);
  g.marks = [];
  g.gongs = [];
  g.shake = 0.8;
  // the creatures it called flee with it
  g.enemies = g.enemies.filter((x) => x === e);
  g.banner = { text: 'MALAYA ANG BUWAN', sub: 'The Bakunawa lets the moon go.', t: DEATH_TIME + 1 };
  sfx(g, 'defeat');
}

/** Telegraphs, the agung and the eclipse on the shore of Albay. */
function updateShore(g: Game, dt: number) {
  for (const m of g.marks) m.t -= dt;
  g.marks = g.marks.filter((m) => m.t > 0);
  for (const gong of g.gongs) gong.rung = Math.max(0, gong.rung - dt);
  if (g.gongs.length && g.gongs.every((x) => x.rung > 0)) deafen(g);
  const b = g.enemies.find((x) => x.boss)?.boss;
  const dark = !b || b.mode === 'dying' ? 0 : b.phase === 3 ? (b.mode === 'stun' ? 0.3 : 0.65) : b.phase === 2 ? 0.25 : 0.1;
  g.eclipse += (dark - g.eclipse) * Math.min(1, dt * 2);
}

function updateBullets(g: Game, dt: number) {
  for (const b of g.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (shotBlocked(g, b.x, b.y)) {
      b.life = 0;
      continue;
    }
    if (b.fromHero) {
      const h = b.owner === undefined ? undefined : g.heroes[b.owner];
      for (const e of g.enemies) {
        if (e.spawn > 0 || e.hp <= 0 || b.hit?.has(e.id) || (e.boss && bossHidden(e.boss))) continue;
        if (dist(b.x, b.y, e.x, e.y) < ENEMIES[e.type].radius + b.r) {
          // a point-blank skill burst would land every shot on the serpent's head at once
          if (e.boss && b.skill && h) {
            if (h.skillHits <= 0) continue;
            h.skillHits--;
          }
          damageEnemy(g, e, b.dmg, h);
          if (b.poison) {
            e.poison = b.poison;
            if (e.poisonTick <= 0) e.poisonTick = 0.5;
          }
          if (b.pierce) b.hit!.add(e.id);
          else {
            b.life = 0;
            break;
          }
        }
      }
      for (const gong of g.gongs) if (b.life > 0 && dist(b.x, b.y, gong.x, gong.y) < 8 + b.r) ringGong(g, gong);
    } else {
      for (const h of g.heroes) {
        if (h.down || dist(b.x, b.y, h.x, h.y + 2) >= b.r + 4) continue;
        b.life = 0;
        hurtHero(g, h, b.dmg);
        break;
      }
    }
  }
  g.bullets = g.bullets.filter((b) => b.life > 0);
  g.enemies = g.enemies.filter(present);
}

function updatePickups(g: Game, dt: number) {
  const keep: Pickup[] = [];
  for (const p of g.pickups) {
    p.t += dt;
    const h = nearestHero(g, p.x, p.y);
    const d = dist(h.x, h.y, p.x, p.y);
    if ((p.kind === 'coin' || p.kind === 'energy_orb') && d < 44) {
      p.x += ((h.x - p.x) / d) * 120 * dt;
      p.y += ((h.y - p.y) / d) * 120 * dt;
    }
    if (d < 8) {
      if (p.kind === 'coin') {
        g.coins++;
        sfx(g, 'coin');
      } else if (p.kind === 'energy_orb') {
        h.light = Math.min(LIGHT_MAX, h.light + 6);
        sfx(g, 'light');
      } else {
        sfx(g, 'heal');
        h.hp = Math.min(h.maxHp, h.hp + 2);
        addText(g, h.x, h.y - 12, '+2', '#62b24a');
      }
      continue;
    }
    keep.push(p);
  }
  g.pickups = keep;
}
