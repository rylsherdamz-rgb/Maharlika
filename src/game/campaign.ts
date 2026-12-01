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
  /** What the crew glimpses in the dark after the outro: the thread that runs under the whole campaign. */
  omen: { title: string; text: string };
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
  omen: { title: string; text: string };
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
    intro: 'The moon has begun to redden, and the small folk of the earth mounds are angry. Something walks among the farmers at night and smiles at them by day. Haliya sends the crew to the fields, and asks them to watch for whoever is waking the creatures.',
    outro: 'The Aswang flees into the cane fields before dawn finds her. In the morning the farmers find a basket of rice at every punso: the small folk have accepted the apology.',
    omen: {
      title: 'Sa Dilim: Manisilat',
      text: 'Kidlat follows her trail into the cane and finds the Aswang kneeling, weeping, to a woman whose face will not hold still. "I did as you asked. I set them against each other." The woman smiles. "You did well. Sitan will remember." Then there is only cane and wind. The elders know the name: Manisilat, who breaks every happy house.',
    },
    art: 'story_c1',
    boss: 'aswang',
    reward: { kind: 'weapon', id: 'itak' },
    pools: [['duwende'], ['duwende', 'tiyanak'], ['duwende', 'tiyanak', 'manananggal'], ['duwende', 'tiyanak', 'manananggal']],
    elite: 'manananggal',
    names: ['Tabi-tabi Po', 'Iyak sa Damuhan', 'Hanggang Madaling-araw', 'Ang May Pakpak', 'Ang Kapitbahay'],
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
    omen: {
      title: 'Sa Dilim: Manggagaway',
      text: 'Amihan sorts the sick healers\' remedies and finds a pouch that is not theirs: roots that cause the very fever they promise to cure. Pressed into the clay seal is a closed eye. The mambabarang only sent the beetles. Someone else sent the sickness: Manggagaway, who comes dressed as a healer.',
    },
    art: 'story_c2',
    boss: 'mambabarang',
    reward: { kind: 'hero', id: 'banog' },
    pools: [['manananggal', 'duwende'], ['manananggal', 'sigbin'], ['sigbin', 'manananggal', 'tiyanak'], ['sigbin', 'manananggal', 'duwende']],
    elite: 'sigbin',
    names: ['Asin at Abo', 'Paurong na Hakbang', 'Ang Mahabang Gabi', 'Kumakain ng Anino', 'Barang'],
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
    omen: {
      title: 'Sa Dilim: Mangkukulam',
      text: 'The fires that drifted over Banahaw do not go out with the laughter. They gather on the summit into a man made of embers, who bows to the crew like an old friend. "Three moons left of seven, then two, then one," says the Mangkukulam, keeper of Sitan\'s fires. "Count faster, maharlika."',
    },
    art: 'story_c3',
    boss: 'bungisngis',
    reward: { kind: 'weapon', id: 'kris' },
    pools: [['tikbalang', 'duwende'], ['tikbalang', 'santelmo'], ['santelmo', 'sigbin', 'tikbalang'], ['tikbalang', 'santelmo', 'sigbin']],
    elite: 'tikbalang',
    names: ['Baligtad na Damit', 'Gumagalang Apoy', 'Ang Ligaw na Landas', 'Hari ng Tikbalang', 'Ang Halakhak'],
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
    omen: {
      title: 'Sa Dilim: Hukluban',
      text: 'The old woman who sold them rice at the forest edge is waiting under the balete. She has Oryol\'s voice. Then Haliya\'s face. Then no face at all. "I can end you with a raised hand," says Hukluban, last and oldest of Sitan\'s four, "and mend you with the same one. I have not decided which." She lowers her hand, and lets them go.',
    },
    art: 'story_c4',
    boss: 'oryol',
    reward: { kind: 'hero', id: 'alon' },
    pools: [['kapre', 'tikbalang'], ['kapre', 'santelmo', 'tiyanak'], ['kapre', 'tikbalang', 'santelmo', 'tiyanak'], ['kapre', 'sigbin', 'santelmo']],
    elite: 'kapre',
    names: ['Usok ng Tabako', 'Gubat ng Balete', 'Daan ni Handyong', 'Ang Matandang Higante', 'Ang Awit'],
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
    omen: {
      title: 'Sa Dilim: Sitan',
      text: 'Far under the red water, four servants kneel at a gate of black stone. "The moon is back," says Manisilat. "The moon was never the prize," answers Sitan, keeper of Kasamaan, where the wicked dead go. "Bulan is the lock on my gate. While the serpent held it in its jaws, the lock was dark, and a dark lock gives." That night, far to the north in Apayao, a river stops, and begins to run uphill.',
    },
    art: 'story_05_eclipse',
    boss: 'bakunawa',
    reward: { kind: 'hero', id: 'dalisay' },
    pools: [['duwende', 'manananggal', 'tikbalang'], ['kapre', 'santelmo', 'sigbin'], ['tiyanak', 'manananggal', 'santelmo', 'tikbalang'], ['kapre', 'sigbin', 'tikbalang', 'santelmo']],
    elite: 'kapre',
    names: ['Ang Pulang Dagat', 'Ang Buong Gabi', 'Bantay sa Dalampasigan', 'Ang Huling Bantay', 'Ang Gabi ng Bakunawa'],
    lines: [
      'The creatures gather on the shore.',
      'Every spirit of the islands is here.',
      'Hold the beach while the people bring their gongs.',
      "The serpent's champions stand before the water.",
      'The Bakunawa rises for the last moon.',
    ],
  },
  {
    title: 'Ang Apayao',
    baybayin: 'ᜀᜉᜌᜂ',
    place: 'Apayao, the river country of the north',
    intro: 'The rivers of Apayao are running backward into the mountains. The siyokoy have crawled out of the dry riverbeds, the wakwak cry over villages that have not slept in a week, and someone has dug up a nuno\'s mound to make him angry. At the source of it all, something is drinking. Haliya cannot follow this far: somewhere upriver is the gate Sitan spoke of, and near it moonlight dies.',
    outro: 'The Berberoka bursts like a dam and the rivers rush home. Behind the waterfall where it sat, the crew finds the gate: black stone carved with Baybayin that reads backward. It stands open the width of a hand, and through it comes a voice that knows every one of their names. A young Ifugao who has followed the river down from the terraces, spear in hand, steps up beside them. "Then we close it," says Aliguyon. "Together."',
    omen: {
      title: 'Sa Dilim: Ang Pinto',
      text: 'The gate will not close from this side. Sitan has gone down to wait for them, and his four servants have scattered across the islands to slow them: sickness in the south, fire in the mountains, quarrels in every house, and death wearing a kind face. Gather the legends of the islands. The way down into Kasamaan opens with the next red moon.',
    },
    art: 'story_c6',
    boss: 'berberoka',
    reward: { kind: 'hero', id: 'aliguyon' },
    pools: [['siyokoy', 'wakwak'], ['wakwak', 'nuno', 'duwende'], ['siyokoy', 'amomongo', 'wakwak'], ['nuno', 'amomongo', 'siyokoy', 'wakwak']],
    elite: 'nuno',
    names: ['Paurong na Ilog', 'Wakwak', 'Ang Tawiran', 'Nuno sa Punso', 'Ang Berberoka'],
    lines: [
      'The water is climbing the mountain. Nothing else here should be moving.',
      'When the cry goes quiet, look up.',
      'Keep the ford open until the last villager is across.',
      'Someone dug up the old one\'s punso, and he blames you. Tabi-tabi po.',
      'At the river\'s source, something has been drinking for a week.',
    ],
  },
  {
    title: 'Ang Kasamaan',
    baybayin: 'ᜃᜐᜋᜀᜈ᜔',
    place: 'Kasamaan, beneath the gate',
    intro: 'With the next red moon the gate opens, and the crew goes down. Kasamaan is where the Tagalog say the wicked dead are kept: a country of black rivers and stone, lit from below. Sitan\'s three servants have fled back to the islands, but the fourth has stayed. Hukluban waits at the inner door, the oldest of them all, the one who never decided.',
    outro: 'Three times the hand comes down empty, and the fourth time Hukluban lets it fall to her side. "I was old before Sitan had a name," she says. "He made me a servant. He never made me his." She raises her hand once more, over the crew, and every wound they carry closes. Then she steps aside from the inner door.',
    omen: {
      title: 'Itutuloy: Si Sitan',
      text: 'Beyond the inner door a throne of black stone stands empty, warm, as if someone rose from it a moment ago. Far above, on the islands, a fever spreads through Tondo, every house in Ibalong quarrels, and fires walk the slopes of Kanlaon: Manggagaway, Manisilat and the Mangkukulam, at work again. Somewhere between the two, Sitan is coming up to meet them.',
    },
    art: 'story_c7',
    boss: 'hukluban',
    reward: { kind: 'weapon', id: 'kulebrina' },
    pools: [['manananggal', 'wakwak', 'tiyanak'], ['sigbin', 'santelmo', 'wakwak'], ['kapre', 'amomongo', 'santelmo', 'tiyanak'], ['wakwak', 'nuno', 'sigbin', 'manananggal']],
    elite: 'amomongo',
    names: ['Ang Hagdan Pababa', 'Ilog na Itim', 'Ang Huling Ilaw', 'Bantay ng Pinto', 'Hukluban'],
    lines: [
      'The steps go down further than the island is deep.',
      'A black river runs here. Do not drink from it.',
      'Keep the lamp lit until the way ahead shows.',
      'A champion of the dark guards the inner door.',
      'The oldest servant has decided.',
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
  return { n: ch, title: c.title, baybayin: c.baybayin, place: c.place, intro: c.intro, outro: c.outro, omen: c.omen, art: c.art, boss: c.boss, reward: c.reward, levels };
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
  { id: 'campaign', name: 'KAMPANYA', english: 'Campaign', desc: 'Seven chapters, five islands each. A great spirit waits at every fifth.' },
  { id: 'voyage', name: 'PAGLALAKBAY', english: 'The voyage', desc: 'The roguelike run: sail from Tondo to Albay, a blessing at every island.' },
  { id: 'endless', name: 'BANTAY', english: 'Endless', desc: 'Hold one island against endless waves. A great spirit every fifth wave.' },
  { id: 'bossrush', name: 'HALIMAW', english: 'Boss rush', desc: 'All seven great spirits, one after another, a blessing between each.', after: '5-5' },
];
