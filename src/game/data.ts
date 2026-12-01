export type HeroId =
  | 'kidlat' | 'liksi' | 'mayumi' | 'amihan' | 'banog' | 'alon' | 'dalisay' | 'hiraya' | 'lamang' | 'urduja'
  | 'aliguyon' | 'sulayman' | 'tuwaang' | 'pira';
export type WeaponId =
  | 'kampilan' | 'pana' | 'agimat' | 'sumpit' | 'sibat' | 'lantaka' | 'kris' | 'itak' | 'tirador' | 'agung' | 'bagakay' | 'panabas' | 'balaraw'
  | 'bangkaw' | 'lingganay' | 'baston' | 'buntot_pagi' | 'barang' | 'barong' | 'talibong' | 'lambat'
  | 'sundang' | 'gunong' | 'tungkod' | 'pana_apoy'
  | 'pistola' | 'luthang' | 'escopeta' | 'sumpak' | 'kulebrina';
export type BossType = 'aswang' | 'mambabarang' | 'bungisngis' | 'oryol' | 'berberoka' | 'hukluban' | 'bakunawa';
export type EnemyType =
  | 'duwende' | 'manananggal' | 'tikbalang' | 'kapre' | 'sigbin' | 'santelmo' | 'tiyanak'
  | 'wakwak' | 'amomongo' | 'nuno' | 'siyokoy'
  | BossType;
export type BulletSprite =
  | 'shot_arrow'
  | 'shot_spirit'
  | 'shot_dart'
  | 'shot_enemy'
  | 'shot_ball'
  | 'shot_pebble'
  | 'shot_fire'
  | 'shot_bug'
  | 'shot_star'
  | 'shot_bagakay'
  | 'shot_knife'
  | 'shot_spear'
  | 'shot_chime'
  | 'shot_beetle'
  | 'shot_net'
  | 'shot_bullet'
  | 'shot_pellet'
  | 'shot_cannon'
  | 'shot_water'
  | 'shot_curse';
export type BoonId =
  | 'apolaki'
  | 'mayari'
  | 'tala'
  | 'anitun_tabu'
  | 'dumakulem'
  | 'lakapati'
  | 'aman_sinaya'
  | 'lakan_bakod';

export interface HeroDef {
  id: HeroId;
  name: string;
  title: string;
  home: string;
  lore: string;
  hp: number;
  armor: number;
  speed: number;
  weapon: WeaponId;
  skill: { name: string; desc: string };
  /** The ultimate: a second power that charges slowly, from kills and damage. */
  ult: { name: string; desc: string };
  color: string;
  /**
   * Heroes beyond the first four are earned in the campaign (a chapter's reward) or bought at the tindahan:
   * `price` in barya, or `ginto` (the premium coin) for the legends.
   */
  unlock?: { chapter?: number; price?: number; ginto?: number };
}

/** The ultimate meter fills from kills (+8) and damage dealt; full at 100. */
export const ULT_MAX = 100;

/** Light (liwanag) fills as you deal damage and catch fireflies; a full lamp powers the skill. */
export const LIGHT_MAX = 100;

export const HEROES: HeroDef[] = [
  {
    id: 'kidlat',
    name: 'Kidlat',
    title: 'Maharlika of Mactan',
    home: 'Mactan, Sugbu',
    lore: 'Sworn to the warrior line that held the shallows in 1521.',
    hp: 8,
    armor: 5,
    speed: 76,
    weapon: 'kampilan',
    skill: { name: 'Bagyo', desc: 'Whirl the kampilan: strike all around and cut down shots' },
    ult: { name: 'Kulog ng Mactan', desc: 'Lightning strikes every creature on the island and stuns it' },
    color: '#d63a30',
  },
  {
    id: 'liksi',
    name: 'Liksi',
    title: 'Navigator of Butuan',
    home: 'Butuan, Agusan',
    lore: 'Reads the stars like her ancestors who sailed the first balangay.',
    hp: 5,
    armor: 3,
    speed: 82,
    weapon: 'pana',
    skill: { name: 'Ulan ng Pana', desc: 'A storm of arrows in every direction' },
    ult: { name: 'Ulan ng Bituin', desc: 'Star arrows rain on the nearest creatures for 3 seconds' },
    color: '#62b24a',
  },
  {
    id: 'mayumi',
    name: 'Mayumi',
    title: 'Babaylan of Panay',
    home: 'Panay',
    lore: 'Speaks with the anito and carries their light.',
    hp: 5,
    armor: 4,
    speed: 70,
    weapon: 'agimat',
    skill: { name: 'Anito Ring', desc: 'Release a ring of piercing spirit orbs' },
    ult: { name: 'Anito', desc: 'A guardian spirit circles her for 8 seconds, firing at foes' },
    color: '#36a4a0',
  },
  {
    id: 'amihan',
    name: 'Amihan',
    title: 'Mananambal of Siquijor',
    home: 'Siquijor',
    lore: 'A healer of the island the whole archipelago whispers about.',
    hp: 6,
    armor: 4,
    speed: 74,
    weapon: 'sumpit',
    skill: { name: 'Tambal', desc: 'Heal 2 and restore every amulet' },
    ult: { name: 'Hilom', desc: 'Heal the whole crew, lift the fallen and shield everyone briefly' },
    color: '#f08428',
  },
  {
    id: 'banog',
    name: 'Banog',
    title: 'Bagani of Mindanao',
    home: 'Lanao, Mindanao',
    lore: 'Named for the great hawk. A bagani earns the red headcloth in battle.',
    hp: 7,
    armor: 6,
    speed: 72,
    weapon: 'sibat',
    skill: { name: 'Kalasag', desc: 'Raise the shield: block every shot for 3 seconds' },
    ult: { name: 'Dagit', desc: 'Dive like the hawk across the island, striking all in the path' },
    color: '#b8323c',
    unlock: { chapter: 2, price: 900 },
  },
  {
    id: 'alon',
    name: 'Alon',
    title: 'Lantakero of Sulu',
    home: 'Jolo, Sulu',
    lore: 'Served the guns of a trading prau; reads the sea by its color.',
    hp: 6,
    armor: 4,
    speed: 70,
    weapon: 'lantaka',
    skill: { name: 'Kanyon', desc: 'Fire a three-shot volley that bursts on impact' },
    ult: { name: 'Bagyong Bakal', desc: 'Iron storm: shells burst on every creature in sight' },
    color: '#e0a030',
    unlock: { chapter: 4, price: 1400 },
  },
  {
    id: 'dalisay',
    name: 'Dalisay',
    title: 'Kulintangan of Maguindanao',
    home: 'Cotabato, Maguindanao',
    lore: 'Plays the kulintang and the agung. The Bakunawa fears nothing so much as noise.',
    hp: 6,
    armor: 5,
    speed: 72,
    weapon: 'agung',
    skill: { name: 'Tagunggo', desc: 'A gong blast that stuns everything close for 2 seconds' },
    ult: { name: 'Ang Ingay', desc: 'The great noise: every creature is struck and stunned, and every agung rings' },
    color: '#c04aa0',
    unlock: { chapter: 5, price: 1800 },
  },
  {
    id: 'hiraya',
    name: 'Hiraya',
    title: 'Trader of Ma-i',
    home: 'Ma-i (old Mindoro)',
    lore: 'Sails the trade routes to Tondo and beyond; throws bagakay faster than the eye follows.',
    hp: 5,
    armor: 4,
    speed: 84,
    weapon: 'bagakay',
    skill: { name: 'Lambat', desc: 'Throw a fishing net that holds every creature it lands on' },
    ult: { name: 'Habagat', desc: 'The monsoon wind: throws every creature back and sweeps away their shots' },
    color: '#4aa06a',
    unlock: { price: 1100 },
  },
  {
    id: 'lamang',
    name: 'Lam-ang',
    title: 'Hero of the Ilocano Epic',
    home: 'Nalbuan, La Union',
    lore: 'Spoke on the day he was born and went alone to avenge his father. His white dog and his rooster never leave his side.',
    hp: 8,
    armor: 5,
    speed: 76,
    weapon: 'talibong',
    skill: { name: 'Asong Puti', desc: 'His white dog bounds out and savages the nearest creatures for 6 seconds' },
    ult: { name: 'Muling Buhay', desc: 'His rooster crows: heal 4, and for 10 seconds a killing blow raises him at full health' },
    color: '#4268c4',
    unlock: { ginto: 400 },
  },
  {
    id: 'urduja',
    name: 'Urduja',
    title: 'Warrior Princess of Tawalisi',
    home: 'Tawalisi (Pangasinan, by tradition)',
    lore: 'Led an army of women warriors and would marry only a man who could beat her in single combat. None did.',
    hp: 7,
    armor: 5,
    speed: 80,
    weapon: 'barong',
    skill: { name: 'Sigaw ng Hukbo', desc: 'A war cry: the crew nearby strikes 40% harder and 30% faster for 5 seconds' },
    ult: { name: 'Unos ng Talim', desc: 'A storm of blades around her for 3 seconds, cutting down shots and foes' },
    color: '#d6463a',
    unlock: { ginto: 400 },
  },
  {
    id: 'aliguyon',
    name: 'Aliguyon',
    title: 'Hero of the Hudhud',
    home: 'Hannanga, Ifugao',
    lore: 'Son of Amtalao. He fought Pumbakhayon for three years and neither could win; the war ended in friendship, and each married the other\'s sister.',
    hp: 7,
    armor: 5,
    speed: 76,
    weapon: 'bangkaw',
    skill: { name: 'Paikot', desc: 'Spin like a top, spear out: cut all around and turn shots aside' },
    ult: { name: 'Pumbakhayon', desc: 'His old rival comes to fight at his side, hurling spears for 8 seconds' },
    color: '#5a9a3a',
    unlock: { chapter: 6, price: 1600 },
  },
  {
    id: 'sulayman',
    name: 'Sulayman',
    title: 'Brother of Indarapatra',
    home: 'Mantapuli',
    lore: 'Sent by his brother the king to free Mindanao of Kurita, Tarabusaw and Pah. He fell beneath the great bird\'s wing, and was raised again by his brother\'s hand.',
    hp: 7,
    armor: 5,
    speed: 78,
    weapon: 'panabas',
    skill: { name: 'Lipad', desc: 'Fly through the air and land where you aim, striking and staggering all around' },
    ult: { name: 'Apat na Halimaw', desc: 'Cut down the four strongest creatures, one after another, like the monsters of Mindanao' },
    color: '#d0a040',
    unlock: { price: 1500 },
  },
  {
    id: 'tuwaang',
    name: 'Tuwaang',
    title: 'Hero of the Manobo Epic',
    home: 'Kuaman, Mindanao',
    lore: 'Rides the lightning wherever he is needed. He has been down to the underworld and come back, which is more than Sitan would like.',
    hp: 6,
    armor: 4,
    speed: 80,
    weapon: 'gunong',
    skill: { name: 'Sakay sa Kidlat', desc: 'Ride the lightning a short way along your aim; it strikes where you leave and where you land' },
    ult: { name: 'Pagbaba', desc: 'Go down among the dead for 5 seconds: untouchable and swift, and your passing strikes' },
    color: '#6a7ad8',
    unlock: { price: 1700 },
  },
  {
    id: 'pira',
    name: 'Pira',
    title: 'Heir of Panday Pira',
    home: 'Tondo',
    lore: 'Descended from Panday Pira, who cast cannon for the rajahs of Manila bay. Five hundred years on, her family forge has never once gone cold.',
    hp: 6,
    armor: 5,
    speed: 72,
    weapon: 'luthang',
    skill: { name: 'Lantakang Bantay', desc: 'Set down a swivel gun that fires at the nearest creature for 7 seconds' },
    ult: { name: 'Paputok', desc: 'Every gun in the forge at once: a great fan of shot, and shells on the creatures in sight' },
    color: '#e06a3a',
    unlock: { price: 2000 },
  },
];

export interface WeaponDef {
  id: WeaponId;
  name: string;
  desc: string;
  melee: boolean;
  damage: number;
  rate: number; // seconds between attacks
  speed: number;
  spread: number;
  sprite?: BulletSprite;
  radius: number; // shot radius, or reach for melee
  pierce: boolean;
  poison?: number; // seconds of poison per hit
  arc?: number; // melee: half-width of the swing in degrees (default 75)
  count?: number; // ranged: shots per attack, fanned by `spread`
  splash?: number; // ranged: bursts on impact, hitting everything within this radius
  knock?: number; // melee: pixels a struck creature is thrown back
  seek?: boolean; // ranged: shots turn toward the nearest creature
  crit?: number; // chance a blow lands for double
  hold?: number; // seconds a struck creature is held fast
  /** Firearms: how hard the shot lands on the senses (flash, smoke, recoil, shake). */
  gun?: 'light' | 'heavy' | 'cannon';
  /** Coins at the tindahan; 0 = every hero starts with it. */
  price: number;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  kampilan: { id: 'kampilan', name: 'Kampilan', desc: 'Long blade. Cuts through enemy shots.', melee: true, damage: 7, rate: 0.38, speed: 0, spread: 0, radius: 26, pierce: true, price: 0 },
  pana: { id: 'pana', name: 'Pana', desc: 'Bow. Fast, accurate arrows.', melee: false, damage: 3, rate: 0.24, speed: 300, spread: 0.04, sprite: 'shot_arrow', radius: 2.5, pierce: false, price: 0 },
  agimat: { id: 'agimat', name: 'Agimat Rod', desc: 'Spirit orbs that pass through foes.', melee: false, damage: 5, rate: 0.46, speed: 160, spread: 0.02, sprite: 'shot_spirit', radius: 4, pierce: true, price: 0 },
  sumpit: { id: 'sumpit', name: 'Sumpit', desc: 'Blowgun. Darts poison what they hit.', melee: false, damage: 2, rate: 0.2, speed: 280, spread: 0.06, sprite: 'shot_dart', radius: 2.5, pierce: false, poison: 2.4, price: 0 },
  sibat: { id: 'sibat', name: 'Sibat', desc: 'Spear. A long, narrow thrust that pierces a line of foes.', melee: true, damage: 6, rate: 0.42, speed: 0, spread: 0, radius: 40, pierce: true, arc: 22, price: 600 },
  lantaka: { id: 'lantaka', name: 'Lantaka', desc: 'Bronze swivel cannon. Slow shells that burst.', melee: false, damage: 8, rate: 0.85, speed: 140, spread: 0.02, sprite: 'shot_ball', radius: 3.5, pierce: false, splash: 22, price: 800 },
  kris: { id: 'kris', name: 'Kris', desc: 'Wavy blade. Very fast, short cuts that make foes bleed.', melee: true, damage: 3, rate: 0.2, speed: 0, spread: 0, radius: 19, pierce: true, poison: 1.5, arc: 60, price: 700 },
  itak: { id: 'itak', name: 'Itak', desc: 'Farm bolo. Wide, quick sweeps.', melee: true, damage: 5, rate: 0.3, speed: 0, spread: 0, radius: 22, pierce: true, arc: 105, price: 300 },
  agung: { id: 'agung', name: 'Agung', desc: 'Bossed gong. Each strike rings out all around, and turns shots aside.', melee: true, damage: 4, rate: 0.45, speed: 0, spread: 0, radius: 30, pierce: true, arc: 180, price: 1000 },
  bagakay: { id: 'bagakay', name: 'Bagakay', desc: 'Bamboo throwing darts, two at a time, that pass through foes.', melee: false, damage: 3, rate: 0.32, speed: 260, spread: 0.1, sprite: 'shot_bagakay', radius: 2.5, pierce: true, count: 2, price: 650 },
  panabas: { id: 'panabas', name: 'Panabas', desc: 'The great chopping blade. Slow, heavy, wide.', melee: true, damage: 12, rate: 0.7, speed: 0, spread: 0, radius: 30, pierce: true, arc: 85, price: 900 },
  balaraw: { id: 'balaraw', name: 'Balaraw', desc: 'Double-edged daggers, thrown in quick pairs.', melee: false, damage: 2, rate: 0.16, speed: 340, spread: 0.08, sprite: 'shot_knife', radius: 2.5, pierce: false, count: 2, price: 500 },
  tirador: { id: 'tirador', name: 'Tirador', desc: 'Slingshot. Three pebbles at once.', melee: false, damage: 2, rate: 0.36, speed: 230, spread: 0.18, sprite: 'shot_pebble', radius: 2.5, pierce: false, count: 3, price: 400 },
  bangkaw: { id: 'bangkaw', name: 'Bangkaw', desc: 'Throwing spear. Slow, heavy, runs through foes.', melee: false, damage: 7, rate: 0.55, speed: 230, spread: 0.02, sprite: 'shot_spear', radius: 3, pierce: true, price: 750 },
  lingganay: { id: 'lingganay', name: 'Lingganay', desc: 'Bronze bell. Rings out three chimes in a fan.', melee: false, damage: 3, rate: 0.5, speed: 170, spread: 0.32, sprite: 'shot_chime', radius: 3.5, pierce: true, count: 3, price: 850 },
  baston: { id: 'baston', name: 'Baston', desc: 'Arnis sticks. Quick strikes that knock foes back.', melee: true, damage: 4, rate: 0.2, speed: 0, spread: 0, radius: 22, pierce: true, arc: 80, knock: 18, price: 550 },
  buntot_pagi: { id: 'buntot_pagi', name: 'Buntot Pagi', desc: 'Stingray-tail whip. A long, narrow lash; the barbs poison.', melee: true, damage: 3, rate: 0.32, speed: 0, spread: 0, radius: 40, pierce: true, arc: 30, poison: 2.4, price: 700 },
  barang: { id: 'barang', name: 'Barang', desc: 'Spirit beetles that seek out foes and poison them.', melee: false, damage: 3, rate: 0.36, speed: 150, spread: 0.3, sprite: 'shot_beetle', radius: 3, pierce: false, poison: 2, seek: true, price: 950 },
  barong: { id: 'barong', name: 'Barong', desc: 'Leaf-shaped Tausug blade. One cut in four lands twice as hard.', melee: true, damage: 6, rate: 0.34, speed: 0, spread: 0, radius: 24, pierce: true, arc: 70, crit: 0.25, price: 1100 },
  talibong: { id: 'talibong', name: 'Talibong', desc: 'Long Visayan blade. Wide reach, and its cuts bleed.', melee: true, damage: 5, rate: 0.36, speed: 0, spread: 0, radius: 32, pierce: true, arc: 70, poison: 1.8, price: 1200 },
  sundang: { id: 'sundang', name: 'Sundang', desc: 'The Visayan work bolo, broad and heavy at the tip. Wide, quick chops.', melee: true, damage: 5, rate: 0.28, speed: 0, spread: 0, radius: 24, pierce: true, arc: 95, price: 450 },
  gunong: { id: 'gunong', name: 'Gunong', desc: 'A Moro thrusting dagger. Short and very fast; one stab in three finds the gap.', melee: true, damage: 3, rate: 0.16, speed: 0, spread: 0, radius: 17, pierce: true, arc: 40, crit: 0.35, price: 800 },
  tungkod: { id: 'tungkod', name: 'Tungkod', desc: 'A long staff of hard kamagong wood. Wide sweeps that throw foes back.', melee: true, damage: 4, rate: 0.34, speed: 0, spread: 0, radius: 34, pierce: true, arc: 120, knock: 26, price: 650 },
  pana_apoy: { id: 'pana_apoy', name: 'Pana ng Apoy', desc: 'Arrows wrapped in burning abaka. They burst into flame and the burn lingers.', melee: false, damage: 3, rate: 0.4, speed: 240, spread: 0.04, sprite: 'shot_fire', radius: 3, pierce: false, splash: 16, poison: 1.2, price: 1050 },
  pistola: { id: 'pistola', name: 'Pistola', desc: 'A flintlock pistol from the Tondo gunsmiths. Quick, straight shots.', melee: false, damage: 4, rate: 0.26, speed: 380, spread: 0.05, sprite: 'shot_bullet', radius: 2, pierce: false, gun: 'light', price: 900 },
  luthang: { id: 'luthang', name: 'Luthang', desc: 'The long matchlock musket. Slow to load; the ball goes through a line of foes.', melee: false, damage: 10, rate: 0.75, speed: 440, spread: 0.01, sprite: 'shot_bullet', radius: 2.5, pierce: true, gun: 'heavy', price: 1300 },
  escopeta: { id: 'escopeta', name: 'Escopeta', desc: 'A bell-mouthed blunderbuss. A wide blast of shot, deadly up close.', melee: false, damage: 2, rate: 0.7, speed: 270, spread: 0.36, sprite: 'shot_pellet', radius: 2, pierce: false, count: 6, gun: 'heavy', price: 1100 },
  sumpak: { id: 'sumpak', name: 'Sumpak', desc: 'A pipe gun built in a village forge. Three slugs at once, quick to reload.', melee: false, damage: 3, rate: 0.45, speed: 300, spread: 0.14, sprite: 'shot_pellet', radius: 2.5, pierce: false, count: 3, gun: 'light', price: 700 },
  kulebrina: { id: 'kulebrina', name: 'Kulebrina', desc: 'A long bronze culverin, carried by the strong. Every ball is a small earthquake.', melee: false, damage: 14, rate: 1.2, speed: 210, spread: 0.01, sprite: 'shot_cannon', radius: 4.5, pierce: false, splash: 34, gun: 'cannon', price: 1500 },
  lambat: { id: 'lambat', name: 'Lambat', desc: 'Weighted fishing net. Holds what it lands on for a moment.', melee: false, damage: 4, rate: 0.55, speed: 150, spread: 0.04, sprite: 'shot_net', radius: 5, pierce: true, hold: 0.9, price: 1000 },
};

/** Whetstones (hasaan) from chests sharpen the carried weapon: +20% damage per level, up to +5. */
export const WEAPON_LV_MAX = 5;
export const WEAPON_LV_BONUS = 0.2;

/** Voyage and endless difficulty (hirap). Mahirap opens after a voyage is won. */
export interface Difficulty {
  id: 0 | 1 | 2;
  name: string;
  en: string;
  hp: number; // creature health multiplier
  shot: number; // creature shot speed multiplier
  extra: number; // extra creatures per wave
  coins: number; // barya multiplier at the end of a run
  bite: number; // extra damage on every blow the crew takes
  regen: number; // multiplier on how fast amulets recharge
}
export const DIFFICULTIES: Difficulty[] = [
  { id: 0, name: 'Madali', en: 'Easy', hp: 0.75, shot: 0.85, extra: -1, coins: 0.75, bite: 0, regen: 1.3 },
  { id: 1, name: 'Katamtaman', en: 'Normal', hp: 1, shot: 1, extra: 0, coins: 1, bite: 0, regen: 1 },
  { id: 2, name: 'Mahirap', en: 'Hard', hp: 1.4, shot: 1.2, extra: 2, coins: 1.5, bite: 1, regen: 0.6 },
];

/**
 * Panata: vows sworn to Haliya before a voyage, the watch or the boss rush. Each one makes the
 * night harder and the reward richer (+25% barya per vow; a won voyage pays ginto per vow).
 * They open with Mahirap, once a voyage is won.
 */
export type VowId = 'dugo' | 'gutom' | 'hangin' | 'bakod' | 'kampeon' | 'lamon';
export const VOWS: Record<VowId, { name: string; en: string; desc: string }> = {
  dugo: { name: 'Panata ng Dugo', en: 'Blood', desc: 'Every blow on the crew hits 1 harder' },
  gutom: { name: 'Panata ng Gutom', en: 'Hunger', desc: 'No herbs: health never drops' },
  hangin: { name: 'Panata ng Hangin', en: 'Wind', desc: 'Creatures move and shoot 25% faster' },
  bakod: { name: 'Walang Bakod', en: 'No fence', desc: 'Amulets only recharge once an island is clear' },
  kampeon: { name: 'Panata ng Kampeon', en: 'Champions', desc: 'A champion leads every wave' },
  lamon: { name: 'Gutom ng Bakunawa', en: 'The hungry serpent', desc: 'The moon is eaten twice as fast' },
};
export const VOW_IDS = Object.keys(VOWS) as VowId[];
/** Barya bonus per vow sworn. */
export const VOW_COINS = 0.25;
/** Ginto per vow for a won voyage or boss rush. */
export const VOW_GINTO = 5;

/** Permanent upgrades bought at the tindahan, three ranks each. */
export type PerkId = 'buhay' | 'lakas' | 'liwanag';
export const PERKS: Record<PerkId, { name: string; desc: string; per: string; prices: number[] }> = {
  buhay: { name: 'Buhay', desc: 'More life', per: '+1 health per rank', prices: [300, 700, 1300] },
  lakas: { name: 'Lakas', desc: 'Strength', per: '+10% damage per rank', prices: [400, 900, 1600] },
  liwanag: { name: 'Liwanag', desc: 'Light', per: 'Skill and ultimate charge 15% faster per rank', prices: [300, 700, 1300] },
};
export type Perks = Record<PerkId, number>;
export const NO_PERKS: Perks = { buhay: 0, lakas: 0, liwanag: 0 };

/** Anting-anting: charms from the tindahan. One may be worn at a time. */
export type CharmId = 'bawang' | 'asin' | 'mutya' | 'agimat_kidlat' | 'buntot_pagi';
export const CHARMS: Record<CharmId, { name: string; desc: string; lore: string; price: number }> = {
  bawang: { name: 'Bawang', desc: '+40% damage to aswang, manananggal and tiyanak', lore: 'Garlic: the oldest protection against the aswang and their kin.', price: 450 },
  asin: { name: 'Asin', desc: 'The first blow on every island is turned away', lore: 'Salt keeps evil spirits off; it is what you throw on the half a manananggal leaves behind.', price: 600 },
  mutya: { name: 'Mutya', desc: '+30% barya from every run', lore: 'A mutya is a lucky charm, often a pearl, said to bring its keeper fortune.', price: 700 },
  agimat_kidlat: { name: 'Agimat ng Kidlat', desc: 'Start every island with your skill ready', lore: 'An amulet said to hold a piece of a lightning strike.', price: 800 },
  buntot_pagi: { name: 'Buntot Pagi', desc: 'Attack 15% faster', lore: 'Stingray tails were kept as charms and whips against spirits.', price: 550 },
};

/** What one player brings to a run: hero, weapon, tindahan upgrades and a charm. */
export interface Loadout {
  hero: HeroId;
  weapon: WeaponId;
  perks: Perks;
  charm?: CharmId;
}

// ---------------------------------------------------------------- forged weapons
/**
 * Every weapon can also be found forged in one of five metals, as loot from chests, champions and
 * great spirits: 21 weapons x 5 forges. A forge multiplies the weapon's own strengths; the rarer it
 * is, the more it does.
 */
export type ForgeId = 'tanso' | 'pilak' | 'ginto' | 'bulalakaw' | 'diwata';
export interface ForgeDef {
  id: ForgeId;
  name: string; // the metal, in Tagalog
  en: string;
  rarity: string; // how rare, in Tagalog, shown when it drops
  color: string;
  dmg: number; // damage multiplier
  rate: number; // multiplier on the time between attacks (below 1 is quicker)
  crit: number; // added chance of a true blow
  light: number; // multiplier on the light (and ultimate) a blow earns
  desc: string;
  weight: number; // how often it drops, against 42 for a plain weapon
}
export const FORGES: Record<ForgeId, ForgeDef> = {
  tanso: { id: 'tanso', name: 'Tanso', en: 'Bronze', rarity: 'KARANIWAN', color: '#e2965a', dmg: 1.15, rate: 1, crit: 0, light: 1, desc: '+15% damage.', weight: 30 },
  pilak: { id: 'pilak', name: 'Pilak', en: 'Silver', rarity: 'DI-KARANIWAN', color: '#dfe8f5', dmg: 1.2, rate: 0.9, crit: 0, light: 1, desc: '+20% damage, quicker. Half again against the aswang and her kin.', weight: 16 },
  ginto: { id: 'ginto', name: 'Ginto', en: 'Gold', rarity: 'BIHIRA', color: '#ffcf5a', dmg: 1.3, rate: 1, crit: 0, light: 1, desc: '+30% damage. Every creature it fells drops more barya.', weight: 8 },
  bulalakaw: { id: 'bulalakaw', name: 'Bulalakaw', en: 'Star-iron', rarity: 'NAPAKABIHIRA', color: '#aa98ee', dmg: 1.45, rate: 1, crit: 0.12, light: 1, desc: '+45% damage. Forged from a fallen star: more true blows.', weight: 3.5 },
  diwata: { id: 'diwata', name: 'Diwata', en: 'Blessed', rarity: 'ALAMAT', color: '#82eed6', dmg: 1.6, rate: 0.85, crit: 0, light: 1.5, desc: '+60% damage, quicker. Blessed by a diwata: powers charge half again faster.', weight: 1.2 },
};
export const FORGE_IDS = Object.keys(FORGES) as ForgeId[];

/** Tagalog links an adjective to its noun with -ng after a vowel, -g after n, and "na" otherwise. */
const FORGED_AS: Record<ForgeId, string> = { tanso: 'Tansong', pilak: 'Pilak na', ginto: 'Gintong', bulalakaw: 'Bulalakaw na', diwata: 'Pinagpalang' };

/** A weapon's name as found: "Gintong Kampilan", "Pilak na Kris", or plainly "Kampilan". */
/**
 * Bisa: the power some found weapons carry, named the way a blade earns a name, "ng Kidlat",
 * "of Lightning". Rarer metals carry one more often.
 */
export type BisaId = 'kidlat' | 'apoy' | 'dugo' | 'hangin' | 'swerte';
export interface BisaDef {
  name: string;
  suffix: string;
  desc: string;
  short: string; // a few words, for the label over a weapon on the ground
  color: string;
}
export const BISA: Record<BisaId, BisaDef> = {
  kidlat: { name: 'Kidlat', suffix: 'ng Kidlat', desc: 'One blow in five leaps as lightning to another creature.', short: 'leaping lightning', color: '#8fd3ff' },
  apoy: { name: 'Apoy', suffix: 'ng Apoy', desc: 'Every blow sets the creature burning.', short: 'burns', color: '#ff8a3a' },
  dugo: { name: 'Dugo', suffix: 'ng Dugo', desc: 'Every sixth creature it banishes mends 1 health.', short: 'mends on kills', color: '#ff5a64' },
  hangin: { name: 'Hangin', suffix: 'ng Hangin', desc: 'Light as the wind: strikes 15% faster.', short: '15% faster', color: '#c8f0e8' },
  swerte: { name: 'Swerte', suffix: 'ng Swerte', desc: 'Lucky: every creature it banishes drops another barya.', short: '+1 barya a kill', color: '#ffe066' },
};
export const BISA_IDS = Object.keys(BISA) as BisaId[];
/** The chance a found weapon carries a bisa, by its forge (plain first). */
export const BISA_CHANCE: Record<ForgeId | 'plain', number> = { plain: 0.08, tanso: 0.15, pilak: 0.25, ginto: 0.45, bulalakaw: 0.6, diwata: 0.75 };

export function weaponName(w: WeaponId, forge?: ForgeId, bisa?: BisaId) {
  const base = forge ? `${FORGED_AS[forge]} ${WEAPONS[w].name}` : WEAPONS[w].name;
  return bisa ? `${base} ${BISA[bisa].suffix}` : base;
}

/** Silver bites the night creatures of the old stories harder. */
export const SILVER_BANE: EnemyType[] = ['aswang', 'manananggal', 'tiyanak', 'wakwak'];

export function defaultLoadout(hero: HeroId): Loadout {
  return { hero, weapon: HEROES.find((h) => h.id === hero)!.weapon, perks: { ...NO_PERKS } };
}

export interface EnemyDef {
  name: string;
  hp: number;
  speed: number;
  radius: number;
  contact: number;
  size: number;
  coins: number;
  flies?: boolean; // crosses water
  /** Bosses: the title on the boss bar and the name of each phase. */
  boss?: { title: string; phases: string[] };
}

export const ENEMIES: Record<EnemyType, EnemyDef> = {
  duwende: { name: 'Duwende', hp: 7, speed: 26, radius: 6, contact: 1, size: 16, coins: 1 },
  manananggal: { name: 'Manananggal', hp: 5, speed: 52, radius: 5, contact: 1, size: 16, coins: 1 },
  tikbalang: { name: 'Tikbalang', hp: 10, speed: 30, radius: 6, contact: 1, size: 16, coins: 2 },
  kapre: { name: 'Kapre', hp: 15, speed: 20, radius: 6, contact: 1, size: 16, coins: 2 },
  sigbin: { name: 'Sigbin', hp: 9, speed: 34, radius: 6, contact: 1, size: 16, coins: 2 },
  santelmo: { name: 'Santelmo', hp: 8, speed: 24, radius: 5, contact: 1, size: 16, coins: 2, flies: true },
  tiyanak: { name: 'Tiyanak', hp: 4, speed: 58, radius: 4, contact: 1, size: 14, coins: 1 },
  wakwak: { name: 'Wakwak', hp: 7, speed: 46, radius: 5, contact: 1, size: 16, coins: 2, flies: true },
  amomongo: { name: 'Amomongo', hp: 22, speed: 22, radius: 7, contact: 1, size: 18, coins: 3 },
  nuno: { name: 'Nuno sa Punso', hp: 14, speed: 10, radius: 6, contact: 1, size: 16, coins: 3 },
  siyokoy: { name: 'Siyokoy', hp: 11, speed: 28, radius: 6, contact: 1, size: 16, coins: 2 },
  aswang: { name: 'Aswang', hp: 360, speed: 40, radius: 11, contact: 2, size: 32, coins: 20, boss: { title: 'ASWANG', phases: ['ANG KAPITBAHAY', 'ANG HALIMAW'] } },
  mambabarang: { name: 'Mambabarang', hp: 380, speed: 0, radius: 10, contact: 1, size: 32, coins: 22, boss: { title: 'MAMBABARANG', phases: ['ANG KULAM', 'ANG PUGAD'] } },
  bungisngis: { name: 'Bungisngis', hp: 460, speed: 22, radius: 13, contact: 2, size: 32, coins: 25, boss: { title: 'BUNGISNGIS', phases: ['ANG HALAKHAK', 'ANG POOT'] } },
  oryol: { name: 'Oryol', hp: 520, speed: 30, radius: 11, contact: 2, size: 32, coins: 28, boss: { title: 'ORYOL', phases: ['ANG AWIT', 'ANG AHAS'] } },
  berberoka: { name: 'Berberoka', hp: 1000, speed: 26, radius: 12, contact: 2, size: 32, coins: 26, boss: { title: 'BERBEROKA', phases: ['ANG HIGOP', 'ANG BAHA'] } },
  hukluban: { name: 'Hukluban', hp: 700, speed: 28, radius: 11, contact: 2, size: 32, coins: 32, boss: { title: 'HUKLUBAN', phases: ['ANG KAMAY NA PUMAPATAY', 'ANG KAMAY NA NAGPAPAGALING'] } },
  bakunawa: { name: 'Bakunawa', hp: 420, speed: 0, radius: 13, contact: 2, size: 32, coins: 30, boss: { title: 'BAKUNAWA', phases: ['ANG PAG-AHON', 'ANG ALON', 'LAMON NG BUWAN'] } },
};

export const BOSSES: BossType[] = ['aswang', 'mambabarang', 'bungisngis', 'oryol', 'berberoka', 'hukluban', 'bakunawa'];

export interface BoonDef {
  id: BoonId;
  deity: string;
  domain: string;
  name: string;
  desc: string;
}

/** Blessings granted at the dambana (shrines). The deities are from the Tagalog pantheon. */
export const BOONS: Record<BoonId, BoonDef> = {
  apolaki: { id: 'apolaki', deity: 'Apolaki', domain: 'God of the sun and of war', name: 'Init ng Araw', desc: '+25% damage' },
  mayari: { id: 'mayari', deity: 'Mayari', domain: 'Goddess of the moon', name: 'Talim ng Buwan', desc: 'Shots pierce; the kampilan reaches further' },
  tala: { id: 'tala', deity: 'Tala', domain: 'Goddess of the stars', name: 'Bituing Gabay', desc: '+1 max health, and heal 1' },
  anitun_tabu: { id: 'anitun_tabu', deity: 'Anitun Tabu', domain: 'Goddess of wind and rain', name: 'Hanging Mabilis', desc: 'Move 15% faster; dodge recovers sooner' },
  dumakulem: { id: 'dumakulem', deity: 'Dumakulem', domain: 'Guardian of the mountains', name: 'Bundok na Kalasag', desc: '+2 amulets' },
  lakapati: { id: 'lakapati', deity: 'Lakapati', domain: 'Goddess of fertility and harvest', name: 'Ani', desc: 'Heal 1 on each new island; foes drop herbs more often' },
  aman_sinaya: { id: 'aman_sinaya', deity: 'Aman Sinaya', domain: 'Goddess of the sea', name: 'Alon', desc: 'Attack 20% faster' },
  lakan_bakod: { id: 'lakan_bakod', deity: 'Lakan Bakod', domain: 'Protector of fences and harvests', name: 'Bakod', desc: 'Amulets recharge twice as fast' },
};

// ---------------------------------------------------------------- mutya (boss charms, for one run)
export type RelicId = 'pangil_bungisngis' | 'buhok_tikbalang' | 'mutya_kapre' | 'kaliskis_bakunawa';

export interface RelicDef {
  id: RelicId;
  name: string; // Filipino
  en: string;
  from: string; // who guards it
  desc: string; // what it does
  lore: string;
}

/** Charms that the great creatures drop. Each lasts the rest of the run and blesses the whole crew. */
export const RELICS: Record<RelicId, RelicDef> = {
  pangil_bungisngis: {
    id: 'pangil_bungisngis',
    name: 'Pangil ng Bungisngis',
    en: "Bungisngis's Tusk",
    from: 'The Bungisngis',
    desc: '+25% damage',
    lore: 'A tusk from the laughing giant. It still seems to grin.',
  },
  buhok_tikbalang: {
    id: 'buhok_tikbalang',
    name: 'Gintong Buhok ng Tikbalang',
    en: "Tikbalang's Golden Hair",
    from: 'Punong Tikbalang, a cave guardian',
    desc: 'Move 20% faster; dodge recovers 40% sooner',
    lore: "In the old stories, whoever pulls the golden hairs from a tikbalang's mane can tame it, and gains a swift and loyal servant.",
  },
  mutya_kapre: {
    id: 'mutya_kapre',
    name: 'Mutya ng Kapre',
    en: "Kapre's White Stone",
    from: 'Haring Kapre, a cave guardian',
    desc: '+2 max health; heal 1 on every new island',
    lore: 'A kapre is said to keep a small white stone. Whoever holds it can ask the kapre for favors.',
  },
  kaliskis_bakunawa: {
    id: 'kaliskis_bakunawa',
    name: 'Kaliskis ng Bakunawa',
    en: "Bakunawa's Scale",
    from: 'The Bakunawa',
    desc: '+3 amulets; amulets recharge twice as fast',
    lore: 'A scale shed by the moon-eater, cold as the sea at night and shining like the moon it swallowed.',
  },
};

/** Which great creature carries which mutya. */
export const RELIC_OF: Partial<Record<EnemyType, RelicId>> = {
  bungisngis: 'pangil_bungisngis',
  tikbalang: 'buhok_tikbalang',
  kapre: 'mutya_kapre',
  bakunawa: 'kaliskis_bakunawa',
};
