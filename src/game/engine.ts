import { bindWorld, bossProps, LandBoss, landBossDefeated, landBossGuard, landBossHurt, newLandBoss, strikeProp, updateLandBoss } from './bosses';
import { CENTER, dist, pick, rand, ROOM_H, ROOM_W, TILE } from './geometry';
import { approachRooms, CHAPTERS, levelById, Run } from './campaign';
import {
  BISA,
  BISA_CHANCE,
  BISA_IDS,
  BisaId,
  BoonId,
  BOONS,
  BOSSES,
  BossType,
  BulletSprite,
  CharmId,
  DIFFICULTIES,
  FORGE_IDS,
  ForgeId,
  FORGES,
  Difficulty,
  ENEMIES,
  EnemyType,
  HEROES,
  HeroDef,
  LIGHT_MAX,
  Loadout,
  RELIC_OF,
  RelicId,
  RELICS,
  SILVER_BANE,
  ULT_MAX,
  VowId,
  WEAPON_LV_BONUS,
  WEAPON_LV_MAX,
  WeaponId,
  WEAPONS,
  weaponName,
} from './data';
import roomData from './rooms.json';
import { bossDialogue, CAVE, DialogueLine, HALIYA_LINES, PORT, SHORE, STAGE_ALTS, STAGES } from './story';
import { arrivalScene, BOSS_CARDS, LOCALS, shopScene, TINDERA } from './tales';

export { CENTER, dist, pick, rand, ROOM_H, ROOM_W, TILE };
export type RoomName = keyof typeof roomData.rooms;

const FLOOR = 0;
const WATER = 4;
const ENTRY = { x: 2.5 * TILE, y: 7.5 * TILE };
const DOCK = { x: 20.5 * TILE, y: 7.5 * TILE };
/** Chambers in a yungib; the last holds the cave's guardian and the great kaban. */
export const CAVE_DEPTH = 3;
/** Antas: the crew's level on this run, from the creatures they banish. */
export const LEVEL_MAX = 15;
export const xpToNext = (lv: number) => 18 + lv * 14;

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
  weapon: WeaponId;
  forge?: ForgeId; // the metal it was forged in, for a weapon found as loot
  bisa?: BisaId; // the power a found weapon carries
  bisaKills: number; // creatures banished with a bisa of dugo, toward the next mend
  ult: number; // the ultimate meter, 0..ULT_MAX
  charge: number; // how fast light and the ultimate fill (the liwanag perk)
  shield: number; // Banog's kalasag: seconds left, blocks all harm
  spirit: number; // Mayumi's anito: seconds left
  stars: number; // Liksi's star rain: seconds left
  dagit: number; // Banog's hawk dive: seconds left
  dagitHit: number[]; // creatures already struck by this dive
  slow: number; // charmed by Oryol's song: seconds left at half speed
  fxCd: number; // shared timer for the ultimates that strike repeatedly
  charm?: CharmId;
  ward: boolean; // the asin charm: the first blow on this island is turned away
  mods: Mods;
  boons: BoonId[];
  choice: BoonId[] | null; // blessings offered at the dambana, waiting for this player to pick
  shrineUsed: boolean;
  down: boolean; // out of health: a teammate standing close brings them back
  revive: number; // seconds of a teammate's help so far
  gone: boolean; // the player's phone left the game
  weaponLv: number; // hasaan (whetstones) applied this run, 0..WEAPON_LV_MAX
  atkAnim: number; // >0 while the attack pose shows
  cast: number; // >0 while the casting pose shows (every hero, every skill and ultimate)
  castUlt: boolean; // whether that cast is the ultimate (each hero moves differently for each)
  dustAt: number; // walk time of the last footstep puff
  lv: number; // antas: level on this run
  xp: number; // toward the next level
  rally: number; // Urduja's war cry: seconds left of +40% damage and faster attacks
  storm: number; // Urduja's blade storm (and Aliguyon's spinning spear): seconds left
  ally: number; // Aliguyon's Pumbakhayon, fighting at his side: seconds left
  shade: number; // Tuwaang among the dead: seconds left, untouchable, his passing strikes
  turret: { x: number; y: number; t: number; cd: number } | null; // Pira's lantaka, while it fires
  rise: number; // Lam-ang's rooster: seconds in which a killing blow raises him instead
  dog: { x: number; y: number; t: number; bite: number } | null; // Lam-ang's white dog, while it hunts
  sakto: boolean; // this roll already slipped a blow (a perfect dodge pays once per roll)
  buf: { dodge: number; skill: number; ult: number }; // seconds a press waits to fire (pressed a moment too early)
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
  stun: number; // seconds unable to act
  elite: boolean; // a champion: bigger, five times the health
  ai: { mode: string; t: number; dx: number; dy: number }; // small creatures' own plans (the sigbin's charge)
  boss?: Boss; // the Bakunawa
  lb?: LandBoss; // the other great spirits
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
  | 'stun' | 'defeat' | 'victory' | 'lose' | 'click' | 'relic' | 'chest' | 'levelup' | 'crit' | 'gun'
  | 'tap' | 'page' | 'shatter' | 'zap' | 'cry' | 'title' | 'rare';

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
  splash?: number; // bursts on impact within this radius
  homing?: number; // turns toward its target (the nearest hero, or for a hero's seeking shot the nearest creature), radians per second
  hold?: number; // a net: holds what it strikes for this many seconds
}

/** One stop on a run: an island and what waits on it. */
export interface Stop {
  room: RoomName;
  kind: 'port' | 'waves' | 'survive' | 'elite' | 'boss' | 'endless';
  label: string; // short, for the HUD ("2-3", "TONDO")
  title: string;
  baybayin?: string;
  line: string;
  pool: EnemyType[];
  waves: number;
  seconds?: number;
  elite?: EnemyType;
  boss?: BossType;
  tier: number;
}

/** A visual flourish from an ultimate or an explosion. */
export type FxKind =
  | 'bolt' | 'boom' | 'star' | 'ring' | 'dust' | 'hit' | 'poof' | 'sparkle' | 'heal' | 'rally' | 'cast' | 'muzzle' | 'smoke'
  | 'spark' // a chip of light thrown off a blow, falling
  | 'wisp' // the spirit of a banished creature rising away
  | 'death'; // the creature itself in its last moment: a white flash, flattening into the ground
export interface Fx {
  id: number;
  kind: FxKind;
  x: number;
  y: number;
  t: number;
  max: number;
  color?: string; // tint, for the hero-colored cast burst
  angle?: number; // which way it points (a muzzle flash)
  vx?: number; // particles that fly: pixels per second
  vy?: number;
  sprite?: string; // a death: which creature, and which way it faced
  flip?: number;
}

/** Something on the ground that goes off: a cursed jar, a venom pool, a thrown boulder, a falling shell. */
export interface Hazard {
  id: number;
  kind: 'jar' | 'pool' | 'boulder' | 'shell';
  x: number;
  y: number;
  r: number;
  t: number;
  max: number;
  dmg: number;
  owner?: number;
}

export type PickupKind = 'coin' | 'energy_orb' | 'potion_health' | 'whetstone' | 'weapon';

export interface Pickup {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  t: number;
  weapon?: WeaponId;
  forge?: ForgeId;
  bisa?: BisaId;
  /** false for a weapon a hero just put down, until every hero steps away from it */
  armed?: boolean;
}

/** A kaban: a chest that appears once a voyage island is safe (a great one waits at the bottom of a cave). */
export interface Chest {
  x: number;
  y: number;
  open: boolean;
  big?: boolean;
}

/** What the island looked like when the crew went down into its cave. */
interface Surface {
  room: RoomName;
  grid: number[][];
  chest: Chest | null;
  shrine: { x: number; y: number } | null;
  boat: { x: number; y: number } | null;
  door: { x: number; y: number };
}

export interface FloatText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  t: number;
  vx: number; // sideways drift, so stacked numbers fan out
  big?: boolean; // critical hits and great moments: drawn larger
}

export interface Input {
  mx: number;
  my: number;
  attack: boolean;
  skill: boolean; // edge-triggered, cleared by engine
  dodge: boolean; // edge-triggered, cleared by engine
  ult?: boolean; // edge-triggered, cleared by engine
}

export type TravelTo = 'island' | 'home' | 'cave' | 'surface';
export interface Travel {
  kind: 'sail' | 'portal';
  to: TravelTo;
  t: number; // seconds so far
  x: number; // where it set off from (the boat, or the cave mouth)
  y: number;
}
/** How long the boat takes to sail off, and the crew to step through a portal. */
export const TRAVEL_TIME = { sail: 1.8, portal: 1.1 };
export const ARRIVE_TIME = 0.6;

/** Something on Aling Nena's mat: walk onto it to buy it with the run's barya. */
export interface ShopItem {
  kind: 'herb' | 'whetstone' | 'amulet' | 'light' | 'weapon';
  price: number;
  x: number;
  y: number;
  sold: boolean;
  weapon?: WeaponId;
  nag: number; // seconds before "kulang ang barya" can be said again
}

/** Critical hits: how often a hero's blow lands true, and how much harder. */
export const CRIT_CHANCE = 0.1;
export const CRIT_MULT = 2;

/** The story a run carries: Haliya's greeting at the docks, and whether island scenes play. */
export interface Tale {
  greeting?: DialogueLine[];
  scenes?: boolean;
}

/** A banga: a clay jar standing on an island, full of whatever someone left in it. */
export interface Jar {
  id: number;
  x: number;
  y: number;
  hp: number;
  shake: number; // seconds of wobble after a blow
}

export interface Game {
  heroes: Hero[];
  diff: Difficulty;
  chest: Chest | null;
  /** A yungib entrance on a cleared voyage island. */
  caveDoor: { x: number; y: number } | null;
  /** Inside a cave: how deep, and the island to climb back to. */
  cave: { depth: number; surface: Surface } | null;
  /** The steps on inside a cave (deeper, or back up after the guardian). */
  exit: { x: number; y: number } | null;
  /** Voyage stops that hide a cave. */
  caveStages: number[];
  caves: number; // caves cleared this run
  enemies: Enemy[];
  bullets: Bullet[];
  pickups: Pickup[];
  jars: Jar[];
  texts: FloatText[];
  shrine: { x: number; y: number } | null;
  boat: { x: number; y: number } | null;
  run: Run;
  route: Stop[];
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
  fx: Fx[];
  hazards: Hazard[];
  timer: number; // survive: seconds still to hold out
  spawnCd: number;
  hurts: number; // hits the crew has taken (for the campaign's stars)
  /** Someone standing on the island: Haliya at the docks, or the island's local once it is safe. */
  npc: { x: number; y: number; talking: boolean; line: string; sprite: string; name: string } | null;
  /** Aling Nena's stall on some cleared islands. */
  shop: { x: number; y: number; items: ShopItem[] } | null;
  /** A great creature's name card, between letterbox bars. */
  titleCard: { name: string; sub: string; t: number } | null;
  /** Mutya the crew carries this run (from the great creatures). */
  relics: RelicId[];
  /** One-time story beats already played this run (island locals, the stall). */
  heard: string[];
  /** Whether island arrivals play their scenes (off in the rule tests). */
  scenes: boolean;
  /** Sunod-sunod: kills chained before the timer runs out; a hit on the crew breaks it. */
  combo: { n: number; t: number; best: number };
  hitstop: number; // seconds the world holds still after a heavy blow
  slowmo: number; // seconds of slowed time after a perfect dodge
  waveHurts: number; // g.hurts when this wave began: a wave cleared without a hit pays a bonus
  breather: number; // seconds of calm left before the next wave lands (loot flies to the crew meanwhile)
  /** Leaving a place: the balangay sailing off, or the crew stepping through a cave's mouth. */
  travel: Travel | null;
  arrive: number; // seconds of fade-in left after landing somewhere new
  home: boolean; // the last island is clear: the boat waiting is the one home
  vows: VowId[]; // panata sworn for this run
  /** Lamon ng Buwan: seconds the crew has spent fighting on this island; the serpent eats the moon meanwhile. */
  lamon: number;
  galit: number; // the creatures' fury from the waning moon, 0..LAMON_MAX
  result: 'dead' | 'victory' | null;
  nextId: number;
}


export function stageLabel(g: Game) {
  if (g.cave) return `${CAVE.title} ${g.cave.depth}/${CAVE_DEPTH}`;
  return g.route[g.stage]?.label ?? '';
}

export function currentStop(g: Game) {
  return g.route[g.stage];
}

export const REVIVE_TIME = 2;

/**
 * Lamon ng Buwan: while the crew fights on an island, the Bakunawa eats the moon. Every
 * LAMON_STEP seconds the creatures grow wilder (faster feet, faster shots), up to LAMON_MAX.
 * Clearing the island (or, on the watch, a wave) gives the moon back. Kiting forever loses.
 */
export const LAMON_STEP = 30;
export const LAMON_MAX = 3;
const GALIT_PACE = 0.2; // creature speed per stack of fury

export const sworn = (g: Game, v: VowId) => g.vows.includes(v);

/** Extra damage on every blow the crew takes: Mahirap and the vow of blood. */
function biteOf(g: Game) {
  return g.diff.bite + (sworn(g, 'dugo') ? 1 : 0);
}

/** How fast small creatures live: the island's depth, the moon's fury and the vow of wind. */
function paceOf(g: Game) {
  const stop = g.route[g.stage];
  const depth = stop.kind === 'endless' ? Math.min(0.5, g.wave * 0.025) : 0.05 * (stop.tier - 1) + (g.cave ? 0.05 * g.cave.depth : 0);
  return (1 + depth) * (1 + GALIT_PACE * g.galit) * (sworn(g, 'hangin') ? 1.25 : 1);
}
/** How long each hero's casting move plays, in seconds (looks only; the power lands at once). */
export const CAST_TIME = { skill: 0.45, ult: 0.7 };
/** How long an early press of dodge, skill or ultimate is remembered. */
const INPUT_BUFFER = 0.15;
const REVIVE_RANGE = 20;
const NO_INPUT: Input = { mx: 0, my: 0, attack: false, skill: false, dodge: false };

function makeHero(lo: Loadout, slot: number): Hero {
  const def = HEROES.find((h) => h.id === lo.hero)!;
  const hp = def.hp + lo.perks.buhay;
  return {
    slot,
    def,
    x: ENTRY.x,
    y: ENTRY.y,
    hp,
    maxHp: hp,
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
    weapon: lo.weapon,
    ult: 0,
    charge: 1 + 0.15 * lo.perks.liwanag,
    shield: 0,
    spirit: 0,
    stars: 0,
    dagit: 0,
    dagitHit: [],
    slow: 0,
    fxCd: 0,
    charm: lo.charm,
    ward: false,
    mods: { dmg: 1 + 0.1 * lo.perks.lakas, rate: lo.charm === 'buntot_pagi' ? 0.85 : 1, speed: 1, pierce: false, reach: 1, regen: 1, dodgeCd: 1, herbs: 0, harvest: false },
    boons: [],
    choice: null,
    shrineUsed: false,
    down: false,
    revive: 0,
    gone: false,
    weaponLv: 0,
    bisaKills: 0,
    atkAnim: 0,
    cast: 0,
    castUlt: false,
    dustAt: 0,
    lv: 1,
    xp: 0,
    rally: 0,
    storm: 0,
    ally: 0,
    shade: 0,
    turret: null,
    rise: 0,
    dog: null,
    sakto: false,
    buf: { dodge: 0, skill: 0, ult: 0 },
  };
}

/** Heroes still on their feet. */
export function standing(g: Game) {
  return g.heroes.filter((h) => !h.down);
}

/** The closest hero still standing (or the host's, if everyone is down). */
export function nearestHero(g: Game, x: number, y: number) {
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

const CREATURES: EnemyType[] = ['duwende', 'manananggal', 'tikbalang', 'kapre', 'sigbin', 'santelmo', 'tiyanak', 'wakwak', 'amomongo', 'nuno', 'siyokoy'];
const ARENAS: RoomName[] = ['c1_5', 'c2_5', 'c3_5', 'c4_5'];

/** Turn a run into its islands. */
export function buildRoute(run: Run): Stop[] {
  switch (run.mode) {
    case 'campaign': {
      const lv = levelById(run.level) ?? CHAPTERS[0].levels[0];
      const ch = CHAPTERS[lv.chapter - 1];
      // the islands on the way first (cleared, blessed, sailed from), then the level's own
      const pool = lv.pool.length ? lv.pool : ch.levels[3].pool;
      const approach: Stop[] = approachRooms(lv).map((room, i) => ({
        room,
        kind: 'waves',
        label: lv.id,
        title: `Daan ${i + 1}: ${lv.title}`,
        baybayin: ch.baybayin,
        line: i === 0 ? 'The way in. Clear the island and sail on.' : 'Closer now. They know you are coming.',
        pool,
        waves: 1 + i,
        tier: lv.tier,
      }));
      return [
        ...approach,
        { room: lv.room, kind: lv.kind, label: lv.id, title: lv.title, baybayin: ch.baybayin, line: lv.line, pool: lv.pool, waves: lv.waves, seconds: lv.seconds, elite: lv.elite, boss: lv.boss, tier: lv.tier },
      ];
    }
    case 'voyage': {
      const route: Stop[] = [{ room: 'port', kind: 'port', label: 'TONDO', title: PORT.title, baybayin: PORT.baybayin, line: PORT.line, pool: [], waves: 0, tier: 1 }];
      STAGES.forEach((base, i) => {
        // each leg has its usual island and one or two others it can be instead (Bohol, Sulu, Ifugao, Taal, Palawan)
        const alts = STAGE_ALTS[i] ?? [];
        const st = alts.length && Math.random() < 0.55 ? pick(alts) : base;
        const theme = st.theme ?? `pulo${i + 1}`;
        route.push({ room: `${theme}_${pick(['a', 'b'])}` as RoomName, kind: 'waves', label: st.title, title: st.title, baybayin: st.baybayin, line: st.line, pool: st.pool, waves: 2, tier: i + 1 });
      });
      route.push({ room: 'shore', kind: 'boss', label: 'ALBAY', title: SHORE.title, baybayin: SHORE.baybayin, line: SHORE.line, pool: [], waves: 0, boss: 'bakunawa', tier: 5 });
      return route;
    }
    case 'endless':
      return [{ room: pick(ARENAS), kind: 'endless', label: 'BANTAY', title: 'ANG BANTAY', baybayin: 'ᜊᜈ᜔ᜆᜌ᜔', line: 'Hold the island. They will not stop coming.', pool: CREATURES, waves: 0, tier: 1 }];
    case 'bossrush':
      // each great spirit fights where its chapter ends (a spirit with no chapter of its own would
      // fight at its RUSH_ARENA)
      return BOSSES.map((boss, i) => {
        const ch = CHAPTERS.find((c) => c.boss === boss);
        const where = ch ? { room: ch.levels[4].room, baybayin: ch.baybayin, line: ch.levels[4].line } : RUSH_ARENA[boss]!;
        return { ...where, kind: 'boss' as const, label: ENEMIES[boss].name.toUpperCase(), title: ENEMIES[boss].boss!.title, pool: [], waves: 0, boss, tier: Math.min(5, i + 1) };
      });
  }
}

/** Where a great spirit without a chapter of its own fights in the boss rush. */
const RUSH_ARENA: Partial<Record<BossType, { room: RoomName; baybayin: string; line: string }>> = {
  berberoka: { room: 'ifugao_a', baybayin: 'ᜊᜒᜇ᜔ᜊᜒᜇᜓᜃ', line: 'The stream has stopped. The fish lie gasping on the stones.' },
};

/** One loadout per player; slot 0 is the host (or the only player). */
export function newGame(loadouts: Loadout[], run: Run = { mode: 'voyage' }, difficulty: 0 | 1 | 2 = 1, vows: VowId[] = [], tale: Tale = {}): Game {
  const route = buildRoute(run);
  // one island on every voyage hides a cave, sometimes two
  const islands = route.map((_, i) => i).filter((i) => route[i].kind === 'waves' && i < route.length - 1);
  const caveStages = islands.length ? [pick(islands)] : [];
  if (islands.length && Math.random() < 0.4) caveStages.push(pick(islands));
  const g: Game = {
    heroes: loadouts.map(makeHero),
    diff: DIFFICULTIES[run.mode === 'campaign' ? 1 : difficulty],
    chest: null,
    caveDoor: null,
    cave: null,
    exit: null,
    caveStages,
    caves: 0,
    enemies: [],
    bullets: [],
    pickups: [],
    jars: [],
    texts: [],
    shrine: null,
    boat: null,
    run,
    route,
    stage: 0,
    room: route[0].room,
    grid: roomData.rooms[route[0].room].grid,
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
    fx: [],
    hazards: [],
    timer: 0,
    spawnCd: 0,
    hurts: 0,
    npc: null,
    shop: null,
    titleCard: null,
    relics: [],
    heard: [],
    scenes: tale.scenes ?? false,
    combo: { n: 0, t: 0, best: 0 },
    hitstop: 0,
    slowmo: 0,
    waveHurts: 0,
    breather: 0,
    travel: null,
    arrive: 0,
    home: false,
    vows: run.mode === 'campaign' ? [] : [...vows],
    lamon: 0,
    galit: 0,
    result: null,
    nextId: 1,
  };
  enterRoom(g, 0);
  if (tale.greeting?.length && g.route[0].kind === 'port') g.dialog = { lines: tale.greeting, i: 0 };
  return g;
}

function resetRoom(g: Game) {
  g.enemies = [];
  g.bullets = [];
  g.pickups = [];
  g.jars = [];
  g.shrine = null;
  g.boat = null;
  g.chest = null;
  g.caveDoor = null;
  g.exit = null;
  g.npc = null;
  g.shop = null;
  g.titleCard = null;
  g.marks = [];
  g.gongs = [];
  g.fx = [];
  g.hazards = [];
  g.eclipse = 0;
  g.spawnCd = 0;
  g.hitstop = g.slowmo = g.breather = 0;
  g.combo.n = g.combo.t = 0;
  g.lamon = g.galit = 0;
  g.travel = null;
  g.home = false;
  g.arrive = ARRIVE_TIME;
}

/** Stand the crew side by side at a spot (the landing beach, or a cave's steps). */
function placeCrew(g: Game, x: number, y: number) {
  g.heroes.forEach((h, i) => {
    h.x = x + (i % 2) * 12;
    h.y = y + (i < 2 ? 0 : 1) * 14 - (g.heroes.length > 1 ? 7 : 0);
    h.spin = h.swing = h.dash = h.dagit = h.slow = h.storm = 0;
    h.dog = null;
  });
}

function enterRoom(g: Game, stage: number) {
  const stop = g.route[stage];
  g.stage = stage;
  g.room = stop.room;
  g.grid = roomData.rooms[g.room].grid;
  resetRoom(g);
  g.timer = stop.seconds ?? 0;
  if (stage > 0) sfx(g, 'sail');
  placeCrew(g, ENTRY.x, ENTRY.y);
  g.heroes.forEach((h) => {
    h.shrineUsed = false;
    h.choice = null;
    h.ward = h.charm === 'asin';
    if (h.charm === 'agimat_kidlat') h.light = LIGHT_MAX;
    if (h.down && !h.gone) {
      // the crew pulls the fallen aboard; they wake on the next shore
      h.down = false;
      h.revive = 0;
      h.hp = Math.min(h.maxHp, 2);
    }
    if (g.relics.includes('mutya_kapre') && stage > 0 && !h.down) {
      h.hp = Math.min(h.maxHp, h.hp + 1);
      addFx(g, 'heal', h.x, h.y - 4, 0.5);
    }
    if (h.mods.harvest && stage > 0) {
      h.hp = Math.min(h.maxHp, h.hp + 1);
      addText(g, h.x, h.y - 12, '+1 LAKAPATI', '#62b24a');
    }
  });
  g.wave = 0;
  g.waves = stop.waves;
  g.banner = { text: stop.title.toUpperCase(), baybayin: stop.baybayin, sub: stop.line, t: 3 };
  sfx(g, 'title');
  if (stop.kind === 'port') {
    g.boat = { ...DOCK };
    g.npc = { x: 5.5 * TILE, y: 6.2 * TILE, talking: false, line: HALIYA_LINES[0], sprite: 'npc_haliya', name: 'HALIYA' };
  } else if (stop.kind === 'boss' && stop.boss) {
    spawnBoss(g, stop.boss);
    g.dialog = { lines: bossDialogue(stop.boss, g.heroes[0].def.id), i: 0 };
    g.titleCard = { ...bossCard(stop.boss), t: 2.6 };
    g.wave = g.waves = 1;
  } else if (stop.kind === 'survive') {
    g.waves = 1;
    placeJars(g);
    spawnWave(g);
  } else {
    placeJars(g);
    spawnWave(g);
    // the island's local meets the crew on the beach, once per island a run
    const theme = themeOf(g.room);
    if (g.scenes && g.run.mode === 'voyage' && LOCALS[theme] && !g.heard.includes(theme)) {
      g.heard.push(theme);
      g.dialog = { lines: arrivalScene(theme, g.heroes.map((h) => h.def.id), stage), i: 0 };
    }
  }
}

/** The island theme of a room: 'pulo2_a' -> 'pulo2', 'taal_b' -> 'taal'. */
export function themeOf(room: RoomName) {
  return room.replace(/_[ab]$/, '');
}

/** A great creature's title card: its name, and what the old stories call it. */
export function bossCard(type: EnemyType): { name: string; sub: string } {
  const card = BOSS_CARDS[type];
  if (card) return card;
  const def = ENEMIES[type];
  return { name: def.name.toUpperCase(), sub: def.boss?.title ?? '' };
}

/** Bless the whole crew with a great creature's mutya. One already carried turns into barya. */
export function applyRelic(g: Game, id: RelicId, x: number, y: number) {
  if (g.relics.includes(id)) {
    for (let i = 0; i < 10; i++) dropPickup(g, 'coin', x, y);
    return;
  }
  g.relics.push(id);
  sfx(g, 'relic');
  for (const h of g.heroes) {
    const m = h.mods;
    switch (id) {
      case 'pangil_bungisngis':
        m.dmg *= 1.25;
        break;
      case 'buhok_tikbalang':
        m.speed *= 1.2;
        m.dodgeCd *= 0.6;
        break;
      case 'mutya_kapre':
        h.maxHp += 2;
        if (!h.down) h.hp = Math.min(h.maxHp, h.hp + 2);
        break;
      case 'kaliskis_bakunawa':
        h.maxArmor += 3;
        h.armor = h.maxArmor;
        m.regen *= 2;
        break;
    }
    addFx(g, 'sparkle', h.x, h.y - 8, 0.6);
  }
  const r = RELICS[id];
  addText(g, x, y - 22, r.name.toUpperCase(), '#82eed6', true);
  g.banner = { text: 'MUTYA!', sub: `${r.name}: ${r.desc}.`, t: 2.6 };
}

/** The closest open floor to a point, at least a tile from everything in `avoid`. */
function floorNear(g: Game, x: number, y: number, avoid: { x: number; y: number }[]) {
  let best = { x: CENTER.x, y: CENTER.y };
  let bd = Infinity;
  for (let ty = 1; ty < g.grid.length - 1; ty++) {
    for (let tx = 1; tx < g.grid[0].length - 1; tx++) {
      if (g.grid[ty][tx] !== FLOOR || g.grid[ty + 1][tx] !== FLOOR) continue;
      const px = (tx + 0.5) * TILE;
      const py = (ty + 0.5) * TILE;
      if (avoid.some((a) => dist(px, py, a.x, a.y) < 1.5 * TILE)) continue;
      const d = dist(px, py, x, y);
      if (d < bd) {
        bd = d;
        best = { x: px, y: py };
      }
    }
  }
  return best;
}

export const SHOP_PRICES: Record<ShopItem['kind'], number> = { herb: 12, light: 15, whetstone: 28, amulet: 35, weapon: 40 };

/** Aling Nena lays out three things on her mat: always herbs, and two more. */
function openShop(g: Game, avoid: { x: number; y: number }[]) {
  const kinds: ShopItem['kind'][] = ['whetstone', 'amulet', 'weapon', 'light'];
  const chosen: ShopItem['kind'][] = ['herb'];
  while (chosen.length < 3) {
    const k = pick(kinds);
    if (!chosen.includes(k)) chosen.push(k);
  }
  const base = floorNear(g, CENTER.x - 3 * TILE, CENTER.y + 2.5 * TILE, avoid);
  const taken = [...avoid, base];
  const held = g.heroes.map((h) => h.weapon);
  const loot = (Object.keys(WEAPONS) as WeaponId[]).filter((w) => !held.includes(w));
  const items: ShopItem[] = chosen.map((kind, i) => {
    const at = floorNear(g, base.x + (i + 1) * 1.8 * TILE, base.y, taken);
    taken.push(at);
    return { kind, price: SHOP_PRICES[kind] + Math.max(0, g.stage - 1) * 3, x: at.x, y: at.y, sold: false, weapon: kind === 'weapon' ? pick(loot) : undefined, nag: 0 };
  });
  g.shop = { x: base.x, y: base.y, items };
  if (g.scenes && !g.heard.includes('shop')) {
    g.heard.push('shop');
    g.dialog = { lines: shopScene(g.heroes[0].def.id), i: 0 };
  }
}

function buy(g: Game, h: Hero, it: ShopItem) {
  if (g.coins < it.price) {
    if (it.nag <= 0) {
      addText(g, it.x, it.y - 14, 'KULANG ANG BARYA', '#ff8a7a');
      g.banner = { text: TINDERA.name, sub: TINDERA.short, t: 1.6 };
      it.nag = 1.5;
    }
    return;
  }
  g.coins -= it.price;
  it.sold = true;
  sfx(g, 'coin');
  addFx(g, 'sparkle', it.x, it.y - 6, 0.5);
  switch (it.kind) {
    case 'herb':
      h.hp = Math.min(h.maxHp, h.hp + 3);
      addFx(g, 'heal', h.x, h.y - 4, 0.5);
      sfx(g, 'heal');
      addText(g, h.x, h.y - 14, '+3', '#62b24a');
      break;
    case 'whetstone':
      h.weaponLv = Math.min(WEAPON_LV_MAX, h.weaponLv + 1);
      sfx(g, 'levelup');
      addText(g, h.x, h.y - 14, `HASA +${h.weaponLv}`, '#ffe882');
      break;
    case 'amulet':
      h.maxArmor += 1;
      h.armor = h.maxArmor;
      addText(g, h.x, h.y - 14, '+1 ANTING-ANTING', '#82eed6');
      break;
    case 'light':
      h.light = LIGHT_MAX;
      addText(g, h.x, h.y - 14, 'ALITAPTAP', '#ffe882');
      break;
    case 'weapon':
      dropPickup(g, 'weapon', it.x, it.y + 10, it.weapon);
      break;
  }
}

/** Go down into the island's cave, or one chamber deeper. */
function enterCave(g: Game) {
  if (!g.cave) {
    g.cave = { depth: 1, surface: { room: g.room, grid: g.grid, chest: g.chest, shrine: g.shrine, boat: g.boat, door: g.caveDoor! } };
  } else {
    g.cave.depth++;
  }
  const rooms: RoomName[] = ['yungib_a', 'yungib_b', 'yungib_c'];
  g.room = rooms[(g.cave.depth - 1) % rooms.length];
  g.grid = roomData.rooms[g.room].grid;
  resetRoom(g);
  placeCrew(g, ENTRY.x, ENTRY.y);
  sfx(g, 'splash');
  g.banner = { text: `${CAVE.title} ${g.cave.depth}/${CAVE_DEPTH}`, baybayin: CAVE.baybayin, sub: g.cave.depth === 1 ? CAVE.line : undefined, t: 2.4 };
  g.wave = 0;
  if (g.cave.depth === CAVE_DEPTH) {
    // the guardian: a champion grown huge in the dark, with hangers-on
    g.waves = 1;
    g.wave = 1;
    g.waveHurts = g.hurts;
    const guardian = pick(['kapre', 'tikbalang'] as EnemyType[]);
    spawnEnemy(g, guardian, 16 * TILE, 7.5 * TILE, true);
    g.titleCard = { ...bossCard(guardian), t: 2.4 };
    for (let i = 0; i < 2 + g.heroes.length; i++) {
      const p = randomFloor(g, 80);
      spawnEnemy(g, pick(g.route[g.stage].pool), p.x, p.y);
    }
    g.banner.sub = 'The guardian of the cave wakes.';
  } else {
    g.waves = 2;
    spawnWave(g);
  }
}

/** Climb back out onto the island, which is as the crew left it (minus the cave). */
function leaveCave(g: Game) {
  const s = g.cave!.surface;
  g.cave = null;
  g.caves++;
  g.room = s.room;
  g.grid = s.grid;
  resetRoom(g);
  g.chest = s.chest;
  g.shrine = s.shrine;
  g.boat = s.boat;
  g.wave = g.waves;
  g.waveHurts = -1;
  placeCrew(g, s.door.x, s.door.y + 14);
  g.banner = { text: 'BALIK SA ISLA', sub: 'Back on the island. The balangay is waiting.', t: 2 };
}

function spawnBoss(g: Game, boss: BossType) {
  if (boss === 'bakunawa') {
    // it surfaces off the far (east) shore, away from the landing beach
    const ring = coastRing(g);
    const start = ring[nearestRing(ring, ROOM_W, ENTRY.y, true)];
    spawnEnemy(g, 'bakunawa', start.x, start.y);
  } else {
    spawnEnemy(g, boss, CENTER.x + 4 * TILE, CENTER.y);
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

/**
 * True when a body of half-width `hw` fits at (x, y). The box's edges are sampled no more than a
 * tile apart, so a body wider than a tile (a great spirit, a champion) cannot straddle a single rock
 * with its corners on open ground either side. A hero-sized box is checked at its corners alone.
 */
export function boxFree(g: Game, x: number, y: number, hw: number) {
  const n = Math.max(1, Math.ceil((2 * hw) / (TILE - 1)));
  for (let i = 0; i <= n; i++) {
    const px = x - hw + (2 * hw * i) / n;
    if (solidAt(g, px, y - 1) || solidAt(g, px, y + 7)) return false;
  }
  return true;
}

export function moveBody(g: Game, o: { x: number; y: number }, dx: number, dy: number, hw: number) {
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
export function sfx(g: Game, id: SoundId) {
  if (!g.sounds.includes(id)) g.sounds.push(id);
}

export function randomFloor(g: Game, minDistFromHero: number, avoid: { x: number; y: number }[] = []) {
  for (let i = 0; i < 300; i++) {
    const tx = 3 + Math.floor(Math.random() * (roomData.width - 6));
    const ty = 2 + Math.floor(Math.random() * (roomData.height - 4));
    if (g.grid[ty][tx] !== FLOOR || g.grid[ty + 1]?.[tx] !== FLOOR) continue;
    const x = (tx + 0.5) * TILE;
    const y = (ty + 0.5) * TILE;
    if (g.heroes.some((h) => dist(x, y, h.x, h.y) < minDistFromHero)) continue;
    if (avoid.some((a) => dist(x, y, a.x, a.y) < 28)) continue;
    return { x, y };
  }
  return { x: CENTER.x, y: CENTER.y };
}

// ---------------------------------------------------------------- spawning
export function spawnEnemy(g: Game, type: EnemyType, x: number, y: number, elite = false) {
  const def = ENEMIES[type];
  const stop = g.route[g.stage];
  // endless creatures toughen with every wave; bosses keep their own health
  const tier = stop.kind === 'endless' ? 1 + g.wave * 0.4 : stop.tier + (g.cave ? 2 * g.cave.depth : 0);
  // a great spirit keeps its own health, except in the endless watch, and past chapter five, where the
  // campaign's later acts face it stronger (the Berberoka guarding the gate in Apayao)
  const lateAct = g.run.mode === 'campaign' ? Math.max(0, stop.tier - 5) * 0.4 : 0;
  const scale = def.boss ? 1 + (stop.kind === 'endless' ? g.wave * 0.04 : 0) + lateAct : 1 + (tier - 1) * 0.15;
  const hp = Math.round(def.hp * scale * partyScale(g) * g.diff.hp * (elite ? 5 : 1));
  const e: Enemy = {
    id: g.nextId++,
    type,
    x,
    y,
    hp,
    maxHp: hp,
    cd: rand(0.8, 2),
    t: Math.random() * 10,
    spawn: def.boss ? 0 : 0.7,
    flash: 0,
    facing: -1,
    poison: 0,
    poisonTick: 0,
    stun: 0,
    elite,
    ai: { mode: 'walk', t: rand(0.5, 2), dx: type === 'wakwak' ? 1e9 : 0, dy: 0 },
    boss: type === 'bakunawa' ? newBoss(g, x, y) : undefined,
  };
  if (def.boss && type !== 'bakunawa') e.lb = newLandBoss(type as BossType);
  g.enemies.push(e);
  return e;
}

/** How big a creature is to hit, and to draw: champions are half again as large. */
export function radiusOf(e: Enemy) {
  return ENEMIES[e.type].radius + (e.elite ? 3 : 0);
}

function spawnWave(g: Game) {
  g.wave++;
  g.waveHurts = g.hurts;
  const stop = g.route[g.stage];
  const extra = (g.heroes.length - 1) * 2;
  if (stop.kind === 'endless') {
    // a great spirit every fifth wave, the rest creatures in growing numbers
    if (g.wave % 5 === 0) {
      const boss = BOSSES[(g.wave / 5 - 1) % BOSSES.length];
      spawnBoss(g, boss);
      g.banner = { text: `ALON ${g.wave}: ${ENEMIES[boss].name.toUpperCase()}`, sub: 'A great spirit comes for the watch.', t: 2.5 };
      return;
    }
    const n = Math.max(2, 3 + Math.floor(g.wave * 1.2) + extra + g.diff.extra);
    const pool = stop.pool.slice(0, Math.min(stop.pool.length, 2 + Math.floor(g.wave / 2)));
    for (let i = 0; i < n; i++) {
      const p = randomFloor(g, 90);
      spawnEnemy(g, pick(pool), p.x, p.y);
    }
    if (sworn(g, 'kampeon') || (g.wave > 3 && Math.random() < 0.08 * g.wave)) {
      const p = randomFloor(g, 110);
      spawnEnemy(g, pick(pool), p.x, p.y, true);
    }
    g.banner = { text: `ALON ${g.wave}`, t: 1.4 };
    return;
  }
  const n = Math.max(2, (stop.kind === 'survive' ? 3 + stop.tier : 3 + stop.tier + (g.wave - 1) + extra) + g.diff.extra);
  // caves have their own crawlers in the dark
  const pool: EnemyType[] = g.cave ? [...stop.pool, 'tiyanak', 'sigbin'] : stop.pool;
  for (let i = 0; i < n; i++) {
    const p = randomFloor(g, 90);
    spawnEnemy(g, pick(pool), p.x, p.y);
  }
  // past the first wave a champion sometimes leads the pack, and carries something worth taking
  if (stop.kind !== 'elite' && ((g.wave > 1 && Math.random() < 0.25 + 0.1 * stop.tier) || sworn(g, 'kampeon'))) {
    const p = randomFloor(g, 110);
    spawnEnemy(g, pick(pool), p.x, p.y, true);
  }
  if (g.waves > 1 && stop.kind !== 'survive') g.banner = { text: `ALON ${g.wave}/${g.waves}`, t: 1.2 };
  if (stop.kind === 'elite' && stop.elite && g.wave === 1) {
    const p = randomFloor(g, 110);
    spawnEnemy(g, stop.elite, p.x, p.y, true);
    g.banner = { text: `KAMPEON: ${ENEMIES[stop.elite].name.toUpperCase()}`, sub: stop.line, t: 2.4 };
  }
}

export function addText(g: Game, x: number, y: number, text: string, color: string, big = false) {
  g.texts.push({ id: g.nextId++, x, y, text, color, t: big ? 1.1 : 0.8, vx: rand(-14, 14), big: big || undefined });
}

function dropPickup(g: Game, kind: PickupKind, x: number, y: number, weapon?: WeaponId, forge?: ForgeId, bisa?: BisaId) {
  if (kind === 'potion_health' && sworn(g, 'gutom')) kind = 'energy_orb';
  let px = x + rand(-4, 4);
  let py = y + rand(-4, 4);
  // herbs, whetstones and weapons lie where they fall: one dropped by a creature that died against
  // the rock would sit where no hero can stand, so it rolls out to open floor (coins and light fly
  // to the crew on their own)
  if (kind !== 'coin' && kind !== 'energy_orb' && !boxFree(g, px, py, 5)) ({ x: px, y: py } = floorNear(g, px, py, []));
  g.pickups.push({ id: g.nextId++, kind, x: px, y: py, t: 0, weapon, forge, bisa, armed: true });
}

/**
 * The forge of a weapon found as loot, or none for a plain one. Luckier sources (a great kaban, a
 * great spirit) and deeper, harder islands turn up rarer metals.
 */
export function rollForge(g: Game, luck: number): ForgeId | undefined {
  const deep = luck + (g.route[g.stage]?.tier ?? 1) * 0.25 + g.diff.id * 0.3;
  const table: [ForgeId | undefined, number][] = [[undefined, 42], ...FORGE_IDS.map((f, i): [ForgeId, number] => [f, FORGES[f].weight * (1 + deep * (i + 1) * 0.35)])];
  let r = Math.random() * table.reduce((a, [, w]) => a + w, 0);
  for (const [f, w] of table) if ((r -= w) <= 0) return f;
  return undefined;
}

/** A weapon found as loot: one nobody in the crew is holding, forged by luck, its rarity called out. */
function dropLoot(g: Game, x: number, y: number, luck: number, forged = false) {
  const held = g.heroes.map((h) => h.weapon);
  const loot = (Object.keys(WEAPONS) as WeaponId[]).filter((w) => !held.includes(w));
  const weapon = pick(loot.length ? loot : (Object.keys(WEAPONS) as WeaponId[]));
  let forge = rollForge(g, luck);
  while (forged && !forge) forge = rollForge(g, luck);
  const bisa = Math.random() < BISA_CHANCE[forge ?? 'plain'] + luck * 0.08 ? pick(BISA_IDS) : undefined;
  dropPickup(g, 'weapon', x, y, weapon, forge, bisa);
  if (forge && forge !== 'tanso') {
    addText(g, x, y - 18, `${FORGES[forge].rarity}!`, FORGES[forge].color, true);
    addFx(g, 'sparkle', x, y - 6, 0.7, FORGES[forge].color);
    if (forge !== 'pilak' || bisa) sfx(g, 'rare');
  }
  if (bisa) addText(g, x, y - (forge && forge !== 'tanso' ? 28 : 18), `MAY BISA: ${BISA[bisa].name.toUpperCase()}`, BISA[bisa].color);
}

/** Open a kaban: barya, fireflies, maybe herbs, and a weapon or a whetstone (a great one holds both). */
function openChest(g: Game, c: Chest) {
  c.open = true;
  addFx(g, 'sparkle', c.x, c.y - 6, 0.5);
  addText(g, c.x, c.y - 14, c.big ? 'MALAKING KABAN!' : 'KABAN!', '#ffe882');
  sfx(g, 'boon');
  const coins = (c.big ? 14 : 5) + Math.floor(Math.random() * 4);
  for (let i = 0; i < coins; i++) dropPickup(g, 'coin', c.x, c.y + 8);
  for (let i = 0; i < (c.big ? 5 : 2); i++) dropPickup(g, 'energy_orb', c.x, c.y + 8);
  if (c.big || Math.random() < 0.4) dropPickup(g, 'potion_health', c.x, c.y + 8);
  const newWeapon = () => dropLoot(g, c.x + rand(-10, 10), c.y + 14, c.big ? 2 : 0.5);
  if (c.big) {
    newWeapon();
    dropPickup(g, 'whetstone', c.x - 8, c.y + 14);
    dropPickup(g, 'whetstone', c.x + 8, c.y + 14);
  } else if (Math.random() < 0.5) newWeapon();
  else dropPickup(g, 'whetstone', c.x, c.y + 12);
}

export function shoot(g: Game, x: number, y: number, angle: number, speed: number, dmg: number, fromHero: boolean, sprite: BulletSprite, r = 2.5, pierce = false, poison?: number) {
  const b: Bullet = {
    id: g.nextId++,
    x,
    y,
    vx: Math.cos(angle) * speed * (fromHero ? 1 : g.diff.shot),
    vy: Math.sin(angle) * speed * (fromHero ? 1 : g.diff.shot),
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

export function hurtHero(g: Game, h: Hero, dmg: number) {
  if (h.dash > 0 && !h.sakto && !h.down && !g.result) {
    // sakto: a blow slipped mid-roll. Time slows, light floods in, and the roll is ready again
    h.sakto = true;
    h.dodgeCd = 0;
    h.light = Math.min(LIGHT_MAX, h.light + LIGHT_MAX * 0.2);
    h.ult = Math.min(ULT_MAX, h.ult + 5);
    g.slowmo = 0.7;
    addText(g, h.x, h.y - 16, 'SAKTO!', '#82eed6');
    addFx(g, 'sparkle', h.x, h.y - 6, 0.4);
    sfx(g, 'dodge');
    return;
  }
  if (h.down || h.invuln > 0 || h.dash > 0 || h.dagit > 0 || h.shade > 0 || g.result) return;
  if (h.shield > 0) {
    // the kalasag turns the blow aside
    addText(g, h.x, h.y - 10, 'HARANG', '#82eed6');
    h.invuln = 0.3;
    return;
  }
  if (h.ward) {
    // the salt in her pocket
    h.ward = false;
    h.invuln = 0.6;
    addText(g, h.x, h.y - 10, 'ASIN', '#fff6e4');
    return;
  }
  dmg += biteOf(g);
  g.hurts++;
  if (g.combo.n >= COMBO_TIERS[0].n) addText(g, h.x, h.y - 22, 'PUTOL', '#b2a8c4');
  g.combo.n = g.combo.t = 0;
  let left = dmg;
  const absorbed = Math.min(h.armor, left);
  h.armor -= absorbed;
  left -= absorbed;
  h.hp -= left;
  h.invuln = 0.8;
  h.sinceHit = 0;
  g.shake = Math.max(g.shake, 0.3);
  g.hitstop = Math.max(g.hitstop, 0.06); // a beat to feel the blow
  addText(g, h.x, h.y - 10, `-${dmg}`, left > 0 ? '#ff5a5a' : '#82eed6');
  sfx(g, 'hurt');
  if (h.hp <= 0 && h.rise > 0) {
    // the rooster crows and Lam-ang stands again, as he did in the epic
    h.rise = 0;
    h.hp = h.maxHp;
    h.invuln = 1.5;
    addText(g, h.x, h.y - 16, 'MULING BUHAY!', '#ffe882');
    addFx(g, 'heal', h.x, h.y - 4, 0.6);
    sfx(g, 'heal');
    return;
  }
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
export function damageEnemy(g: Game, e: Enemy, dmg: number, by?: Hero) {
  if (!e.boss && !e.lb && e.hp > 0) {
    const from = by ?? nearestHero(g, e.x, e.y);
    sparks(g, e.x, e.y - 2, Math.atan2(e.y - from.y, e.x - from.x), 3, ICHOR[e.type]);
  }
  if (e.hp <= 0 || (e.boss && bossHidden(e.boss)) || e.lb?.mode === 'gone') return;
  const stunned = e.boss?.mode === 'stun' || e.lb?.mode === 'stun';
  const garlic = by?.charm === 'bawang' && (e.type === 'aswang' || e.type === 'manananggal' || e.type === 'tiyanak') ? 1.4 : 1;
  const edge = by ? (1 + by.weaponLv * WEAPON_LV_BONUS) * (by.rally > 0 ? 1.4 : 1) : 1;
  // a true blow: only heroes land them, and they ring
  const forge = by?.forge ? FORGES[by.forge] : null;
  const crit = !!by && Math.random() < CRIT_CHANCE + (forge?.crit ?? 0);
  // silver bites the aswang and her kin
  const bane = by?.forge === 'pilak' && SILVER_BANE.includes(e.type) ? 1.5 : 1;
  const guard = e.lb ? landBossGuard(e, by) : 1;
  const d = Math.round(dmg * (by?.mods.dmg ?? 1) * edge * (stunned ? 2 : 1) * garlic * bane * guard * (crit ? CRIT_MULT : 1) * 10) / 10;
  e.hp -= d;
  if (by && e.lb) landBossHurt(g, e, by);
  e.flash = 0.1;
  if (by && g.fx.length < 40) addFx(g, 'hit', e.x + rand(-3, 3), e.y + rand(-3, 3), 0.18);
  if (by) {
    const blessed = forge?.light ?? 1;
    by.light = Math.min(LIGHT_MAX, by.light + d * 1.3 * by.charge * blessed);
    by.ult = Math.min(ULT_MAX, by.ult + d * 0.25 * by.charge * blessed);
  }
  if (crit) {
    addText(g, e.x, e.y - 12, `${Math.round(d)}!`, '#ffba48', true);
    g.hitstop = Math.max(g.hitstop, 0.05);
    sfx(g, 'crit');
  } else {
    // a guarded blow shows green: the beetles took it
    addText(g, e.x, e.y - 10, `${Math.max(1, Math.round(d))}`, stunned ? '#ffe882' : guard < 1 ? '#9be36d' : '#ffffff');
    sfx(g, 'hit');
  }
  // every blow from a hero rocks a small creature back a little
  if (by && !ENEMIES[e.type].boss && e.hp > 0) push(g, e, by.x, by.y + 3, e.elite ? 1.5 : 3);
  if (by?.bisa) bisaStrike(g, e, d, by);
  if (e.hp <= 0) {
    killEnemy(g, e, by);
    if (e.boss) bossDefeated(g, e);
    else if (e.lb) landBossDefeated(g, e);
    else sfx(g, 'kill');
  }
}

/**
 * When an island is cleared, its kaban, dambana, boat, local, cave mouth and Aling Nena's wares
 * appear wherever there is room. A banga standing on one of those spots would be knocked over by
 * whoever walked up to it, so those jars are gone before anything appears on top of them.
 */
function clearJarsUnder(g: Game) {
  const spots = [g.boat, g.shrine, g.chest, g.caveDoor, g.npc, ...(g.shop?.items ?? [])].filter(Boolean) as Point[];
  g.jars = g.jars.filter((j) => spots.every((p) => dist(j.x, j.y, p.x, p.y) > 20));
}

/** Three to five banga on every island the crew fights on, away from the landing. */
function placeJars(g: Game) {
  const n = 3 + Math.floor(Math.random() * 3);
  const taken: Point[] = [ENTRY];
  for (let i = 0; i < n; i++) {
    const p = randomFloor(g, 50, taken);
    taken.push(p);
    g.jars.push({ id: g.nextId++, x: p.x, y: p.y, hp: 2, shake: 0 });
  }
}

/**
 * A blow on a banga: it wobbles, and the second one breaks it. Out spills barya, light, maybe herbs,
 * now and then a whetstone or a weapon, and once in a while a duwende who was sleeping in it.
 */
export function strikeJar(g: Game, j: Jar, kick = false) {
  if (j.hp <= 0) return;
  j.hp -= kick ? 2 : 1;
  j.shake = 0.25;
  if (j.hp > 0) {
    sparks(g, j.x, j.y - 4, -Math.PI / 2, 2, '#c98a52');
    sfx(g, 'hit');
    return;
  }
  sparks(g, j.x, j.y - 4, -Math.PI / 2, 10, '#b0683a');
  addFx(g, 'poof', j.x, j.y, 0.3);
  sfx(g, 'shatter');
  const r = Math.random();
  const coins = 1 + Math.floor(Math.random() * 3);
  for (let i = 0; i < coins; i++) dropPickup(g, 'coin', j.x, j.y);
  if (Math.random() < 0.45) for (let i = 0; i < 2; i++) dropPickup(g, 'energy_orb', j.x, j.y);
  if (r < 0.12) dropPickup(g, 'potion_health', j.x, j.y);
  else if (r < 0.16) dropPickup(g, 'whetstone', j.x, j.y);
  else if (r < 0.19) dropLoot(g, j.x, j.y, 0);
  else if (r > 0.93 && !g.cave) {
    const e = spawnEnemy(g, 'duwende', j.x, j.y);
    e.spawn = 0.2;
    addText(g, j.x, j.y - 14, 'ARAY!', '#ff8a7a');
  }
}

function updateJars(g: Game, dt: number) {
  for (const j of g.jars) {
    j.shake = Math.max(0, j.shake - dt);
    // walk into one and you knock it over
    for (const h of standing(g)) if (j.hp > 0 && dist(h.x, h.y + 3, j.x, j.y) < 8) strikeJar(g, j, true);
  }
  g.jars = g.jars.filter((j) => j.hp > 0);
}

/** What a weapon's bisa does when it lands: lightning that leaps on, or a fire that clings. */
let chaining = false;
function bisaStrike(g: Game, e: Enemy, d: number, by: Hero) {
  if (by.bisa === 'apoy' && e.hp > 0) e.poison = Math.max(e.poison, 1.5);
  if (by.bisa === 'kidlat' && !chaining && Math.random() < 0.2) {
    const next = g.enemies
      .filter((o) => o !== e && o.hp > 0 && o.spawn <= 0 && !(o.boss && bossHidden(o.boss)) && dist(o.x, o.y, e.x, e.y) < 80)
      .sort((a, b) => dist(a.x, a.y, e.x, e.y) - dist(b.x, b.y, e.x, e.y))[0];
    if (!next) return;
    addFx(g, 'bolt', next.x, next.y, 0.3);
    sparks(g, next.x, next.y - 4, -Math.PI / 2, 4, BISA.kidlat.color);
    sfx(g, 'zap');
    chaining = true; // the leap does not leap again
    damageEnemy(g, next, Math.max(2, d * 0.6), by);
    chaining = false;
  }
}

/** Combo tiers: the count where each is reached, its call, and its color. */
export const COMBO_TIERS = [
  { n: 5, name: 'SUNOD!', color: '#ffe882' },
  { n: 12, name: 'LIPOL!', color: '#ffba48' },
  { n: 25, name: 'BANGIS!', color: '#ff8a64' },
  { n: 40, name: 'MAHARLIKA!', color: '#ff8ad8' },
];
export const COMBO_TIME = 2.5;
/** The calm between waves, in seconds. */
export const BREATHER = 1.4;

/** Which tier a chain has reached, 0 for none. */
export function comboTier(n: number) {
  let t = 0;
  COMBO_TIERS.forEach((c, i) => {
    if (n >= c.n) t = i + 1;
  });
  return t;
}

/** A kill extends the chain; higher tiers pay more barya, light and antas for every kill. */
function chainKill(g: Game, e: Enemy, by?: Hero) {
  const c = g.combo;
  c.n++;
  c.t = COMBO_TIME;
  c.best = Math.max(c.best, c.n);
  const tier = comboTier(c.n);
  if (tier && c.n === COMBO_TIERS[tier - 1].n) {
    const call = COMBO_TIERS[tier - 1];
    const h = by ?? g.heroes[0];
    addText(g, h.x, h.y - 26, call.name, call.color);
    addFx(g, 'rally', h.x, h.y, 0.5);
    sfx(g, 'boon');
    g.shake = Math.max(g.shake, 0.2);
  }
  for (let i = 0; i < tier; i++) dropPickup(g, i % 2 ? 'energy_orb' : 'coin', e.x, e.y);
  return tier;
}

function killEnemy(g: Game, e: Enemy, by?: Hero) {
  g.kills++;
  addFx(g, 'poof', e.x, e.y, 0.36);
  if (!ENEMIES[e.type].boss) {
    // the creature flashes, flattens into the ground, and its spirit rises out of it
    g.fx.push({ id: g.nextId++, kind: 'death', x: e.x, y: e.y, t: 0.32, max: 0.32, sprite: e.type, flip: -e.facing, color: e.elite ? 'elite' : undefined });
    const n = e.elite ? 6 : 2;
    for (let i = 0; i < n; i++) g.fx.push({ id: g.nextId++, kind: 'wisp', x: e.x + rand(-5, 5), y: e.y - 4, t: 0.7 + i * 0.08, max: 0.9, vx: rand(-10, 10), vy: rand(-36, -22), color: ICHOR[e.type] });
    sparks(g, e.x, e.y - 2, -Math.PI / 2, e.elite ? 12 : 6, ICHOR[e.type]);
  }
  const tier = chainKill(g, e, by);
  gainXp(g, Math.ceil((e.maxHp / (3 * partyScale(g))) * (1 + 0.15 * tier)));
  // the world catches its breath on a kill: a heartbeat for a creature, longer for a champion
  g.hitstop = Math.max(g.hitstop, ENEMIES[e.type].boss ? 0.25 : e.elite ? 0.12 : 0.045);
  if (e.elite && !g.cave) {
    // a champion carries a whetstone or herbs
    dropPickup(g, Math.random() < 0.5 ? 'whetstone' : 'potion_health', e.x, e.y);
    addText(g, e.x, e.y - 18, 'KAMPEON!', '#ffba48');
    // and now and then a weapon, forged more often than not
    if (Math.random() < 0.15) dropLoot(g, e.x + 8, e.y, 1);
  }
  // every great spirit leaves a forged weapon behind
  if (ENEMIES[e.type].boss) dropLoot(g, e.x, e.y + 10, 3, true);
  // the great creatures carry a mutya
  const relic = RELIC_OF[e.type];
  if (relic && (ENEMIES[e.type].boss || (g.cave && e.elite))) applyRelic(g, relic, e.x, e.y);
  if (g.cave && e.elite) {
    // the cave's guardian falls; its hoard is behind it, on open floor (a big guardian can fall
    // against the rock, and a kaban set inside it could never be opened)
    const at = floorNear(g, e.x, e.y, []);
    g.chest = { x: at.x, y: at.y, open: false, big: true };
    g.banner = { text: 'NATALO ANG BANTAY', sub: 'The cave guardian is down. Open the great kaban.', t: 2.4 };
  }
  if (by) by.ult = Math.min(ULT_MAX, by.ult + 8 * by.charge);
  const def = ENEMIES[e.type];
  if (by?.bisa === 'dugo' && ++by.bisaKills % 6 === 0 && by.hp < by.maxHp) {
    by.hp = Math.min(by.maxHp, by.hp + 1);
    addText(g, by.x, by.y - 14, '+1', BISA.dugo.color);
    addFx(g, 'heal', by.x, by.y - 4, 0.4);
  }
  // a golden weapon shakes loose more barya, and so does a lucky one
  const gold = (by?.forge === 'ginto' ? 2 : 0) + (by?.bisa === 'swerte' ? 1 : 0);
  for (let i = 0; i < def.coins * (e.elite ? 5 : 1) + gold; i++) dropPickup(g, 'coin', e.x, e.y);
  const orbs = def.boss ? 10 : e.elite ? 5 : 1 + Math.floor(Math.random() * 2);
  for (let i = 0; i < orbs; i++) dropPickup(g, 'energy_orb', e.x, e.y);
  if (Math.random() < 0.06 + Math.max(...g.heroes.map((h) => h.mods.herbs))) dropPickup(g, 'potion_health', e.x, e.y);
}

/** Antas: the crew shares what it banishes; each level adds health, damage and a little speed. */
function gainXp(g: Game, amount: number) {
  for (const h of g.heroes) {
    if (h.gone || h.lv >= LEVEL_MAX) continue;
    h.xp += amount;
    while (h.lv < LEVEL_MAX && h.xp >= xpToNext(h.lv)) {
      h.xp -= xpToNext(h.lv);
      h.lv++;
      h.maxHp += 1;
      if (!h.down) h.hp = Math.min(h.maxHp, h.hp + 1);
      h.mods.dmg *= 1.06;
      h.mods.speed *= 1.015;
      addText(g, h.x, h.y - 18, `ANTAS ${h.lv}!`, '#ffe882');
      addFx(g, 'sparkle', h.x, h.y - 8, 0.5);
    }
  }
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

/** Laktawan: close the whole conversation at once. */
export function skipDialog(g: Game) {
  g.dialog = null;
}

/** What to do next, in a few words, for the line under the island's name. */
export function objective(g: Game, slot = 0): string {
  const stop = g.route[g.stage];
  if (g.travel) return '';
  if (stop.kind === 'port') return 'Talk to Haliya, then board the balangay';
  if (g.enemies.length) {
    const left = g.enemies.filter((e) => e.hp > 0).length;
    if (stop.kind === 'survive' && g.timer > 0) return `Hold out ${Math.ceil(g.timer)}s`;
    if (stop.kind === 'boss' || g.enemies.some((e) => ENEMIES[e.type].boss)) return 'Defeat the great spirit';
    return g.waves > 1 ? `${left} left  ·  wave ${g.wave}/${g.waves}` : `${left} left`;
  }
  if (g.exit) {
    const way = g.cave && g.cave.depth < CAVE_DEPTH ? 'take the steps down' : 'climb back to the island';
    // the guardian's great kaban comes first, or it is easy to walk past
    return g.chest && !g.chest.open ? `Kaban  ·  then ${way}` : way[0].toUpperCase() + way.slice(1);
  }
  const todo: string[] = [];
  if (g.chest && !g.chest.open) todo.push('Kaban');
  const h = g.heroes[slot] ?? g.heroes[0];
  if (g.shrine && !h.shrineUsed) todo.push('Dambana');
  if (g.shop?.items.some((i) => !i.sold)) todo.push('Tindahan');
  if (g.caveDoor) todo.push('Yungib');
  if (g.boat) return [...todo, g.home ? 'then home' : 'then the balangay'].join('  ·  ');
  return todo.join('  ·  ');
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
  if (g.arrive > 0) g.arrive = Math.max(0, g.arrive - dt);
  if (g.dialog) {
    for (const input of inputs) input.skill = input.dodge = false;
    return;
  }
  if (g.travel) {
    updateTravel(g, dt);
    return;
  }
  if (g.hitstop > 0) {
    // A press made during the freeze is held in the hero's buffer (which does not run down while
    // the world is still) and fires the moment it ends. A co-op partner's taps arrive only once,
    // so without this a dodge or skill pressed in the beat after a kill would simply vanish.
    g.heroes.forEach((h, i) => {
      const inp = inputs[i];
      if (!inp) return;
      if (inp.dodge) h.buf.dodge = INPUT_BUFFER;
      if (inp.skill) h.buf.skill = INPUT_BUFFER;
      if (inp.ult) h.buf.ult = INPUT_BUFFER;
      inp.dodge = inp.skill = inp.ult = false;
    });
    g.hitstop -= dt;
    return;
  }
  if (g.slowmo > 0) {
    g.slowmo -= dt;
    dt *= 0.35;
  }
  if (g.combo.t > 0) {
    g.combo.t -= dt;
    if (g.combo.t <= 0) g.combo.n = 0;
  }
  g.time += dt;
  g.shake = Math.max(0, g.shake - dt);
  if (g.titleCard) {
    g.titleCard.t -= dt;
    if (g.titleCard.t <= 0) g.titleCard = null;
  }
  if (g.banner) {
    g.banner.t -= dt;
    if (g.banner.t <= 0) g.banner = null;
  }
  for (const h of g.heroes) updateHero(g, h, inputs[h.slot] ?? NO_INPUT, dt);
  updateRevives(g, dt);
  updateEnemies(g, dt);
  updateBullets(g, dt);
  updatePickups(g, dt);
  updateJars(g, dt);
  updateShore(g, dt);
  updateHazards(g, dt);
  updateSurvive(g, dt);
  updateLamon(g, dt);
  if (g.npc) {
    const npc = g.npc;
    npc.talking = g.heroes.some((h) => dist(h.x, h.y, npc.x, npc.y) < 36);
    if (npc.talking && npc.name === 'HALIYA') npc.line = HALIYA_LINES[Math.floor(g.time / 4) % HALIYA_LINES.length];
  }
  if (g.shop) {
    for (const it of g.shop.items) {
      it.nag = Math.max(0, it.nag - dt);
      if (it.sold) continue;
      const buyer = standing(g).find((h) => dist(h.x, h.y, it.x, it.y) < 10);
      if (buyer) buy(g, buyer, it);
    }
  }
  for (const t of g.texts) {
    t.t -= dt;
    t.y -= 18 * dt;
    t.x += t.vx * dt;
    t.vx *= 1 - Math.min(1, 4 * dt);
  }
  g.texts = g.texts.filter((t) => t.t > 0);

  // island flow: waves, then the shrine and the boat (or, on the last island, victory)
  const stop = g.route[g.stage];
  if (stop.kind !== 'port' && !g.boat && !g.exit && g.enemies.length === 0 && !(stop.kind === 'survive' && g.timer > 0)) {
    if (g.wave > 0 && stop.kind !== 'boss' && g.hurts === g.waveHurts) {
      // malinis: the wave fell without the crew taking a hit
      const h = standing(g)[0] ?? g.heroes[0];
      for (let i = 0; i < 4 + g.wave; i++) dropPickup(g, 'coin', h.x, h.y - 10);
      dropPickup(g, 'energy_orb', h.x, h.y - 10);
      addText(g, h.x, h.y - 30, 'MALINIS!', '#82eed6');
      sfx(g, 'coin');
      g.waveHurts = -1; // paid once
    }
    if (stop.kind === 'endless' || g.wave < g.waves) {
      // a breath between waves: the loot comes in, then the next wave lands
      if (g.breather <= 0) {
        g.breather = BREATHER;
        if (stop.kind === 'endless') g.lamon = g.galit = 0; // the moon comes back between waves of the watch
      }
      else {
        g.breather -= dt;
        if (g.breather <= 0) spawnWave(g);
      }
    } else if (g.cave) {
      g.exit = { ...DOCK };
      if (g.cave.depth < CAVE_DEPTH) g.banner = { text: 'MAY DAAN PABABA', sub: 'A way down. Take the steps to go deeper.', t: 2 };
    } else if (g.stage === g.route.length - 1) {
      // the night is won: a last kaban, and the balangay home
      g.home = true;
      g.boat = { ...DOCK };
      const spot = randomFloor(g, 40, [g.boat]);
      g.chest = { x: spot.x, y: spot.y, open: false, big: stop.kind === 'boss' };
      g.banner = { text: 'TAGUMPAY!', sub: 'Open the kaban, then board the balangay home.', t: 2.6 };
      sfx(g, 'victory');
      clearJarsUnder(g);
    } else {
      g.boat = { ...DOCK };
      g.shrine = { x: CENTER.x, y: CENTER.y - TILE };
      const spot = randomFloor(g, 40, [g.shrine, g.boat]);
      g.chest = { x: spot.x, y: spot.y, open: false };
      const cave = g.caveStages.includes(g.stage);
      if (cave) g.caveDoor = randomFloor(g, 40, [g.shrine, g.boat, g.chest]);
      // the island's local comes out to thank the crew
      const local = g.run.mode === 'voyage' ? LOCALS[themeOf(g.room)] : undefined;
      const placed = [g.shrine, g.boat, g.chest, ...(g.caveDoor ? [g.caveDoor] : [])];
      if (local) {
        const at = floorNear(g, CENTER.x + 3 * TILE, CENTER.y - 2 * TILE, placed);
        g.npc = { x: at.x, y: at.y, talking: false, line: local.after, sprite: `npc_${local.id}`, name: local.name };
        placed.push(at);
      }
      // Aling Nena sails wherever the fighting is: her stall opens on every other island
      if (g.run.mode === 'voyage' && g.stage % 2 === 0) openShop(g, placed);
      clearJarsUnder(g);
      g.banner = {
        text: 'LIGTAS ANG ISLA',
        sub: cave ? 'The island is safe. Open the kaban, visit the dambana; a cave opens below.' : 'The island is safe. Open the kaban, visit the dambana, then sail on.',
        t: 2.6,
      };
    }
  }
  const touching = (o: { x: number; y: number } | null, r: number) => !!o && standing(g).some((h) => dist(h.x, h.y, o.x, o.y) < r);
  if (g.chest && !g.chest.open && touching(g.chest, 14)) openChest(g, g.chest);
  if (g.caveDoor && touching(g.caveDoor, 10) && !g.heroes.some((h) => h.choice)) {
    setOff(g, 'portal', 'cave', g.caveDoor);
    return;
  }
  if (g.exit && touching(g.exit, 10)) {
    setOff(g, 'portal', g.cave && g.cave.depth < CAVE_DEPTH ? 'cave' : 'surface', g.exit);
    return;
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
    setOff(g, 'sail', g.home ? 'home' : 'island', boat);
  }
}

/** Board the balangay or step into a cave mouth: the world holds while the crew goes. */
function setOff(g: Game, kind: Travel['kind'], to: TravelTo, from: { x: number; y: number }) {
  g.travel = { kind, to, t: 0, x: from.x, y: from.y };
  g.bullets = g.bullets.filter((b) => b.fromHero);
  if (kind === 'sail') {
    sfx(g, 'sail');
    g.banner = to === 'home' ? { text: 'PAUWI NA', sub: 'Home across the water, under the moon you saved.', t: TRAVEL_TIME.sail } : { text: 'TULAK NA!', sub: 'Push off. The next island waits.', t: TRAVEL_TIME.sail };
  } else {
    sfx(g, 'splash');
    addFx(g, 'ring', from.x, from.y, 0.6);
    addFx(g, 'sparkle', from.x, from.y - 6, 0.5);
  }
}

/** The crew drawn in toward the boat or the portal, then on to wherever they were going. */
function updateTravel(g: Game, dt: number) {
  const tr = g.travel!;
  tr.t += dt;
  g.time += dt;
  for (const f of g.fx) f.t -= dt;
  g.fx = g.fx.filter((f) => f.t > 0);
  if (g.banner) {
    g.banner.t -= dt;
    if (g.banner.t <= 0) g.banner = null;
  }
  // everyone still standing walks to the boat (or is pulled into the portal)
  const pull = Math.min(1, dt * (tr.kind === 'sail' ? 6 : 4));
  for (const h of standing(g)) {
    h.x += (tr.x - h.x) * pull;
    h.y += (tr.y - h.y) * pull;
    h.moving = tr.kind === 'sail';
  }
  if (tr.kind === 'portal' && Math.random() < dt * 12) addFx(g, 'sparkle', tr.x + rand(-8, 8), tr.y - rand(0, 14), 0.4);
  if (tr.t < TRAVEL_TIME[tr.kind]) return;
  g.travel = null;
  switch (tr.to) {
    case 'island':
      enterRoom(g, g.stage + 1);
      break;
    case 'home':
      g.result = 'victory';
      break;
    case 'cave':
      enterCave(g);
      break;
    case 'surface':
      leaveCave(g);
      break;
  }
}

/** Lamon ng Buwan: the moon wanes while creatures stand on the island, and they grow wild. */
function updateLamon(g: Game, dt: number) {
  const stop = g.route[g.stage];
  // the great spirits and the dawn watch keep their own clocks
  if (stop.kind === 'port' || stop.kind === 'boss' || stop.kind === 'survive') return;
  if (!g.enemies.some((e) => e.hp > 0 && !ENEMIES[e.type].boss)) return;
  g.lamon += dt * (sworn(g, 'lamon') ? 2 : 1);
  const galit = Math.min(LAMON_MAX, Math.floor(g.lamon / LAMON_STEP));
  if (galit > g.galit) {
    g.galit = galit;
    g.shake = Math.max(g.shake, 0.35);
    sfx(g, 'roar');
    g.banner = {
      text: galit === LAMON_MAX ? 'LAMON NA ANG BUWAN' : 'NILALAMON ANG BUWAN',
      sub: galit === LAMON_MAX ? 'The moon is gone. The creatures run wild.' : 'The serpent feeds. Finish them before the moon is gone.',
      t: 2,
    };
  }
}

/** Survive levels: creatures keep coming until the timer runs out, then the night ends. */
function updateSurvive(g: Game, dt: number) {
  const stop = g.route[g.stage];
  if (stop.kind !== 'survive' || g.timer <= 0) return;
  g.timer -= dt;
  g.spawnCd -= dt;
  if (g.timer <= 0) {
    g.timer = 0;
    g.enemies = [];
    g.bullets = g.bullets.filter((b) => b.fromHero);
    g.banner = { text: 'MADALING-ARAW', sub: 'Dawn. The creatures melt back into the dark.', t: 2.5 };
    return;
  }
  if (g.spawnCd <= 0 && g.enemies.length < 4 + stop.tier + g.heroes.length) {
    g.spawnCd = Math.max(1.2, 3 - stop.tier * 0.3);
    for (let i = 0; i < 2; i++) {
      const p = randomFloor(g, 100);
      spawnEnemy(g, pick(stop.pool), p.x, p.y);
    }
  }
}

/** Jars, venom pools, boulders and falling shells. */
function updateHazards(g: Game, dt: number) {
  for (const f of g.fx) {
    f.t -= dt;
    if (f.vx !== undefined) {
      f.x += f.vx * dt;
      f.y += f.vy! * dt;
      if (f.kind === 'spark') f.vy! += 220 * dt; // sparks fall; wisps keep rising
    }
  }
  g.fx = g.fx.filter((f) => f.t > 0);
  const keep: Hazard[] = [];
  for (const z of g.hazards) {
    z.t -= dt;
    if (z.kind === 'pool') {
      // rolling through venom is no clever dodge: the pool only stings those on foot
      for (const h of g.heroes) if (h.dash <= 0 && dist(h.x, h.y + 4, z.x, z.y) < z.r) hurtHero(g, h, z.dmg);
      if (z.t > 0) keep.push(z);
      continue;
    }
    if (z.t > 0) {
      keep.push(z);
      continue;
    }
    if (z.kind === 'jar') {
      for (let i = 0; i < 10; i++) shoot(g, z.x, z.y, (i / 10) * Math.PI * 2, 70, 1, false, 'shot_bug', 3);
      addFx(g, 'boom', z.x, z.y, 0.35);
      sfx(g, 'burst');
    } else if (z.kind === 'boulder') {
      for (const h of g.heroes) if (dist(h.x, h.y, z.x, z.y) < z.r) hurtHero(g, h, z.dmg);
      for (let i = 0; i < 8; i++) shoot(g, z.x, z.y, (i / 8) * Math.PI * 2 + 0.2, 80, 1, false, 'shot_pebble', 3);
      addFx(g, 'boom', z.x, z.y, 0.4);
      g.shake = 0.3;
      sfx(g, 'slam');
    } else if (z.kind === 'shell') {
      const by = z.owner === undefined ? undefined : g.heroes[z.owner];
      for (const e of g.enemies) if (dist(e.x, e.y, z.x, z.y) < z.r + radiusOf(e)) damageEnemy(g, e, z.dmg, by);
      addFx(g, 'boom', z.x, z.y, 0.35);
      sfx(g, 'burst');
    }
  }
  g.hazards = keep;
}

export function addFx(g: Game, kind: Fx['kind'], x: number, y: number, t: number, color?: string, angle?: number) {
  g.fx.push({ id: g.nextId++, kind, x, y, t, max: t, color, angle });
}

/**
 * A firearm going off, felt in proportion to its weight: a flash at the muzzle always; smoke, a
 * shove back and a harder shake for the long guns; and for the culverin a beat of held time.
 * The shake moves the camera, the shove moves the hero (a small, real step back).
 */
const GUN_FEEL = {
  light: { shake: 0.05, kick: 0, smoke: false, stop: 0 },
  heavy: { shake: 0.14, kick: 4, smoke: true, stop: 0 },
  cannon: { shake: 0.3, kick: 9, smoke: true, stop: 0.05 },
} as const;

function gunFeel(g: Game, h: Hero, tier: keyof typeof GUN_FEEL, mx: number, my: number) {
  const f = GUN_FEEL[tier];
  addFx(g, 'muzzle', mx, my, tier === 'light' ? 0.07 : 0.1, undefined, h.aim);
  if (f.smoke) addFx(g, 'smoke', mx + Math.cos(h.aim) * 4, my + Math.sin(h.aim) * 4, 0.5);
  if (f.kick) moveBody(g, h, -Math.cos(h.aim) * f.kick, -Math.sin(h.aim) * f.kick, 5);
  g.shake = Math.max(g.shake, f.shake);
  if (f.stop) g.hitstop = Math.max(g.hitstop, f.stop);
}

/** A spray of sparks thrown away from a blow (`angle` points away from the attacker). */
export function sparks(g: Game, x: number, y: number, angle: number, n: number, color = '#ffe8a0') {
  for (let i = 0; i < n; i++) {
    const a = angle + rand(-0.7, 0.7);
    const v = rand(50, 110);
    g.fx.push({ id: g.nextId++, kind: 'spark', x, y, t: rand(0.2, 0.35), max: 0.35, color, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40 });
  }
}

/** What each creature bleeds when struck: the colour of its sparks. */
const ICHOR: Partial<Record<EnemyType, string>> = {
  duwende: '#ffd27a', manananggal: '#ff6b6b', tikbalang: '#ffe8a0', kapre: '#ffb26b', sigbin: '#c7b8ff',
  santelmo: '#ffcf4a', tiyanak: '#ff8aa0', wakwak: '#ff4c56', amomongo: '#f2efe2', nuno: '#9be36d', siyokoy: '#82eed6',
};

export function addHazard(g: Game, kind: Hazard['kind'], x: number, y: number, r: number, t: number, dmg: number, owner?: number) {
  g.hazards.push({ id: g.nextId++, kind, x, y, r, t, max: t, dmg, owner });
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

/** What auto-aim turns to: the nearest creature in sight, or a great spirit's sack or tube if one is nearer. */
function nearestTarget(g: Game, h: Hero): { x: number; y: number } | null {
  let best: { x: number; y: number } | null = null;
  let bd = 190;
  for (const e of g.enemies) {
    if (e.spawn > 0 || e.hp <= 0 || (e.boss && bossHidden(e.boss)) || e.lb?.mode === 'gone') continue;
    const d = dist(h.x, h.y, e.x, e.y);
    if (d < bd && lineOfSight(g, h.x, h.y + 2, e.x, e.y)) {
      bd = d;
      best = e;
    }
  }
  for (const p of bossProps(g)) {
    const d = dist(h.x, h.y, p.x, p.y - 4);
    if (d < bd && lineOfSight(g, h.x, h.y + 2, p.x, p.y - 4)) {
      bd = d;
      best = { x: p.x, y: p.y - 4 };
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
    // anything pressed right against the hero is struck whatever the swing's angle
    if (d < reach + radiusOf(e) && (d < radiusOf(e) + 6 || angleDiff(Math.atan2(e.y - cy, e.x - h.x), aim) < arc)) {
      const w = WEAPONS[h.weapon];
      const crit = w.melee && w.crit && Math.random() < w.crit;
      if (crit) {
        addText(g, e.x, e.y - 16, 'SAPOL!', '#ffba48');
        g.hitstop = Math.max(g.hitstop, 0.03);
      }
      damageEnemy(g, e, crit ? dmg * 2 : dmg, h);
      if (w.melee && w.poison) {
        e.poison = w.poison;
        if (e.poisonTick <= 0) e.poisonTick = 0.5;
      }
      if (w.melee && w.knock && !ENEMIES[e.type].boss && e.hp > 0) push(g, e, h.x, cy, w.knock);
    }
  }
  for (const b of g.bullets) {
    if (b.fromHero) continue;
    if (dist(h.x, cy, b.x, b.y) < reach + 6 && angleDiff(Math.atan2(b.y - cy, b.x - h.x), aim) < arc) b.life = 0;
  }
  for (const gong of g.gongs) {
    if (dist(h.x, cy, gong.x, gong.y) < reach + 6 && angleDiff(Math.atan2(gong.y - cy, gong.x - h.x), aim) < arc) ringGong(g, gong);
  }
  for (const j of g.jars) {
    const d = dist(h.x, cy, j.x, j.y);
    if (d < reach + 6 && (d < 12 || angleDiff(Math.atan2(j.y - cy, j.x - h.x), aim) < arc)) strikeJar(g, j);
  }
  // a great spirit's salt sacks and bamboo tubes
  for (const p of bossProps(g)) {
    const d = dist(h.x, cy, p.x, p.y);
    if (d < reach + 6 && (d < 12 || angleDiff(Math.atan2(p.y - cy, p.x - h.x), aim) < arc)) strikeProp(g, p);
  }
}

/** Shove a creature directly away from a point, stopping at walls and water. */
function push(g: Game, e: Enemy, fx: number, fy: number, amount: number) {
  const d = dist(e.x, e.y, fx, fy) || 1;
  for (let i = 0; i < 4; i++) moveBody(g, e, ((e.x - fx) / d) * (amount / 4), ((e.y - fy) / d) * (amount / 4), radiusOf(e) - 1);
}

function updateHero(g: Game, h: Hero, input: Input, dt: number) {
  const m = h.mods;
  if (h.down || h.choice) {
    // the fallen wait for help; a player at the dambana is busy choosing
    h.moving = false;
    input.skill = input.dodge = input.ult = false;
    h.buf.dodge = h.buf.skill = h.buf.ult = 0;
    return;
  }
  h.invuln = Math.max(0, h.invuln - dt);
  h.atkCd = Math.max(0, h.atkCd - dt);
  h.dodgeCd = Math.max(0, h.dodgeCd - dt);
  h.swing = Math.max(0, h.swing - dt);
  h.spin = Math.max(0, h.spin - dt);
  h.cast = Math.max(0, h.cast - dt);
  h.shield = Math.max(0, h.shield - dt);
  h.slow = Math.max(0, h.slow - dt);
  h.atkAnim = Math.max(0, h.atkAnim - dt);
  h.rally = Math.max(0, h.rally - dt);
  h.rise = Math.max(0, h.rise - dt);
  if (h.shield > 0) {
    // the raised kalasag turns shots back on the creatures that threw them
    for (const b of g.bullets) {
      if (b.fromHero || dist(b.x, b.y, h.x, h.y + 2) > 20) continue;
      b.fromHero = true;
      b.owner = h.slot;
      b.vx *= -1.3;
      b.vy *= -1.3;
      b.dmg = 3;
      b.homing = undefined;
      b.life = 1.5;
    }
  }
  h.sinceHit += dt;
  updatePowers(g, h, dt);

  // amulets recharge after a quiet moment (under the vow of no fence, only on a cleared island)
  const regen = m.regen * g.diff.regen;
  const fenced = !sworn(g, 'bakod') || g.enemies.length === 0;
  if (fenced && h.sinceHit > 4 / regen && h.armor < h.maxArmor) {
    h.armorTick += dt * regen;
    if (h.armorTick >= 1.5) {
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

  // a press a moment too early is held, and fires the instant it can
  const b = h.buf;
  if (input.dodge) b.dodge = INPUT_BUFFER;
  if (input.skill) b.skill = INPUT_BUFFER;
  if (input.ult) b.ult = INPUT_BUFFER;
  input.dodge = input.skill = input.ult = false;

  // dodge (iwas): a short roll through danger
  if (b.dodge > 0) {
    b.dodge -= dt;
    if (h.dodgeCd <= 0 && h.dash <= 0) {
      b.dodge = 0;
      const m2 = Math.hypot(mx, my);
      h.dashDx = m2 > 0.1 ? mx / m2 : h.facing;
      h.dashDy = m2 > 0.1 ? my / m2 : 0;
      h.dash = 0.2;
      h.sakto = false;
      h.invuln = Math.max(h.invuln, 0.3);
      h.dodgeCd = 0.9 * m.dodgeCd;
      addFx(g, 'dust', h.x, h.y + 7, 0.36);
      sfx(g, 'dodge');
    }
  }
  if (h.dagit > 0) {
    // Banog's hawk dive carries him; nothing else moves him
  } else if (h.dash > 0) {
    h.dash -= dt;
    moveBody(g, h, h.dashDx * 240 * dt, h.dashDy * 240 * dt, 5);
  } else {
    const slow = h.slow > 0 ? 0.5 : 1;
    const swift = h.shade > 0 ? 1.6 : 1; // a shade among the dead moves like smoke
    moveBody(g, h, mx * h.def.speed * m.speed * slow * swift * dt, my * h.def.speed * m.speed * slow * swift * dt, 5);
  }
  h.moving = mag > 0.15 || h.dash > 0;
  if (h.moving) h.walk += dt;
  if (h.moving && h.dash <= 0 && h.walk - h.dustAt > 0.3) {
    h.dustAt = h.walk;
    addFx(g, 'dust', h.x - h.facing * 3, h.y + 8, 0.36);
  }

  const target = nearestTarget(g, h);
  if (target) h.aim = Math.atan2(target.y - h.y, target.x - h.x);
  else if (mag > 0.15) h.aim = Math.atan2(my, mx);
  h.facing = Math.cos(h.aim) < 0 ? -1 : 1;

  if (b.skill > 0) {
    b.skill -= dt;
    if (h.light >= LIGHT_MAX) {
      b.skill = 0;
      castSkill(g, h);
    }
  }
  if (b.ult > 0) {
    b.ult -= dt;
    if (h.ult >= ULT_MAX) {
      b.ult = 0;
      castUlt(g, h);
    }
  }

  const w = WEAPONS[h.weapon];
  const forge = h.forge ? FORGES[h.forge] : null;
  const hit = w.damage * (forge?.dmg ?? 1);
  if (input.attack && h.atkCd <= 0 && h.dagit <= 0) {
    if (w.melee) {
      slash(g, h, h.aim, w.radius * m.reach, ((w.arc ?? 75) * Math.PI) / 180, hit);
      h.swing = 0.14;
      h.swingAim = h.aim;
      sfx(g, 'slash');
    } else {
      // shots leave close to the body so a creature at point-blank range is still hit
      const gx = h.x + Math.cos(h.aim) * 3;
      const gy = h.y + 3 + Math.sin(h.aim) * 3;
      const n = w.count ?? 1;
      for (let i = 0; i < n; i++) {
        const fan = n > 1 ? (i / (n - 1) - 0.5) * 2 * w.spread : rand(-w.spread, w.spread);
        const b = shoot(g, gx, gy, h.aim + fan, w.speed, hit, true, w.sprite!, w.radius, w.pierce || m.pierce, w.poison);
        b.owner = h.slot;
        b.splash = w.splash;
        b.hold = w.hold;
        if (w.seek) b.homing = 5;
      }
      if (w.gun) gunFeel(g, h, w.gun, h.x + Math.cos(h.aim) * 10, h.y + 3 + Math.sin(h.aim) * 10);
      sfx(g, w.gun === 'cannon' ? 'burst' : w.gun ? 'gun' : w.sprite === 'shot_arrow' || w.sprite === 'shot_fire' ? 'bow' : w.sprite === 'shot_spirit' ? 'orb' : w.sprite === 'shot_ball' ? 'burst' : 'dart');
    }
    h.atkCd = w.rate * (forge?.rate ?? 1) * m.rate * (h.rally > 0 ? 0.7 : 1) * (h.bisa === 'hangin' ? 0.85 : 1);
    h.atkAnim = Math.min(0.2, h.atkCd);
  }
}

/**
 * The moment every cast shares, whoever the hero: the casting pose, a burst in the hero's color,
 * the power's name called out, and a shake. Each power then adds its own effect.
 */
function castFlourish(g: Game, h: Hero, name: string, ult: boolean) {
  h.cast = ult ? CAST_TIME.ult : CAST_TIME.skill;
  h.castUlt = ult;
  addFx(g, 'cast', h.x, h.y + 3, ult ? 0.7 : 0.45, h.def.color);
  addFx(g, 'sparkle', h.x, h.y - 12, 0.3);
  addText(g, h.x, h.y - (ult ? 18 : 14), `${name.toUpperCase()}!`, ult ? '#ff8ad8' : '#ffe882');
  g.shake = Math.max(g.shake, ult ? 0.35 : 0.15);
}

/** The ultimates: big moments that change a fight, charged slowly by kills and damage. */
function castUlt(g: Game, h: Hero) {
  h.ult = 0;
  h.skillHits = BOSS_SKILL_HITS;
  sfx(g, 'stun');
  castFlourish(g, h, h.def.ult.name, true);
  switch (h.def.id) {
    case 'kidlat': // lightning on every creature
      for (const e of [...g.enemies]) {
        if (e.hp <= 0 || (e.boss && bossHidden(e.boss))) continue;
        addFx(g, 'bolt', e.x, e.y, 0.45);
        e.stun = Math.max(e.stun, 1.2);
        damageEnemy(g, e, 18, h);
      }
      break;
    case 'liksi':
      h.stars = 3;
      break;
    case 'mayumi':
      h.spirit = 8;
      break;
    case 'amihan': // heal the crew and lift the fallen
      for (const o of g.heroes) {
        if (o.gone) continue;
        if (o.down) {
          o.down = false;
          o.revive = 0;
          o.hp = 0;
          addText(g, o.x, o.y - 16, 'BANGON!', '#ffe882');
        }
        o.hp = Math.min(o.maxHp, o.hp + 4);
        o.armor = o.maxArmor;
        o.invuln = Math.max(o.invuln, 2);
        addFx(g, 'star', o.x, o.y - 6, 0.6);
      }
      sfx(g, 'heal');
      break;
    case 'banog': // the hawk's dive along the aim
      h.dagit = 0.4;
      h.dagitHit = [];
      h.invuln = Math.max(h.invuln, 0.6);
      break;
    case 'dalisay': // the great noise: everything is struck and stunned, every agung rings
      addFx(g, 'ring', h.x, h.y, 0.8);
      for (const e of [...g.enemies]) {
        if (e.hp <= 0 || (e.boss && bossHidden(e.boss))) continue;
        e.stun = Math.max(e.stun, 2);
        damageEnemy(g, e, 10, h);
      }
      for (const gong of g.gongs) ringGong(g, gong);
      break;
    case 'hiraya': // the monsoon wind throws everything back and clears the air
      addFx(g, 'ring', h.x, h.y, 0.6);
      g.bullets = g.bullets.filter((b) => b.fromHero);
      for (const e of [...g.enemies]) {
        if (e.hp <= 0 || (e.boss && bossHidden(e.boss))) continue;
        const d = dist(e.x, e.y, h.x, h.y) || 1;
        if (!e.boss) moveBody(g, e, ((e.x - h.x) / d) * 60, ((e.y - h.y) / d) * 60, radiusOf(e) - 1);
        damageEnemy(g, e, 8, h);
      }
      break;
    case 'lamang': // the rooster crows: heal, and death will not keep him for a while
      h.hp = Math.min(h.maxHp, h.hp + 4);
      h.rise = 10;
      addFx(g, 'heal', h.x, h.y - 4, 0.6);
      sfx(g, 'heal');
      break;
    case 'urduja': // a storm of blades all around her
      h.storm = 3;
      h.invuln = Math.max(h.invuln, 0.5);
      break;
    case 'alon': { // shells fall on the creatures in sight
      const targets = g.enemies.filter((e) => e.hp > 0 && !(e.boss && bossHidden(e.boss))).slice(0, 10);
      targets.forEach((e, i) => addHazard(g, 'shell', e.x, e.y, 26, 0.25 + i * 0.09, 16, h.slot));
      break;
    }
    case 'aliguyon': // Pumbakhayon answers: his old rival fights beside him
      h.ally = 8;
      addText(g, h.x - 14, h.y - 24, 'KAPATID!', '#9be36d');
      break;
    case 'sulayman': { // the four monsters of Mindanao: the four strongest creatures, cut down in turn
      const prey = g.enemies
        .filter((e) => e.hp > 0 && e.spawn <= 0 && !(e.boss && bossHidden(e.boss)) && e.lb?.mode !== 'gone')
        .sort((a, b) => b.hp - a.hp)
        .slice(0, 4);
      prey.forEach((e, i) => {
        addFx(g, 'bolt', e.x, e.y, 0.3 + i * 0.12, h.def.color);
        sparks(g, e.x, e.y - 4, -Math.PI / 2, 8, '#ffe8a0');
        e.stun = Math.max(e.stun, 0.8);
        damageEnemy(g, e, ENEMIES[e.type].boss ? 22 : 30, h);
      });
      h.invuln = Math.max(h.invuln, 0.6);
      break;
    }
    case 'tuwaang': // down among the dead: untouchable and swift, and his passing strikes
      h.shade = 5;
      break;
    case 'pira': { // every gun in the forge at once
      for (let i = 0; i < 18; i++) {
        const b = shoot(g, h.x, h.y + 2, h.aim + (i / 17 - 0.5) * 2.1, 360, 6, true, 'shot_bullet', 2.5, true);
        b.owner = h.slot;
        b.skill = true;
      }
      const targets = g.enemies.filter((e) => e.hp > 0 && !(e.boss && bossHidden(e.boss))).slice(0, 4);
      targets.forEach((e, i) => addHazard(g, 'shell', e.x, e.y, 24, 0.35 + i * 0.12, 12, h.slot));
      gunFeel(g, h, 'cannon', h.x + Math.cos(h.aim) * 10, h.y + 3 + Math.sin(h.aim) * 10);
      break;
    }
  }
}

/** Powers that last a few seconds: the star rain, the anito, the hawk dive. */
function updatePowers(g: Game, h: Hero, dt: number) {
  h.fxCd -= dt;
  if (h.stars > 0) {
    h.stars -= dt;
    if (h.fxCd <= 0) {
      h.fxCd = 0.12;
      // creatures first; a great spirit takes only as many stars as a skill burst could land
      const live = g.enemies.filter((e) => e.hp > 0 && e.spawn <= 0 && !(e.boss && bossHidden(e.boss)) && (!ENEMIES[e.type].boss || h.skillHits > 0));
      const small = live.filter((e) => !ENEMIES[e.type].boss);
      if (live.length) {
        const e = pick(small.length ? small : live);
        if (ENEMIES[e.type].boss) h.skillHits--;
        addFx(g, 'star', e.x, e.y, 0.3);
        damageEnemy(g, e, 6, h);
      }
    }
  }
  if (h.spirit > 0) {
    h.spirit -= dt;
    if (h.fxCd <= 0) {
      h.fxCd = 0.3;
      const t = nearestTarget(g, h);
      const a = g.time * 3;
      const sx = h.x + Math.cos(a) * 14;
      const sy = h.y + Math.sin(a) * 14;
      if (t) {
        const b = shoot(g, sx, sy, Math.atan2(t.y - sy, t.x - sx), 190, 5, true, 'shot_spirit', 4, true);
        b.owner = h.slot;
        b.skill = true;
      }
    }
  }
  if (h.storm > 0) {
    h.storm -= dt;
    h.spin = Math.max(h.spin, 0.1);
    if (h.fxCd <= 0) {
      h.fxCd = 0.15;
      slash(g, h, 0, 50 * h.mods.reach, Math.PI + 0.01, 5);
    }
  }
  if (h.ally > 0) {
    // Pumbakhayon keeps behind his brother's shoulder and hurls spears at whatever is closest
    // (a throw every 0.35 s of the time left, on its own beat, apart from any other power)
    const was = h.ally;
    h.ally -= dt;
    if (Math.floor(was / 0.35) !== Math.floor(h.ally / 0.35)) {
      const ax = h.x - h.facing * 14;
      const ay = h.y - 4;
      const t = nearestCreature(g, ax, ay, 200);
      if (t) {
        const b = shoot(g, ax, ay, Math.atan2(t.y - ay, t.x - ax), 250, 8, true, 'shot_spear', 3, true);
        b.owner = h.slot;
        b.skill = true;
      }
    }
  }
  if (h.shade > 0) {
    // among the dead he passes through them, and they feel it
    const was = h.shade;
    h.shade -= dt;
    if (Math.floor(was / 0.25) !== Math.floor(h.shade / 0.25)) {
      for (const e of [...g.enemies]) {
        if (e.hp <= 0 || dist(e.x, e.y, h.x, h.y) > radiusOf(e) + 14 || (e.boss && bossHidden(e.boss))) continue;
        damageEnemy(g, e, 6, h);
      }
    }
  }
  const tur = h.turret;
  if (tur) {
    tur.t -= dt;
    tur.cd -= dt;
    const t = nearestCreature(g, tur.x, tur.y, 220);
    if (t && tur.cd <= 0) {
      tur.cd = 0.4;
      const a = Math.atan2(t.y - tur.y, t.x - tur.x);
      const b = shoot(g, tur.x, tur.y - 2, a, 300, 4, true, 'shot_bullet', 2);
      b.owner = h.slot;
      addFx(g, 'muzzle', tur.x + Math.cos(a) * 8, tur.y - 2 + Math.sin(a) * 8, 0.07, undefined, a);
      sfx(g, 'gun');
    }
    if (tur.t <= 0) {
      addFx(g, 'poof', tur.x, tur.y, 0.36);
      h.turret = null;
    }
  }
  const dog = h.dog;
  if (dog) {
    // the white dog runs down the nearest creature and bites
    dog.t -= dt;
    dog.bite -= dt;
    const prey = nearestCreature(g, dog.x, dog.y, 160);
    const tx = prey ? prey.x : h.x - h.facing * 10;
    const ty = prey ? prey.y : h.y + 4;
    const d = dist(dog.x, dog.y, tx, ty);
    if (d > 4) moveBody(g, dog, ((tx - dog.x) / d) * 150 * dt, ((ty - dog.y) / d) * 150 * dt, 3);
    if (prey && d < radiusOf(prey) + 7 && dog.bite <= 0) {
      dog.bite = 0.35;
      damageEnemy(g, prey, 4, h);
    }
    if (dog.t <= 0) {
      addFx(g, 'poof', dog.x, dog.y, 0.36);
      h.dog = null;
    }
  }
  if (h.dagit > 0) {
    h.dagit -= dt;
    moveBody(g, h, Math.cos(h.aim) * 420 * dt, Math.sin(h.aim) * 420 * dt, 5);
    for (const e of g.enemies) {
      if (e.hp <= 0 || h.dagitHit.includes(e.id) || dist(h.x, h.y, e.x, e.y) > radiusOf(e) + 12) continue;
      h.dagitHit.push(e.id);
      damageEnemy(g, e, 25, h);
    }
  }
}

function castSkill(g: Game, h: Hero) {
  h.light = 0;
  h.skillHits = BOSS_SKILL_HITS;
  sfx(g, 'skill');
  castFlourish(g, h, h.def.skill.name, false);
  switch (h.def.id) {
    case 'kidlat':
      slash(g, h, 0, 46 * h.mods.reach, Math.PI + 0.01, 14);
      h.spin = 0.35;
      h.invuln = Math.max(h.invuln, 0.4);
      g.shake = 0.2;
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
      addFx(g, 'heal', h.x, h.y - 4, 0.6);
      addText(g, h.x, h.y - 24, '+2', '#62b24a');
      break;
    case 'banog':
      h.shield = 3;
      break;
    case 'dalisay': // a gong blast: everything close is stunned
      addFx(g, 'ring', h.x, h.y, 0.5);
      for (const e of [...g.enemies]) {
        if (e.hp <= 0 || dist(e.x, e.y, h.x, h.y) > 80 || (e.boss && bossHidden(e.boss))) continue;
        e.stun = Math.max(e.stun, 2);
        damageEnemy(g, e, 6, h);
      }
      for (const gong of g.gongs) if (dist(gong.x, gong.y, h.x, h.y) < 80) ringGong(g, gong);
      g.shake = 0.25;
      break;
    case 'hiraya': { // a fishing net thrown ahead holds what it lands on
      const nx = h.x + Math.cos(h.aim) * 70;
      const ny = h.y + Math.sin(h.aim) * 70;
      addFx(g, 'ring', nx, ny, 0.5);
      for (const e of g.enemies) if (e.hp > 0 && dist(e.x, e.y, nx, ny) < 40 + radiusOf(e)) e.stun = Math.max(e.stun, ENEMIES[e.type].boss ? 1.2 : 2.5);
      break;
    }
    case 'lamang':
      h.dog = { x: h.x + h.facing * 8, y: h.y + 4, t: 6, bite: 0 };
      break;
    case 'urduja': // the war cry: everyone close fights harder
      addFx(g, 'rally', h.x, h.y, 0.5);
      for (const o of standing(g)) {
        if (dist(o.x, o.y, h.x, h.y) > 90) continue;
        o.rally = 5;
        if (o !== h) addText(g, o.x, o.y - 14, 'LABAN!', '#ff8a64');
      }
      g.shake = 0.15;
      break;
    case 'alon':
      for (const off of [-0.2, 0, 0.2]) {
        const b = shoot(g, h.x, h.y + 2, h.aim + off, 160, 10, true, 'shot_ball', 3.5);
        b.owner = h.slot;
        b.splash = 26;
        b.skill = true;
      }
      g.shake = 0.2;
      break;
    case 'aliguyon': // the top spins: his spear sweeps all around for a moment
      h.storm = 1.3;
      h.invuln = Math.max(h.invuln, 0.3);
      break;
    case 'sulayman': { // he flies, as he flew to Mindanao, and lands where he aims
      const from = { x: h.x, y: h.y };
      moveBody(g, h, Math.cos(h.aim) * 70, Math.sin(h.aim) * 70, 5);
      addFx(g, 'dust', from.x, from.y + 6, 0.3);
      addFx(g, 'ring', h.x, h.y, 0.4);
      addFx(g, 'dust', h.x - 6, h.y + 6, 0.3);
      addFx(g, 'dust', h.x + 6, h.y + 6, 0.3);
      for (const e of [...g.enemies]) {
        if (e.hp <= 0 || dist(e.x, e.y, h.x, h.y) > 42 + radiusOf(e) || (e.boss && bossHidden(e.boss))) continue;
        e.stun = Math.max(e.stun, 0.8);
        damageEnemy(g, e, 12, h);
      }
      h.invuln = Math.max(h.invuln, 0.35);
      g.shake = 0.25;
      sfx(g, 'slam');
      break;
    }
    case 'tuwaang': { // the lightning carries him; it strikes where he leaves and where he lands
      const ends = [{ x: h.x, y: h.y }];
      moveBody(g, h, Math.cos(h.aim) * 80, Math.sin(h.aim) * 80, 5);
      ends.push({ x: h.x, y: h.y });
      for (const p of ends) {
        addFx(g, 'bolt', p.x, p.y, 0.35);
        for (const e of [...g.enemies]) {
          if (e.hp <= 0 || dist(e.x, e.y, p.x, p.y) > 28 + radiusOf(e) || (e.boss && bossHidden(e.boss))) continue;
          e.stun = Math.max(e.stun, 1);
          damageEnemy(g, e, 8, h);
        }
      }
      h.invuln = Math.max(h.invuln, 0.3);
      break;
    }
    case 'pira': // a swivel gun set down on the spot
      h.turret = { x: h.x + Math.cos(h.aim) * 10, y: h.y + 4, t: 7, cd: 0 };
      addFx(g, 'dust', h.turret.x, h.turret.y + 4, 0.3);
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

/** True when a body of half-width `hw` could walk the straight line between two points. */
function walkLine(g: Game, ax: number, ay: number, bx: number, by: number, hw: number) {
  const steps = Math.ceil(dist(ax, ay, bx, by) / 4);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (!boxFree(g, ax + (bx - ax) * t, ay + (by - ay) * t, hw)) return false;
  }
  return true;
}

/**
 * Walk straight at the hero when the way is clear for the whole body, otherwise down the flow field.
 * (A plain line of sight let creatures press forever against water or a pillar corner.)
 */
function chaseDir(g: Game, e: Enemy, h: Hero, field: number[], ux: number, uy: number): [number, number] {
  if (walkLine(g, e.x, e.y, h.x, h.y, radiusOf(e) - 1)) return [ux, uy];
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
  const pace = paceOf(g);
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
    if (e.stun > 0) {
      e.stun -= dt;
      continue;
    }
    if (e.boss) {
      updateBoss(g, e, e.boss, dt);
      continue;
    }
    if (e.lb) {
      updateLandBoss(g, e, e.lb, dt);
      continue;
    }
    if (e.hp <= 0) continue;
    // creatures live faster on deeper islands, under a waning moon, and under the vow of wind
    const sdt = dt * pace;
    e.t += sdt;
    e.cd -= sdt;
    const def = ENEMIES[e.type];
    const h = nearestHero(g, e.x, e.y);
    const dx = h.x - e.x;
    const dy = h.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const [ux, uy] = chaseDir(g, e, h, fieldFor(h), dx / d, dy / d);
    e.facing = dx < 0 ? -1 : 1;
    const hw = radiusOf(e) - 1;
    const aim = Math.atan2(dy, dx);
    const ai = e.ai;
    ai.t -= sdt;

    switch (e.type) {
      case 'duwende': {
        const hop = Math.max(0, Math.sin(e.t * 5));
        moveBody(g, e, ux * def.speed * 1.8 * hop * sdt, uy * def.speed * 1.8 * hop * sdt, hw);
        break;
      }
      case 'manananggal': {
        const wob = Math.sin(e.t * 6) * 0.9;
        moveBody(g, e, (ux - uy * wob) * def.speed * sdt, (uy + ux * wob) * def.speed * sdt, hw);
        break;
      }
      // the archers keep their distance only while they can see the crew: behind a rock they
      // come on round it, so none is left standing out of reach with the island unfinished
      case 'tikbalang': {
        const seen = lineOfSight(g, e.x, e.y, h.x, h.y);
        const want = !seen || d > 80 ? 1 : d < 55 ? -1 : 0;
        const side = Math.sin(e.t * 1.3);
        moveBody(g, e, (ux * want - uy * side * 0.6) * def.speed * sdt, (uy * want + ux * side * 0.6) * def.speed * sdt, hw);
        if (e.cd <= 0 && d < 200 && seen) {
          shoot(g, e.x, e.y + 2, aim + rand(-0.1, 0.1), 85, 1, false, 'shot_enemy');
          e.cd = rand(1.4, 2.0);
        }
        break;
      }
      case 'kapre': {
        const seen = lineOfSight(g, e.x, e.y, h.x, h.y);
        const want = !seen || d > 100 ? 1 : d < 60 ? -1 : 0;
        moveBody(g, e, ux * want * def.speed * sdt, uy * want * def.speed * sdt, hw);
        if (e.cd <= 0 && d < 220 && seen) {
          for (const off of [-0.25, 0, 0.25]) shoot(g, e.x, e.y + 2, aim + off, 75, 1, false, 'shot_enemy');
          e.cd = rand(2, 2.6);
        }
        break;
      }
      case 'sigbin': {
        // stalks, gathers itself (shaking), then charges in a straight line
        if (ai.mode === 'walk') {
          moveBody(g, e, ux * def.speed * sdt, uy * def.speed * sdt, hw);
          if (ai.t <= 0 && d < 140) {
            ai.mode = 'aim';
            ai.t = 0.5;
            ai.dx = dx / d;
            ai.dy = dy / d;
            addMark(g, 'line', e.x, e.y, e.x + ai.dx * 90, e.y + ai.dy * 90, 10, 0.5);
          }
        } else if (ai.mode === 'aim') {
          if (ai.t <= 0) {
            ai.mode = 'charge';
            ai.t = 0.45;
          }
        } else {
          const bx = e.x;
          const by = e.y;
          moveBody(g, e, ai.dx * 200 * sdt, ai.dy * 200 * sdt, hw);
          if (ai.t <= 0 || (e.x === bx && e.y === by)) {
            ai.mode = 'walk';
            ai.t = rand(1.5, 2.5);
          }
        }
        break;
      }
      case 'santelmo': {
        // drifts over land and water alike, then bursts into a ring of fire
        // it never settles over rocks or trees, where shots could not reach it
        // it backs off only over land: out over the water it comes in to the shore instead, or a
        // crew with only blades could never reach it to end the island
        const over = isWater(g, e.x, e.y);
        const want = d > 70 || over ? 1 : -0.4;
        const nx = Math.max(TILE, Math.min(ROOM_W - TILE, e.x + (ux * want - uy * Math.sin(e.t)) * def.speed * sdt));
        const ny = Math.max(TILE, Math.min(ROOM_H - TILE, e.y + (uy * want + ux * Math.sin(e.t)) * def.speed * sdt));
        const ok = (x: number, y: number) => !shotBlocked(g, x, y) && (want > 0 || over || !isWater(g, x, y));
        if (ok(nx, e.y)) e.x = nx;
        if (ok(e.x, ny)) e.y = ny;
        if (e.cd <= 0 && d < 200) {
          for (let i = 0; i < 6; i++) shoot(g, e.x, e.y, (i / 6) * Math.PI * 2 + e.t, 65, 1, false, 'shot_fire', 3);
          e.cd = rand(2.2, 3);
        }
        break;
      }
      case 'wakwak': {
        // circles the crew out of reach, then swoops along a line it marks first. Its cry is the
        // old warning: loud while it is far off, softer and softer as it closes in
        // it flies: water is nothing to it, only rock and trees turn it (and it keeps to the island)
        const fly = (vx: number, vy: number) => {
          const x0 = e.x;
          const y0 = e.y;
          const nx = Math.max(TILE / 2, Math.min(ROOM_W - TILE / 2, e.x + vx * sdt));
          const ny = Math.max(TILE / 2, Math.min(ROOM_H - TILE / 2, e.y + vy * sdt));
          if (!shotBlocked(g, nx, e.y)) e.x = nx;
          if (!shotBlocked(g, e.x, ny)) e.y = ny;
          return e.x !== x0 || e.y !== y0;
        };
        if (ai.mode === 'walk') {
          // with the crew out of sight (round a rock, deep in a cave) it follows the paths in,
          // like everything else; only in the open does it circle and dive
          const seen = lineOfSight(g, e.x, e.y, h.x, h.y);
          const orbit = d < 60 ? -0.6 : 0;
          const closing = !seen || d > 90;
          const moved = closing
            ? fly(ux * def.speed, uy * def.speed)
            : fly((ux * orbit - uy) * def.speed, (uy * orbit + ux) * def.speed);
          // wedged against rock: straight at the crew, then along whichever wall is in the way
          if (!moved && !fly((dx / d) * def.speed, (dy / d) * def.speed)) fly(-(dy / d) * def.speed, (dx / d) * def.speed);
          // closing in but getting no nearer (caught in a corner of rock and water): it flutters
          // off somewhere at random for a moment and tries again. ai.dx is its best distance so far,
          // ai.dy how long since it last improved
          if (closing) {
            ai.dy += sdt;
            if (d < ai.dx - 4) {
              ai.dx = d;
              ai.dy = 0;
            } else if (ai.dy > 1.2) {
              const a = rand(0, Math.PI * 2);
              ai.mode = 'flutter';
              ai.t = 0.5;
              ai.dx = Math.cos(a);
              ai.dy = Math.sin(a);
            }
          }
          if (e.cd <= 0) {
            const loud = Math.min(1, d / 160);
            addText(g, e.x, e.y - 12, 'wak wak', `rgba(255,120,130,${(0.25 + 0.75 * loud).toFixed(2)})`);
            if (loud > 0.5) sfx(g, 'cry'); // and like the old warning, you hear it only from afar
            e.cd = rand(1.6, 2.4);
          }
          if (ai.mode === 'walk' && ai.t <= 0 && d < 150 && seen) {
            ai.mode = 'aim';
            ai.t = 0.45;
            ai.dx = dx / d;
            ai.dy = dy / d;
            addMark(g, 'line', e.x, e.y, e.x + ai.dx * (d + 30), e.y + ai.dy * (d + 30), 8, 0.45);
          }
        } else if (ai.mode === 'aim') {
          if (ai.t <= 0) {
            ai.mode = 'swoop';
            ai.t = (d + 30) / 230;
          }
        } else if (ai.mode === 'flutter') {
          fly(ai.dx * def.speed * 1.5, ai.dy * def.speed * 1.5);
          if (ai.t <= 0) {
            ai.mode = 'walk';
            ai.t = rand(0.5, 1);
            ai.dx = 1e9;
            ai.dy = 0;
          }
        } else {
          // the dive slides along anything it grazes, and ends when it runs out or hits a wall square
          if (ai.t <= 0) {
            ai.mode = 'walk';
            ai.t = rand(2, 3);
            ai.dx = 1e9;
            ai.dy = 0;
          } else if (!fly(ai.dx * 230, ai.dy * 230)) {
            // the dive struck rock: it beats away somewhere at random and comes round again
            const a = rand(0, Math.PI * 2);
            ai.mode = 'flutter';
            ai.t = 0.5;
            ai.dx = Math.cos(a);
            ai.dy = Math.sin(a);
          }
        }
        break;
      }
      case 'amomongo': {
        // the white ape of Kanlaon lumbers in, crouches, and leaps onto the spot it marked
        if (ai.mode === 'leap') {
          moveBody(g, e, ai.dx * sdt, ai.dy * sdt, hw);
          if (ai.t <= 0) {
            ai.mode = 'walk';
            ai.t = rand(2.2, 3.2);
            addFx(g, 'dust', e.x - 6, e.y + 6, 0.3);
            addFx(g, 'dust', e.x + 6, e.y + 6, 0.3);
            g.shake = Math.max(g.shake, 0.12);
            sfx(g, 'slam');
            for (const o of g.heroes) if (dist(o.x, o.y, e.x, e.y) < 24) hurtHero(g, o, def.contact * (e.elite ? 2 : 1));
          }
        } else if (ai.mode === 'crouch') {
          if (ai.t <= 0) {
            ai.mode = 'leap';
            ai.t = 0.45;
          }
        } else {
          moveBody(g, e, ux * def.speed * sdt, uy * def.speed * sdt, hw);
          if (ai.t <= 0 && d < 110 && d > 30) {
            ai.mode = 'crouch';
            ai.t = 0.55;
            // where it will land, and the speed to get there in the leap's 0.45 s
            ai.dx = dx / 0.45;
            ai.dy = dy / 0.45;
            addMark(g, 'ring', h.x, h.y, h.x, h.y, 24, 1.0);
          }
        }
        break;
      }
      case 'nuno': {
        // the old one of the mound barely moves. It lays curses that drift after you, and calls
        // the small folk up out of the earth to defend its punso
        if (d > 60) moveBody(g, e, ux * def.speed * sdt, uy * def.speed * sdt, hw);
        if (e.cd <= 0 && d < 220) {
          for (const off of [-0.5, 0, 0.5]) {
            const b = shoot(g, e.x, e.y, aim + off, 45, 1, false, 'shot_curse', 3);
            b.homing = 1.2;
            b.life = 4;
          }
          e.cd = rand(2.4, 3.2);
        }
        if (ai.t <= 0) {
          ai.t = rand(6, 8);
          const kin = g.enemies.filter((o) => o.type === 'duwende' && o.hp > 0).length;
          if (kin < 3) {
            const p = floorNear(g, e.x + rand(-20, 20), e.y + rand(-20, 20), []);
            spawnEnemy(g, 'duwende', p.x, p.y);
            addFx(g, 'dust', p.x, p.y + 4, 0.3);
            addText(g, e.x, e.y - 14, 'TABI!', '#9be36d');
          }
        }
        break;
      }
      case 'siyokoy': {
        // the merman of the rivers keeps its distance and spits water, three jets at a time
        const seen = lineOfSight(g, e.x, e.y, h.x, h.y);
        const want = !seen || d > 110 ? 1 : d < 70 ? -1 : 0;
        const side = Math.sin(e.t * 1.7);
        moveBody(g, e, (ux * want - uy * side * 0.5) * def.speed * sdt, (uy * want + ux * side * 0.5) * def.speed * sdt, hw);
        if (e.cd <= 0 && d < 210 && seen) {
          for (const off of [-0.18, 0, 0.18]) shoot(g, e.x, e.y + 2, aim + off, 110, 1, false, 'shot_water', 3);
          e.cd = rand(1.8, 2.4);
        }
        break;
      }
      case 'tiyanak': {
        // scurries close, then leaps
        if (ai.mode === 'leap') {
          moveBody(g, e, ai.dx * 170 * sdt, ai.dy * 170 * sdt, hw);
          if (ai.t <= 0) {
            ai.mode = 'walk';
            ai.t = rand(1, 1.8);
          }
        } else {
          moveBody(g, e, ux * def.speed * sdt, uy * def.speed * sdt, hw);
          if (ai.t <= 0 && d < 60) {
            ai.mode = 'leap';
            ai.t = 0.3;
            ai.dx = dx / d;
            ai.dy = dy / d;
          }
        }
        break;
      }
    }
    for (const o of g.heroes) if (dist(o.x, o.y, e.x, e.y) < radiusOf(e) + 5) hurtHero(g, o, def.contact * (e.elite ? 2 : 1));
  }
  g.enemies = g.enemies.filter(present);
}

/** Still on the field: alive, or the Bakunawa sinking after its defeat. */
export function present(e: Enemy) {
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

export function addMark(g: Game, kind: Mark['kind'], x: number, y: number, x2: number, y2: number, w: number, t: number) {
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
  g.eclipse = 0;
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

/** A shell bursts: everything within its radius is struck. */
function burst(g: Game, b: Bullet) {
  if (!b.splash) return;
  const by = b.owner === undefined ? undefined : g.heroes[b.owner];
  for (const e of g.enemies) if (e.hp > 0 && dist(b.x, b.y, e.x, e.y) < b.splash + radiusOf(e)) damageEnemy(g, e, b.dmg * 0.6, by);
  addFx(g, 'boom', b.x, b.y, 0.3);
  b.splash = 0;
}

function nearestCreature(g: Game, x: number, y: number, range: number) {
  let best: Enemy | null = null;
  let bd = range;
  for (const e of g.enemies) {
    if (e.spawn > 0 || e.hp <= 0 || (e.boss && bossHidden(e.boss)) || e.lb?.mode === 'gone') continue;
    const d = dist(x, y, e.x, e.y);
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  return best;
}

/** Distance from (x, y) to the segment from (ax, ay) to (bx, by). */
function segDist(ax: number, ay: number, bx: number, by: number, x: number, y: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy;
  const t = len > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len)) : 0;
  return dist(ax + dx * t, ay + dy * t, x, y);
}

function updateBullets(g: Game, dt: number) {
  for (const b of g.bullets) {
    const prey = b.homing && b.fromHero ? nearestCreature(g, b.x, b.y, 120) : null;
    if (b.homing && (!b.fromHero || prey)) {
      const h = prey ?? nearestHero(g, b.x, b.y);
      const want = Math.atan2(h.y - b.y, h.x - b.x);
      const cur = Math.atan2(b.vy, b.vx);
      let turn = want - cur;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      const a = cur + Math.max(-b.homing * dt, Math.min(b.homing * dt, turn));
      const sp = Math.hypot(b.vx, b.vy);
      b.vx = Math.cos(a) * sp;
      b.vy = Math.sin(a) * sp;
    }
    // hits are tested along the whole step, not just where the shot lands: a fast dart covers
    // more than a creature's width in one slow frame, and would pass through one at point-blank
    const px = b.x;
    const py = b.y;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    const near = (x: number, y: number) => segDist(px, py, b.x, b.y, x, y);
    const blocked = shotBlocked(g, b.x, b.y);
    if (b.fromHero) {
      const h = b.owner === undefined ? undefined : g.heroes[b.owner];
      for (const e of g.enemies) {
        if (e.spawn > 0 || e.hp <= 0 || b.hit?.has(e.id) || (e.boss && bossHidden(e.boss)) || e.lb?.mode === 'gone') continue;
        if (near(e.x, e.y) < radiusOf(e) + b.r) {
          // a point-blank skill burst would land every shot on the serpent's head at once
          if (e.boss && b.skill && h) {
            if (h.skillHits <= 0) continue;
            h.skillHits--;
          }
          damageEnemy(g, e, b.dmg, h);
          if (b.splash) burst(g, b);
          if (b.hold) e.stun = Math.max(e.stun, ENEMIES[e.type].boss ? b.hold / 3 : b.hold);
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
      for (const gong of g.gongs) if (b.life > 0 && near(gong.x, gong.y) < 8 + b.r) ringGong(g, gong);
      for (const j of g.jars) {
        if (b.life <= 0 || j.hp <= 0 || b.hit?.has(j.id) || near(j.x, j.y - 3) >= 6 + b.r) continue;
        strikeJar(g, j);
        if (b.pierce) b.hit?.add(j.id);
        else b.life = 0;
      }
      for (const p of bossProps(g)) {
        if (b.life <= 0 || b.hit?.has(p.id) || near(p.x, p.y - 4) >= 7 + b.r) continue;
        strikeProp(g, p);
        if (b.pierce) b.hit?.add(p.id);
        else b.life = 0;
      }
      if (!blocked && b.life - dt <= 0 && b.life > 0) burst(g, b);
    } else {
      for (const h of g.heroes) {
        if (h.down || near(h.x, h.y + 2) >= b.r + 4) continue;
        b.life = 0;
        hurtHero(g, h, b.dmg);
        break;
      }
    }
    if (blocked && b.life > 0) {
      burst(g, b);
      b.life = 0;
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
    // between waves every coin and light flies home
    const pull = g.breather > 0 ? 260 : d < 44 ? 120 : 0;
    if ((p.kind === 'coin' || p.kind === 'energy_orb') && pull && d > 1) {
      p.x += ((h.x - p.x) / d) * pull * dt;
      p.y += ((h.y - p.y) / d) * pull * dt;
    }
    if (p.kind === 'weapon') {
      if (!p.armed && standing(g).every((o) => dist(o.x, o.y, p.x, p.y) > 14)) p.armed = true;
      if (d < 8 && p.armed && !h.down) {
        // swap: the old weapon stays on the ground, in case they change their mind
        const [old, oldForge, oldBisa] = [h.weapon, h.forge, h.bisa];
        h.weapon = p.weapon!;
        h.forge = p.forge;
        h.bisa = p.bisa;
        keep.push({ id: g.nextId++, kind: 'weapon', x: p.x, y: p.y, t: 0, weapon: old, forge: oldForge, bisa: oldBisa, armed: false });
        addText(g, h.x, h.y - 14, weaponName(h.weapon, h.forge, h.bisa).toUpperCase(), h.bisa ? BISA[h.bisa].color : h.forge ? FORGES[h.forge].color : '#ffba48');
        addFx(g, 'sparkle', h.x, h.y - 6, 0.5);
        sfx(g, 'boon');
        continue;
      }
      keep.push(p);
      continue;
    }
    if (d < 8 && !h.down) {
      if (p.kind === 'whetstone') {
        if (h.weaponLv < WEAPON_LV_MAX) {
          h.weaponLv++;
          addText(g, h.x, h.y - 14, `HASA +${h.weaponLv}`, '#ffe882');
        } else {
          g.coins += 10;
          addText(g, h.x, h.y - 14, '+10 BARYA', '#ffe882');
        }
        addFx(g, 'sparkle', h.x, h.y - 6, 0.5);
        sfx(g, 'coin');
      } else if (p.kind === 'coin') {
        g.coins++;
        sfx(g, 'coin');
      } else if (p.kind === 'energy_orb') {
        h.light = Math.min(LIGHT_MAX, h.light + 6);
        sfx(g, 'light');
      } else {
        sfx(g, 'heal');
        h.hp = Math.min(h.maxHp, h.hp + 2);
        addText(g, h.x, h.y - 12, '+2', '#62b24a');
        addFx(g, 'heal', h.x, h.y - 4, 0.6);
      }
      continue;
    }
    keep.push(p);
  }
  g.pickups = keep;
}

// the great spirits act through these; handed over here rather than imported by bosses.ts, so the two
// modules do not require each other in a cycle
bindWorld({ addFx, addHazard, addMark, addText, boxFree, hurtHero, moveBody, nearestHero, randomFloor, sfx, shoot, spawnEnemy });
