import type { ImgKey } from '../assets';
import type { BossType, EnemyType, HeroId, WeaponId } from './data';
import type rooms from './rooms.json';

export type RoomName = keyof typeof rooms.rooms;
export type ModeId = 'campaign' | 'voyage' | 'endless' | 'bossrush';
export type LevelKind = 'waves' | 'survive' | 'elite' | 'boss';
export type Reward = { kind: 'hero'; id: HeroId } | { kind: 'weapon'; id: WeaponId } | { kind: 'mode'; id: ModeId };

/** What a run is: one campaign level, the roguelike voyage, the endless watch or the boss rush. */
export type Run = { mode: 'campaign'; level: string } | { mode: 'voyage' } | { mode: 'endless' } | { mode: 'bossrush' };

export interface LevelDef {
  id: string; // "2-3"
  chapter: number;
  n: number;
  kind: LevelKind;
  room: RoomName;
  title: string;
  line: string;
  pool: EnemyType[];
  waves: number;
  seconds?: number; // survive levels: hold out this long
  elite?: EnemyType; // elite levels: a champion of this kind leads the first wave
  boss?: BossType;
  tier: number; // creature toughness
  par: number; // seconds for the time star
  islands: number; // islands sailed in this level; the level's own island is the last
}

export interface ChapterDef {
  n: number;
  title: string;
  baybayin: string;
  place: string;
  intro: string;
  outro: string; // after the great spirit falls
  art: ImgKey;
  boss: BossType;
  reward: Reward;
  levels: LevelDef[];
}

interface ChapterSpec {
  title: string;
  baybayin: string;
  place: string;
  intro: string;
  outro: string;
  art: ImgKey;
  boss: BossType;
  reward: Reward;
  pools: EnemyType[][]; // creatures for levels 1-4
  elite: EnemyType;
  names: string[]; // level names 1-5
  lines: string[];
}

const SPECS: ChapterSpec[] = [
  {
    title: 'Ang Punso',
    baybayin: 'ᜉᜓᜈ᜔ᜐᜓ',
    place: 'Punso Fields, Tagalog lowlands',
    intro: 'The moon has begun to redden, and the small folk of the earth mounds are angry. Something walks among the farmers at night and smiles at them by day. Haliya sends the crew to the fields.',
    outro: 'The Aswang flees into the cane fields before dawn finds her. In the morning the farmers find a basket of rice at every punso: the small folk have accepted the apology.',
    art: 'story_c1',
    boss: 'aswang',
    reward: { kind: 'weapon', id: 'itak' },
    pools: [['duwende'], ['duwende', 'tiyanak'], ['duwende', 'tiyanak', 'manananggal'], ['duwende', 'tiyanak', 'manananggal']],
    elite: 'manananggal',
    names: ['Tabi-tabi Po', 'The Crying Grass', 'Until Dawn', 'The Winged One', 'The Neighbor'],
    lines: [
      'Say "excuse me" to the mounds. Then fight anyway.',
      'Something is crying in the tall grass. Do not follow it.',
      'Hold the fields until the roosters call.',
      'A great manananggal leads the night flight.',
      'The friendly villager is not what she seems.',
    ],
  },
  {
    title: 'Ang Siquijor',
    baybayin: 'ᜐᜒᜃᜒᜑᜓᜇ᜔',
    place: 'Siquijor, island of healers',
    intro: 'Siquijor is the island of healers and of those who curse. The healers have fallen ill one by one, and the hills buzz with beetles. Someone is sending them.',
    outro: 'The bamboo tubes crack and the beetles scatter into the grass. One by one the healers of Siquijor wake. Among the grateful crowd is a bagani from Lanao, who has been hunting the sorcerer for a month.',
    art: 'story_c2',
    boss: 'mambabarang',
    reward: { kind: 'hero', id: 'banog' },
    pools: [['manananggal', 'duwende'], ['manananggal', 'sigbin'], ['sigbin', 'manananggal', 'tiyanak'], ['sigbin', 'manananggal', 'duwende']],
    elite: 'sigbin',
    names: ['Salt and Ash', 'Backward Steps', 'The Long Night', 'The Shadow-Eater', 'Barang'],
    lines: [
      'Keep salt in your pocket and your eyes on the sky.',
      'Something walks backward through the coconut groves.',
      "Guard the healer's hut until morning.",
      'A sigbin as big as a carabao hunts the shadows.',
      'In the bamboo tubes, the beetles wait for a name.',
    ],
  },
  {
    title: 'Ang Banahaw',
    baybayin: 'ᜊᜈᜑᜏ᜔',
    place: 'Mount Banahaw, the sacred mountain',
    intro: 'Pilgrims say the mountain has started laughing. Fires drift between the trees, the paths loop back on themselves, and the laughter is getting closer.',
    outro: 'Tricked into a rock, as in every story, the giant stumbles off still giggling. The paths of Banahaw straighten, and the pilgrims come back down singing.',
    art: 'story_c3',
    boss: 'bungisngis',
    reward: { kind: 'weapon', id: 'kris' },
    pools: [['tikbalang', 'duwende'], ['tikbalang', 'santelmo'], ['santelmo', 'sigbin', 'tikbalang'], ['tikbalang', 'santelmo', 'sigbin']],
    elite: 'tikbalang',
    names: ['Shirts Inside Out', 'Wandering Fire', 'The Lost Path', 'The Horse Lord', 'Hee Hee Hee'],
    lines: [
      'Turn your shirt inside out; the tikbalang lead travelers astray.',
      'Balls of fire drift over the slopes.',
      'The path loops. Hold your ground until it straightens.',
      'The tikbalang king guards the pass.',
      'Something huge is laughing behind the ridge.',
    ],
  },
  {
    title: 'Ang Ibalong',
    baybayin: 'ᜁᜊᜎᜓᜅ᜔',
    place: 'Ibalong, the old land of Bicol',
    intro: 'In the epic, Handyong cleared Ibalong of monsters and could not defeat only one: Oryol, whose voice charmed every warrior. Tonight her song carries over the forest, and the creatures dance to it.',
    outro: 'The song stops. Oryol looks at the crew a long while, then sinks into the forest. In the morning a lantakero from Sulu is found asleep under the balete, his cannon still loaded, finally free of her voice.',
    art: 'story_c4',
    boss: 'oryol',
    reward: { kind: 'hero', id: 'alon' },
    pools: [['kapre', 'tikbalang'], ['kapre', 'santelmo', 'tiyanak'], ['kapre', 'tikbalang', 'santelmo', 'tiyanak'], ['kapre', 'sigbin', 'santelmo']],
    elite: 'kapre',
    names: ['Cigar Smoke', 'The Balete Grove', "Handyong's Road", 'The Old Giant', 'The Song'],
    lines: [
      'Smoke curls from the old balete trees.',
      'Spirits and smoke under the great trees.',
      "Hold Handyong's road while the song goes on.",
      'The oldest kapre will not share his tree.',
      'Do not listen. Whatever she says, do not listen.',
    ],
  },
  {
    title: 'Ang Albay',
    baybayin: 'ᜀᜎ᜔ᜊᜌ᜔',
    place: 'The shore of Albay, beneath Mayon',
    intro: 'Every creature the red moon woke has come to the shore of Albay. Beneath Mayon the sea is the color of blood, and the last moon hangs low. The serpent is rising.',
    outro: "The gongs, the pots and the voices of the whole coast drown the serpent's hunger. The Bakunawa lets the moon go and sinks beneath the red sea, and the water turns blue again by dawn.",
    art: 'story_05_eclipse',
    boss: 'bakunawa',
    reward: { kind: 'hero', id: 'dalisay' },
    pools: [['duwende', 'manananggal', 'tikbalang'], ['kapre', 'santelmo', 'sigbin'], ['tiyanak', 'manananggal', 'santelmo', 'tikbalang'], ['kapre', 'sigbin', 'tikbalang', 'santelmo']],
    elite: 'kapre',
    names: ['The Red Tide', 'All the Night', 'Hold the Shore', 'The Last Guard', 'Ang Gabi ng Bakunawa'],
    lines: [
      'The creatures gather on the shore.',
      'Every spirit of the islands is here.',
      'Hold the beach while the people bring their gongs.',
      "The serpent's champions stand before the water.",
      'The Bakunawa rises for the last moon.',
    ],
  },
];

const KINDS: LevelKind[] = ['waves', 'waves', 'survive', 'elite', 'boss'];
/** Champions and great spirits wait two islands in; the other levels one. */
const islands = (kind: LevelKind) => (kind === 'elite' || kind === 'boss' ? 3 : 2);

export const CHAPTERS: ChapterDef[] = SPECS.map((c, i) => {
  const ch = i + 1;
  const levels: LevelDef[] = KINDS.map((kind, j) => {
    const n = j + 1;
    const room = (kind === 'boss' ? (ch === 5 ? 'shore' : `c${ch}_5`) : `c${ch}_${n}`) as RoomName;
    return {
      id: `${ch}-${n}`,
      chapter: ch,
      n,
      kind,
      room,
      title: c.names[j],
      line: c.lines[j],
      pool: kind === 'boss' ? [] : c.pools[j],
      waves: kind === 'waves' ? 2 + Math.min(1, j) : kind === 'elite' ? 2 : 0,
      seconds: kind === 'survive' ? 35 + ch * 5 : undefined,
      elite: kind === 'elite' ? c.elite : undefined,
      boss: kind === 'boss' ? c.boss : undefined,
      tier: ch,
      par: (kind === 'boss' ? 150 : kind === 'survive' ? 999 : 60 + n * 15) + 50 * (islands(kind) - 1),
      islands: islands(kind),
    };
  });
  return { n: ch, title: c.title, baybayin: c.baybayin, place: c.place, intro: c.intro, outro: c.outro, art: c.art, boss: c.boss, reward: c.reward, levels };
});

export const LEVELS: LevelDef[] = CHAPTERS.flatMap((c) => c.levels);

/** The islands crossed on the way to a level's own island: the chapter's other maps, a different pair per level. */
export function approachRooms(lv: LevelDef): RoomName[] {
  const others = [1, 2, 3, 4].map((n) => `c${lv.chapter}_${n}` as RoomName).filter((r) => r !== lv.room);
  return Array.from({ length: lv.islands - 1 }, (_, i) => others[(lv.n + i) % others.length]);
}

export function levelById(id: string) {
  return LEVELS.find((l) => l.id === id);
}

/** The level after `id`, or null at the end of the campaign. */
export function nextLevel(id: string): LevelDef | null {
  const i = LEVELS.findIndex((l) => l.id === id);
  return i >= 0 && i + 1 < LEVELS.length ? LEVELS[i + 1] : null;
}

export interface ModeDef {
  id: ModeId;
  name: string;
  english: string;
  desc: string;
  /** Unlocked by clearing this campaign level (none = always open). */
  after?: string;
}

export const MODES: ModeDef[] = [
  { id: 'campaign', name: 'KAMPANYA', english: 'Campaign', desc: 'Five chapters, five islands each. A great spirit waits at every fifth.' },
  { id: 'voyage', name: 'PAGLALAKBAY', english: 'The voyage', desc: 'The roguelike run: sail from Tondo to Albay, a blessing at every island.' },
  { id: 'endless', name: 'BANTAY', english: 'Endless', desc: 'Hold one island against endless waves. A great spirit every fifth wave.' },
  { id: 'bossrush', name: 'HALIMAW', english: 'Boss rush', desc: 'All five great spirits, one after another, a blessing between each.', after: '5-5' },
];
