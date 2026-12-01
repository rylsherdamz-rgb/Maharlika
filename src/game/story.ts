import type { ImgKey } from '../assets';
import type { BossType, EnemyType, HeroId, WeaponId } from './data';

/*
 * MAHARLIKA: story text.
 *
 * Alternate history: Lapulapu's victory at Mactan (27 April 1521) is the end of
 * it. No conqueror follows. Five centuries later the islands are Maharlika, a
 * free league of rajahnates, sultanates and barangays bound by the sea.
 *
 * The myths are real and kept close to their sources (see docs/STORY.md):
 * the Bakunawa and the seven moons (Visayan), Haliya the masked moon goddess
 * who fights the Bakunawa (Bicolano), the Tagalog deities who grant blessings,
 * and the creature lore of duwende, manananggal, tikbalang and kapre.
 * What is invented: the four heroes, Haliya calling them, and the route of
 * the journey that ties the myths together.
 */

export interface StoryPanel {
  art: ImgKey;
  title?: string;
  text: string;
  /** Music this panel brings in (the omens' own dark loop); otherwise whatever is already playing. */
  music?: 'omen';
}

export const INTRO: StoryPanel[] = [
  {
    art: 'story_01_mactan',
    title: 'Mactan, 1521',
    text: 'In the shallows of Mactan, Lapulapu and his warriors met the foreign ships and turned them back. Their captain, Magellan, fell in the surf. In our history, others came after. In this one, no one ever did.',
  },
  {
    art: 'story_02_maharlika',
    title: 'Maharlika',
    text: 'Five hundred years on, the islands are Maharlika: a free league of rajahnates, sultanates and barangays. Baybayin is written on every sign in Tondo, the balangay still sail between the islands, and the babaylan still keep the old rites.',
  },
  {
    art: 'story_03_legend',
    title: 'Ang Pitong Buwan',
    text: 'The Visayan elders tell it this way: Bathala hung seven moons in the sky. The Bakunawa, a sea serpent with a mouth as wide as a lake, rose from the deep and swallowed them one by one, until only one was left.',
  },
  {
    art: 'story_04_haliya',
    title: 'Haliya',
    text: 'In Bicol they tell of Haliya, the masked goddess of moonlight, sworn enemy of the Bakunawa and guardian of Bulan, the moon. Whenever the serpent rises, the people bang their gongs and pots so the noise drives it back, and Haliya fights beside them.',
  },
  {
    art: 'story_05_eclipse',
    title: 'Dumudugo ang Buwan',
    text: 'Tonight the moon is turning red: the Bakunawa is rising for the last one. The creatures of the night have come out with it, duwende from their punso, manananggal from the groves, tikbalang from the mountains, kapre from the balete trees, and they are keeping the people from gathering on the shore. The serpent has risen many times before. It has never risen with help.',
  },
  {
    art: 'story_06_call',
    title: 'Apat na Maharlika',
    text: 'On the docks of Tondo, Haliya calls four warriors. Sail the islands, clear the way, and reach the shore of Albay beneath Mayon. Hold back the serpent while the people make their noise, before the last moon is gone. "And watch," she says, "for whoever woke them all at once."',
  },
];

export const ENDING: StoryPanel[] = [
  {
    art: 'story_07_noise',
    title: 'Ang Ingay',
    text: 'With the creatures driven off, the people pour onto the shore of Albay. Gongs, pots, drums and voices: the whole coast roars. Deafened and wounded, the Bakunawa opens its jaws and lets the moon go.',
  },
  {
    art: 'story_08_dawn',
    title: 'Bukang-liwayway',
    text: 'The moon climbs back into the sky, whole. By dawn the balangay are sailing home past Mayon, and Haliya, they say, has gone back to the moon to keep watch. Far under the sea, something is watching back.',
  },
];

export const EPILOGUE: Record<HeroId, string> = {
  kidlat:
    'Kidlat cleaned his kampilan in the surf of Albay as his ancestors did at Mactan. He has decided the old songs need a new verse, and he intends to be in it.',
  liksi:
    'Liksi steered the lead balangay home by the stars, the way the old navigators of Butuan did, with a whole fleet following her lamp.',
  mayumi:
    'Mayumi stayed on the shore until morning, singing to the water. The old songs say the Bakunawa loved the moons. She thinks they are right, and that it is lonely down there.',
  amihan:
    'Amihan went home to Siquijor with her pouch empty and a hundred wounds mended. She slept for two days, and the island let her.',
  banog:
    'Banog carved one more line into the shaft of his sibat and went home to Lanao by the long road, so the hawks could see him pass.',
  alon:
    'Alon polished the lantaka until it shone like the moon it had defended, then traded it for a fishing boat. He kept the powder horn.',
  dalisay:
    'Dalisay played the agung on the shore of Albay until her arms ached, and the whole coast kept time with her. In Maguindanao they still ask her to play that night again.',
  hiraya:
    'Hiraya sailed for Ma-i with a hold full of stories instead of cargo. She sold every one of them twice.',
  lamang:
    'Lam-ang went home to Nalbuan and told the tale at his own feast. The rooster said he left out the best parts.',
  urduja:
    'Urduja returned to Tawalisi and was asked again to marry. She offered single combat again. Still nobody won.',
  aliguyon:
    'Aliguyon went home up the terraces and told Pumbakhayon everything. They argued for a week about who would have won. They are still arguing.',
  sulayman:
    'Sulayman sailed back to Mantapuli and found his brother\'s sapling taller than the palace roof. Indarapatra had watered it every morning.',
  tuwaang:
    'Tuwaang rode the lightning home to Kuaman before anyone could thank him, which, the Manobo say, is exactly like him.',
  pira:
    'Pira took the bent barrels home to Tondo and recast them into a bell for the barangay. It is the loudest bell in the bay.',
};

export interface Bio {
  id: string;
  name: string;
  epithet: string;
  sprite: ImgKey;
  portrait?: ImgKey;
  facts: [string, string][];
  story: string[];
  quote?: string;
  source?: string;
}

export const GUARDIAN_BIOS: Record<HeroId, Bio> = {
  kidlat: {
    id: 'kidlat',
    name: 'Kidlat',
    epithet: 'Maharlika of Mactan',
    sprite: 'heroes_kidlat_0',
    portrait: 'portraits_kidlat',
    facts: [
      ['Age', '19'],
      ['Home', 'Mactan, off Sugbu'],
      ['Weapon', 'Kampilan'],
      ['Class', 'Maharlika, the warrior freemen'],
    ],
    story: [
      'In Maharlika, the warriors of Mactan still train in the shallows where Lapulapu stood. Kidlat is the youngest ever sworn to that line, and he wears the red putong, the headcloth that marks a proven warrior, a little earlier than the elders would like.',
      'His weapon is the kampilan, the long single-edged sword of the south. In the hands of a careful fighter it can cut an arrow out of the air. Kidlat is not a careful fighter yet.',
      'He is brave, quick to laugh and quicker to charge. He has never faced anything that was not human.',
    ],
    quote: 'Mactan turned back the ships. We can turn back a fish.',
  },
  liksi: {
    id: 'liksi',
    name: 'Liksi',
    epithet: 'Navigator of Butuan',
    sprite: 'heroes_liksi_0',
    portrait: 'portraits_liksi',
    facts: [
      ['Age', '16'],
      ['Home', 'Butuan, on the Agusan river'],
      ['Weapon', 'Pana (bow)'],
      ['Known for', 'Never once getting lost'],
    ],
    story: [
      'Butuan was building plank boats, the balangay, more than a thousand years before Mactan, and its navigators still steer by stars, swells and birds. Liksi learned all three before she learned to read baybayin.',
      'She is the fastest archer in the river towns and the least patient sailor. She wears a salakot against sun and rain, and her shirt inside out on land at night, because everyone knows that is how you keep a tikbalang from leading you astray.',
    ],
    quote: 'Big talk for something that lives in a puddle. Catch me if you can.',
  },
  mayumi: {
    id: 'mayumi',
    name: 'Mayumi',
    epithet: 'Babaylan of Panay',
    sprite: 'heroes_mayumi_0',
    portrait: 'portraits_mayumi',
    facts: [
      ['Age', '24'],
      ['Home', 'Panay'],
      ['Weapon', 'Agimat rod'],
      ['Role', 'Babaylan, healer and spirit-medium'],
    ],
    story: [
      'The babaylan of the Visayas were healers, spirit-mediums and keepers of ritual, and in Maharlika they still sit on the councils. Mayumi was trained in Panay to speak with the anito, the spirits of ancestors and places.',
      'For a month she has dreamed of a vast voice under the sea, counting moons. The old songs say the Bakunawa did not swallow the moons out of hunger, but because it loved them. She has begun to believe it.',
    ],
    quote: 'I hear you in my dreams, old one. You are not hungry. You are lonely.',
  },
  amihan: {
    id: 'amihan',
    name: 'Amihan',
    epithet: 'Mananambal of Siquijor',
    sprite: 'heroes_amihan_0',
    portrait: 'portraits_amihan',
    facts: [
      ['Age', '52'],
      ['Home', 'Siquijor'],
      ['Weapon', 'Sumpit (blowgun)'],
      ['Role', 'Mananambal, folk healer'],
    ],
    story: [
      'Siquijor is the island the rest of the archipelago whispers about: home of the mananambal, the healers who brew their medicines in the forest. Amihan is one of them. She is named for the cool northeast wind.',
      'She has set more bones than anyone in the Visayas and she knows what every plant on her island does, which is why her blowgun darts are the ones nobody wants to be hit by.',
    ],
    quote: 'I have mended worse than you. Come, let us see how you heal.',
  },
  banog: {
    id: 'banog',
    name: 'Banog',
    epithet: 'Bagani of Mindanao',
    sprite: 'heroes_banog_0',
    portrait: 'portraits_banog',
    facts: [
      ['Age', '23'],
      ['Home', 'The lakeshore of Lanao'],
      ['Weapon', 'Sibat (spear) and kalasag (shield)'],
      ['Joins', 'After the Mambabarang falls (chapter 2)'],
    ],
    story: [
      'Among several peoples of Mindanao, the bagani were the proven warriors, and a red headcloth, the tangkulo, marked one who had earned the name. Banog earned his young and has worn it quietly since.',
      'He fights with the sibat, a long spear, behind a wooden kalasag. Where Kidlat charges, Banog waits for the opening, then strikes once.',
    ],
    quote: 'The hawk does not chase. It waits, and then it does not miss.',
  },
  alon: {
    id: 'alon',
    name: 'Alon',
    epithet: 'Lantakero of Sulu',
    sprite: 'heroes_alon_0',
    portrait: 'portraits_alon',
    facts: [
      ['Age', '27'],
      ['Home', 'Jolo, Sulu'],
      ['Weapon', 'Lantaka (bronze swivel cannon)'],
      ['Joins', 'After Oryol (chapter 4)'],
    ],
    story: [
      'The lantaka were small bronze cannons cast in the sultanates of the south and mounted on the rails of trading and war boats. Alon served the guns of a Sulu prau from the age of twelve, and wears the bright pis syabit headcloth of the Tausug.',
      'He is slow to anger, loud to laugh, and the only one of the crew who can hit a moving boat from another moving boat.',
    ],
    quote: 'Everybody in a line, please. It saves powder.',
  },
  dalisay: {
    id: 'dalisay',
    name: 'Dalisay',
    epithet: 'Kulintangan of Maguindanao',
    sprite: 'heroes_dalisay_0',
    portrait: 'portraits_dalisay',
    facts: [
      ['Age', '20'],
      ['Home', 'Cotabato, Maguindanao'],
      ['Weapon', 'Agung (bossed gong)'],
      ['Joins', 'After the Bakunawa (chapter 5), or the tindahan'],
    ],
    story: [
      'The kulintang is a row of small bossed gongs played with the large agung and drums; the music is old across Mindanao, Sulu and Borneo. Dalisay learned it from her grandmother, who played for weddings and for the eclipse.',
      'When the moon is swallowed, the old custom is to make noise until the serpent spits it out. Dalisay takes that custom more seriously than anyone.',
    ],
    quote: 'Cover your ears.',
  },
  hiraya: {
    id: 'hiraya',
    name: 'Hiraya',
    epithet: 'Trader of Ma-i',
    sprite: 'heroes_hiraya_0',
    portrait: 'portraits_hiraya',
    facts: [
      ['Age', '22'],
      ['Home', 'Ma-i (old Mindoro)'],
      ['Weapon', 'Bagakay (bamboo throwing darts)'],
      ['Joins', 'At the tindahan'],
    ],
    story: [
      'Ma-i was a trading polity on Mindoro, known to Chinese records of the 900s for its markets. Hiraya grew up on its docks, trading wax, pearls and cotton, and learned the bagakay from the boatmen who guard the cargo.',
      'Her name means a hope or a dream given shape. She will tell you that it was her mother\'s hope that she would stay home.',
    ],
    quote: 'Everything has a price. Even serpents.',
  },
  lamang: {
    id: 'lamang',
    name: 'Lam-ang',
    epithet: 'Hero of the Ilocano epic',
    sprite: 'heroes_lamang_0',
    portrait: 'portraits_lamang',
    facts: [
      ['From', 'Biag ni Lam-ang (Ilocano epic)'],
      ['Home', 'Nalbuan, La Union'],
      ['Weapon', 'Talibong (long Visayan blade)'],
      ['Companions', 'A white dog and a rooster'],
    ],
    story: [
      'The Biag ni Lam-ang ("The Life of Lam-ang") is the epic of the Ilocano people, first written down in the 1600s. Lam-ang spoke on the day he was born, chose his own name, and as a boy went alone to the mountains to avenge his father.',
      'Swallowed by the giant fish Berkakan, his bones were gathered from the sea, and his rooster crowed and his dog barked until he rose again. He is still the most stubborn hero in the islands.',
    ],
    quote: 'I have died once already. It did not take.',
    source: 'Ilocano epic',
  },
  urduja: {
    id: 'urduja',
    name: 'Urduja',
    epithet: 'Warrior princess of Tawalisi',
    sprite: 'heroes_urduja_0',
    portrait: 'portraits_urduja',
    facts: [
      ['From', 'The travels of Ibn Battuta (1300s)'],
      ['Home', 'Tawalisi (Pangasinan, by tradition)'],
      ['Weapon', 'Barong (Tausug leaf-blade)'],
      ['Joins', 'At the tindahan, for ginto'],
    ],
    story: [
      'The traveler Ibn Battuta wrote of a princess of Tawalisi who led women warriors into battle and would marry only the man who beat her in single combat. Pangasinan has long claimed her as its own.',
      'Historians argue over whether Tawalisi was ever in the islands at all. Urduja does not care for the argument; she cares for the moon.',
    ],
    quote: 'Line up. I will take you one at a time, or all together.',
    source: 'Pangasinan tradition',
  },
  aliguyon: {
    id: 'aliguyon',
    name: 'Aliguyon',
    epithet: 'Hero of the Hudhud',
    sprite: 'heroes_aliguyon_0',
    portrait: 'portraits_aliguyon',
    facts: [
      ['From', 'The Hudhud of the Ifugao'],
      ['Home', 'Hannanga, Ifugao'],
      ['Weapon', 'Bangkaw (throwing spear)'],
      ['Joins', 'After the Berberoka, chapter 6'],
    ],
    story: [
      'The Hudhud are the chanted epics of the Ifugao, sung at harvest and at funerals; UNESCO counts them among the masterpieces of humanity\'s oral heritage. Their best-known hero is Aliguyon, son of Amtalao, who went to war with Pumbakhayon, son of his father\'s enemy.',
      'They fought for three years and neither could beat the other. Their respect turned into friendship, the feud ended, and each married the other\'s sister. Here he still fights with a spinning spear, and his old rival comes when he calls.',
    ],
    quote: 'I fought a better enemy than you for three years. He became my brother.',
    source: 'Ifugao Hudhud',
  },
  sulayman: {
    id: 'sulayman',
    name: 'Sulayman',
    epithet: 'Brother of Indarapatra',
    sprite: 'heroes_sulayman_0',
    portrait: 'portraits_sulayman',
    facts: [
      ['From', 'Indarapatra at Sulayman (Maranao)'],
      ['Home', 'Mantapuli'],
      ['Weapon', 'Panabas'],
      ['Foes of old', 'Kurita, Tarabusaw, Pah, the seven-headed bird'],
      ['Joins', 'At the tindahan'],
    ],
    story: [
      'King Indarapatra of Mantapuli sent his brother Sulayman to free Mindanao of its monsters. On Mount Kabalalan he killed Kurita, many-limbed, of land and sea; on Mount Matutum the giant Tarabusaw; on Mount Bita the bird Pah, whose wings darkened the sun. But Pah\'s great wing fell on him as it died.',
      'At home, the sapling Indarapatra had planted withered. The king flew to Mindanao, found his brother\'s bones beneath the wing, and brought him back to life. Then Indarapatra killed the last monster, the seven-headed bird of Mount Gurayn, himself.',
    ],
    quote: 'While my brother\'s sapling lives, so do I.',
    source: 'Maranao epic',
  },
  tuwaang: {
    id: 'tuwaang',
    name: 'Tuwaang',
    epithet: 'He who rides the lightning',
    sprite: 'heroes_tuwaang_0',
    portrait: 'portraits_tuwaang',
    facts: [
      ['From', 'The Manobo epic of Tuwaang'],
      ['Home', 'Kuaman, Mindanao'],
      ['Weapon', 'Gunong (Moro dagger)'],
      ['Joins', 'At the tindahan'],
    ],
    story: [
      'Tuwaang is the hero of a long epic sung by the Manobo of Mindanao: a leader of his people, a smith, and a warrior who travels on lightning. In "Tuwaang Attends a Wedding" he fights the Young Man of Sakadna, follows him down into the underworld, and comes back.',
      'A hero who has already walked out of the land of the dead is exactly who you want at the gate of Kasamaan.',
    ],
    quote: 'I have been down among the dead. I know the way back.',
    source: 'Manobo epic',
  },
  pira: {
    id: 'pira',
    name: 'Pira',
    epithet: 'Heir of Panday Pira',
    sprite: 'heroes_pira_0',
    portrait: 'portraits_pira',
    facts: [
      ['Ancestor', 'Panday Pira (1488-1576), cannon-founder'],
      ['Home', 'Tondo'],
      ['Weapon', 'Luthang (matchlock musket)'],
      ['Joins', 'At the tindahan'],
    ],
    story: [
      'Panday Pira was a real gunsmith and cannon-founder of the 1500s, often called the first Filipino cannon-maker, who cast guns for Rajah Sulayman of Manila. In our history his foundry was taken over by conquerors.',
      'In this one it never was. His descendants kept the forge in Tondo for five centuries, and Pira is the latest of them, with powder on her sleeves and a musket she bored herself.',
    ],
    quote: 'Powder dry, match lit. Point me at something.',
    source: 'Historical figure (ancestor); Pira is invented',
  },
};

export const HALIYA_BIO: Bio = {
  id: 'haliya',
  name: 'Haliya',
  epithet: 'Masked goddess of moonlight',
  sprite: 'npc_haliya_0',
  portrait: 'portraits_haliya',
  facts: [
    ['From', 'Bicolano mythology'],
    ['Guards', 'Bulan, the moon'],
    ['Enemy', 'The Bakunawa'],
  ],
  story: [
    'In the mythology of Bicol, Haliya is the masked goddess of the moonlight and the sworn enemy of the Bakunawa. She guards Bulan, the moon, and the people honor her when the serpent threatens it.',
    'In this story she cannot drive the serpent back alone. She needs the people on the shore, and someone to clear their way.',
  ],
  quote: 'Make them loud, maharlika. The sea has never liked noise.',
  source: 'Bicolano mythology',
};

export const CREATURE_BIOS: Record<EnemyType, Bio> = {
  duwende: {
    id: 'duwende',
    name: 'Duwende',
    epithet: 'Dwellers of the punso',
    sprite: 'enemies_duwende_0',
    facts: [['Found', 'Punso Fields'], ['Behavior', 'Hops straight at you']],
    story: [
      'Small beings said to live in punso (anthills and earth mounds), under houses and in old trees. Pass a punso and you say "tabi-tabi po," excuse me, so you do not disturb them. Those who do are said to fall ill.',
    ],
    source: 'Pan-Philippine folk belief',
  },
  manananggal: {
    id: 'manananggal',
    name: 'Manananggal',
    epithet: 'The one who separates',
    sprite: 'enemies_manananggal_0',
    facts: [['Found', 'Siquijor'], ['Weakness', 'Salt or ash on the half left behind']],
    story: [
      'By night she severs her upper body from her legs and flies on bat-like wings. If someone finds the lower half and sprinkles it with salt or ash, she cannot rejoin it before sunrise.',
    ],
    source: 'Visayan and Tagalog folklore',
  },
  tikbalang: {
    id: 'tikbalang',
    name: 'Tikbalang',
    epithet: 'Trickster of the mountains',
    sprite: 'enemies_tikbalang_0',
    facts: [['Found', 'Mount Banahaw'], ['Counter', 'Wear your shirt inside out']],
    story: [
      'A tall creature with the head of a horse that haunts forests and mountain trails and leads travelers astray. Wearing your shirt inside out breaks its trick. Whoever pulls the special golden hairs from its mane can tame it.',
    ],
    source: 'Tagalog folklore',
  },
  kapre: {
    id: 'kapre',
    name: 'Kapre',
    epithet: 'Giant of the balete',
    sprite: 'enemies_kapre_0',
    facts: [['Found', 'Ibalong forests'], ['Sign', 'Cigar smoke from an old tree']],
    story: [
      'A huge, hairy, dark giant who sits in big trees such as the balete, smoking an enormous cigar. Mostly a prankster who confuses travelers, but not one to anger.',
    ],
    source: 'Tagalog folklore',
  },
  bakunawa: {
    id: 'bakunawa',
    name: 'Bakunawa',
    epithet: 'Eater of moons',
    sprite: 'enemies_bakunawa_0',
    portrait: 'portraits_bakunawa',
    facts: [['Found', 'The sea off Albay'], ['Moons eaten', 'Six of seven'], ['Weakness', 'Noise: gongs, pots, voices'], ['Beaten by', 'Noise. Ring all three agung together when it rises for the moon, then strike it.']],
    story: [
      'A gigantic sea serpent believed to cause eclipses by swallowing the moon. In the Visayan telling, Bathala made seven moons and the Bakunawa swallowed six. People banged pots, pans and gongs to make it spit the moon back out.',
      'In Bicol, its great enemy is Haliya. Some versions say the serpent fell in love with the moons.',
    ],
    quote: 'Little warriors on the sand. The moon was mine before your kings had names.',
    source: 'Visayan and Bicolano mythology',
  },
  sigbin: {
    id: 'sigbin',
    name: 'Sigbin',
    epithet: 'The one that walks backward',
    sprite: 'enemies_sigbin_0',
    facts: [['Found', 'Siquijor, Bohol'], ['Behavior', 'Gathers itself, then charges']],
    story: [
      'A creature of Visayan belief, something like a hornless goat or a long-eared dog, said to walk backward with its head lowered between its hind legs. Some say it is kept by certain families, the sigbinan, and that it is drawn to shadows.',
    ],
    source: 'Visayan folklore',
  },
  santelmo: {
    id: 'santelmo',
    name: 'Santelmo',
    epithet: 'The wandering fire',
    sprite: 'enemies_santelmo_0',
    facts: [['Found', 'Mount Banahaw, Ibalong'], ['Behavior', 'Floats over water, bursts into flame']],
    story: [
      'Balls of fire seen drifting over fields, forests and the sea at night, said to be restless spirits. The common name comes from St. Elmo\'s fire; the game keeps it because that is what people call it.',
    ],
    source: 'Pan-Philippine folk belief',
  },
  tiyanak: {
    id: 'tiyanak',
    name: 'Tiyanak',
    epithet: 'The crying in the forest',
    sprite: 'enemies_tiyanak_0',
    facts: [['Found', 'Punso Fields, Ibalong'], ['Behavior', 'Small, fast, in packs']],
    story: [
      'A forest creature that cries like a lost infant to lure travelers, then shows its true form. Turning your clothes inside out is said to make it lose interest, the same trick used against the tikbalang.',
    ],
    source: 'Tagalog folklore',
  },
  wakwak: {
    id: 'wakwak',
    name: 'Wakwak',
    epithet: 'The cry that comes closer',
    sprite: 'enemies_wakwak_0',
    facts: [['Found', 'Apayao, the night sky'], ['Behavior', 'Circles, marks a line, swoops'], ['Weakness', 'Silver']],
    story: [
      'A great night bird tied to the aswang and the witches who keep it. It is named for its cry, "wak-wak", and the old warning is in the cry itself: it is loud while the bird is far away and grows softer as it comes closer. When you can barely hear it, it is already above you.',
    ],
    source: 'Visayan folklore',
  },
  amomongo: {
    id: 'amomongo',
    name: 'Amomongo',
    epithet: 'The white ape of Kanlaon',
    sprite: 'enemies_amomongo_0',
    facts: [['Found', 'Negros, below Mount Kanlaon'], ['Behavior', 'Crouches, then leaps onto you']],
    story: [
      'People of La Castellana in Negros Occidental describe a hairy white ape about as tall as a man, with long sharp nails, living in the caves at the foot of the volcano Kanlaon. They say it is no witch and no spirit, only a wild thing, and that is what makes it frightening.',
    ],
    source: 'Negrense folklore',
  },
  nuno: {
    id: 'nuno',
    name: 'Nuno sa Punso',
    epithet: 'Grandfather of the mound',
    sprite: 'enemies_nuno_0',
    facts: [['Found', 'Punso Fields, Apayao'], ['Behavior', 'Lays curses, calls up duwende'], ['Courtesy', '"Tabi-tabi po"']],
    story: [
      'The old one who lives inside the earth mound people mistake for an anthill. Step on his punso or wet it without asking and he curses you: a swollen foot, a fever that will not break. That is why you say "tabi-tabi po" as you pass. He was never evil, only proud, and someone has made him angry.',
    ],
    source: 'Tagalog folklore',
  },
  siyokoy: {
    id: 'siyokoy',
    name: 'Siyokoy',
    epithet: 'The scaled ones of the river',
    sprite: 'enemies_siyokoy_0',
    facts: [['Found', 'Rivers and reefs'], ['Behavior', 'Keeps its distance, spits water']],
    story: [
      'Mermen with green-brown scales, webbed hands and fins along their arms, the darker cousins of the sirena. Fishermen say they drag swimmers under. In Apayao they have come up out of the river, which they never do.',
    ],
    source: 'Pan-Philippine folklore',
  },
  aswang: {
    id: 'aswang',
    name: 'Aswang',
    epithet: 'The neighbor at night',
    sprite: 'enemies_aswang_0',
    portrait: 'portraits_aswang',
    facts: [['Found', 'Punso Fields (chapter 1)'], ['Forms', 'Villager by day, beast by night'], ['Tell', 'A long, thin tongue'], ['Beaten by', 'Salt. Break a sack of asin and let her cross the spilled salt: it burns her and she reels.']],
    story: [
      'The best known creature of Philippine folklore, especially in Capiz and Panay: an ordinary-seeming villager by day who becomes a beast by night, often a great black dog or boar. Stories warn of the long tongue and of eyes that show your reflection upside down.',
      'In the game she shifts between the two: cursing as the villager, lunging as the hound, and calling tiyanak to her side.',
    ],
    quote: 'You knocked on my door every morning, little warrior. You never asked what I ate.',
    source: 'Visayan folklore',
  },
  mambabarang: {
    id: 'mambabarang',
    name: 'Mambabarang',
    epithet: 'Keeper of the beetles',
    sprite: 'enemies_mambabarang_0',
    portrait: 'portraits_mambabarang',
    facts: [['Found', 'Siquijor (chapter 2)'], ['Craft', 'Barang: curses carried by insects'], ['Beaten by', 'His bamboo tubes. While one stands, his beetles take most of every blow; crack all three.']],
    story: [
      'In the folk belief of Siquijor and Bohol, a mambabarang is a sorcerer who keeps beetles, centipedes and other insects in bamboo tubes and sends them into a victim to cause illness. The craft is called barang.',
      'Siquijor is also the island of healers. The mambabarang and the mananambal like Amihan are two sides of the same old knowledge.',
    ],
    quote: 'Your healer sleeps in the next valley. Shall I send her a gift?',
    source: 'Visayan folk belief',
  },
  bungisngis: {
    id: 'bungisngis',
    name: 'Bungisngis',
    epithet: 'The giant who laughs',
    sprite: 'enemies_bungisngis_0',
    portrait: 'portraits_bungisngis',
    facts: [['Found', 'Mount Banahaw (chapter 3)'], ['Weak spot', 'When it stumbles, its eye is open'], ['Beaten by', 'Trickery. Stand before a rock as he charges; he trips and reels, his eye wide open.']],
    story: [
      'A one-eyed giant of Tagalog and Visayan folk tales, named for its endless giggling (bungisngis). It is enormously strong, with tusks and a club, and in the stories it is beaten not by force but by being tricked.',
    ],
    quote: 'Hee hee! Small! So small! Hee hee hee!',
    source: 'Tagalog and Visayan folk tales',
  },
  oryol: {
    id: 'oryol',
    name: 'Oryol',
    epithet: 'The serpent with the sweet voice',
    sprite: 'enemies_oryol_0',
    portrait: 'portraits_oryol',
    facts: [['Found', 'Ibalong (chapter 4)'], ['Epic', 'Ibalong, of Bicol'], ['Beaten by', 'Breaking her song. Strike her twice as she draws breath (the notes rise) and it stops.']],
    story: [
      'In the Bicolano epic Ibalong, Oryol is a cunning serpent who could take a beautiful form and whose voice charmed all who heard it. The hero Handyong could not defeat her in battle; in the end she helped him clear the land of monsters.',
      'Here the eclipse has turned her song against the islands. Beat her, and she may remember the side she chose in the epic.',
    ],
    quote: 'Handyong could not catch me either. Listen, instead. Only listen.',
    source: 'Ibalong (Bicolano epic)',
  },
  berberoka: {
    id: 'berberoka',
    name: 'Berberoka',
    epithet: 'The ogre who drinks the stream',
    sprite: 'enemies_berberoka_0',
    portrait: 'portraits_berberoka',
    facts: [['Found', 'Apayao, Abra and Ilocos Norte'], ['Lure', 'Drinks a stream dry to strand the fish'], ['Beaten by', 'Cutting your way out. If it swallows you, strike from inside: each blow counts double, and four free you.']],
    story: [
      'A water ogre of the far north of Luzon. It swallows the water of a stream or pond until the fish lie stranded and gasping. When people come to gather them, it lets the water go all at once, drowning them in the flood, and eats them.',
      'In one telling it swallows a woman who has hidden a hatchet in her hair, and she cuts her way out. Here, whoever it swallows can do the same.',
    ],
    quote: 'Come and take the fish. Come closer. The water is mine to give back.',
    source: 'Folklore of Apayao and the Ilocos (Maximo D. Ramos, The Creatures of Philippine Lower Mythology, 1990)',
  },
  hukluban: {
    id: 'hukluban',
    name: 'Hukluban',
    epithet: 'The hand that kills and mends',
    sprite: 'enemies_hukluban_0',
    portrait: 'portraits_hukluban',
    facts: [['Found', 'Kasamaan, at the inner door'], ['Serves', 'Sitan, the last and oldest of his four'], ['Beaten by', 'Leaving the circle of her raised hand, and striking her three times when she raises it to mend herself']],
    story: [
      'In the Tagalog accounts gathered by F. Landa Jocano, Hukluban is the last of the four agents of Sitan, keeper of Kasamaan. She can take any shape she likes, and can kill a person merely by raising her hand, and heal them the same way. Some retellings call her a goddess of death; others see in her the turn every life takes.',
      'In this story she has served Sitan longer than any of the others, and has never quite decided whose side she is on.',
    ],
    quote: 'I can end you with a raised hand, maharlika, and mend you with the same one. I have decided which.',
    source: 'Tagalog mythology (F. Landa Jocano, Outline of Philippine Mythology)',
  },
};

export const WORLD_BIOS: Bio[] = [
  {
    id: 'maharlika',
    name: 'Maharlika',
    epithet: 'The islands that stayed free',
    sprite: 'deco_balangay_0',
    portrait: 'story_02_maharlika',
    facts: [['Founded', 'After Mactan, 1521 (this story)'], ['Script', 'Baybayin'], ['Capital port', 'Tondo']],
    story: [
      'In precolonial Tagalog society, the maharlika were the freeborn warrior class. Here the word names a whole country: a league of the polities that really existed in the 1500s (Tondo, Maynila, Sugbu, Butuan, Sulu, Maguindanao and more) that never fell to a colonizer.',
      'Its cities write in baybayin and trade by balangay as they always did. Its shrines still honor the anito and the old gods.',
    ],
  },
  {
    id: 'mactan',
    name: 'The Battle of Mactan',
    epithet: '27 April 1521, history',
    sprite: 'weapons_kampilan',
    portrait: 'story_01_mactan',
    facts: [['Where', 'Mactan, off Cebu'], ['Leader', 'Lapulapu']],
    story: [
      'A real battle: Lapulapu, a chieftain of Mactan, defeated the Spanish expedition of Ferdinand Magellan, who was killed in the fighting. In real history, Spain returned in 1565 and colonized the islands. Maharlika imagines that it never did.',
    ],
  },
  {
    id: 'balangay',
    name: 'The Balangay',
    epithet: 'Plank boats of Butuan',
    sprite: 'deco_balangay_0',
    portrait: 'story_06_call',
    facts: [['Oldest found', 'About 320 CE'], ['Where', 'Butuan, Agusan del Norte']],
    story: [
      'Wooden plank boats excavated in Butuan, among the oldest watercraft found in Southeast Asia. The word barangay, for a community, comes from the balangay: a boatload of families who settled together.',
    ],
  },
  {
    id: 'baybayin',
    name: 'Baybayin',
    epithet: 'The old script',
    sprite: 'ui_star',
    facts: [['Example', 'ᜋᜑᜇ᜔ᜎᜒᜃ  (Maharlika)']],
    story: [
      'A precolonial writing system of the Tagalog and neighboring peoples, written in syllables. In Maharlika it was never replaced, so it is still on every shop sign and in every school.',
    ],
  },
];

/** The islands of the campaign, for the Alamat. */
export const PLACE_BIOS: Bio[] = [
  {
    id: 'place_punso',
    name: 'Punso Fields',
    epithet: 'Chapter 1, the Tagalog lowlands',
    sprite: 'tiles_punso',
    portrait: 'story_c1',
    facts: [['Spirit', 'Aswang'], ['Custom', '"Tabi-tabi po" to every mound']],
    story: ['Rice country, dotted with punso, the earth mounds where the duwende are said to live. Farmers ask the mounds for permission before they pass.'],
  },
  {
    id: 'place_siquijor',
    name: 'Siquijor',
    epithet: 'Chapter 2, island of healers',
    sprite: 'heroes_amihan_0',
    portrait: 'story_c2',
    facts: [['Spirit', 'Mambabarang'], ['Known for', 'Healers and their herbs']],
    story: ['A real island in the Visayas famous for its folk healers, the mananambal, and for the darker craft of those who curse. Amihan is from here.'],
  },
  {
    id: 'place_banahaw',
    name: 'Mount Banahaw',
    epithet: 'Chapter 3, the sacred mountain',
    sprite: 'tiles_boulder',
    portrait: 'story_c3',
    facts: [['Spirit', 'Bungisngis'], ['Where', 'Quezon and Laguna']],
    story: ['A real mountain held sacred by many; pilgrims climb it to its springs and caves. In the game its paths loop, its fires wander and a giant laughs behind the ridge.'],
  },
  {
    id: 'place_ibalong',
    name: 'Ibalong',
    epithet: 'Chapter 4, the land of the epic',
    sprite: 'tiles_balete',
    portrait: 'story_c4',
    facts: [['Spirit', 'Oryol'], ['Epic', 'Ibalong (Bicol)']],
    story: ['The old name of the Bicol region in its epic, where the heroes Baltog, Handyong and Bantong fought the monsters of the land. Oryol is the one Handyong could not beat.'],
  },
  {
    id: 'place_albay',
    name: 'Albay and Mayon',
    epithet: 'Chapter 5, the shore of the serpent',
    sprite: 'deco_agung',
    portrait: 'story_05_eclipse',
    facts: [['Spirit', 'Bakunawa'], ['Volcano', 'Mayon']],
    story: ['The shore beneath Mayon, the near-perfect cone. Bicol is the home of Haliya\'s story, so it is here that the serpent comes for the last moon.'],
  },
  {
    id: 'place_sulu',
    name: 'The Sulu Sea',
    epithet: 'Pearls, reefs and stilt villages',
    sprite: 'tiles_stilt',
    facts: [['Where', 'Between Mindanao, Palawan and Borneo'], ['Known for', 'Pearls, trade, the lantaka']],
    story: ['For centuries the Sulu Sea was a crossroads of trade between the islands, Borneo and China, and its pearls were famous. Many coastal families still live in houses on stilts over the shallows. On the voyage it sometimes takes the place of Siquijor.'],
  },
  {
    id: 'place_ifugao',
    name: 'Ifugao Rice Terraces',
    epithet: 'Stairways to the sky',
    sprite: 'tiles_bulul',
    facts: [['Where', 'Cordillera, northern Luzon'], ['Guardian', 'The bulul']],
    story: ['The Ifugao carved terraced rice fields into the mountains of the Cordillera, fed by forest water through channels and walls built by hand. They are a UNESCO World Heritage Site. The bulul, carved wooden figures, guard the harvest.'],
  },
  {
    id: 'place_taal',
    name: 'Taal Volcano',
    epithet: 'A volcano in a lake',
    sprite: 'tiles_lavarock',
    facts: [['Where', 'Batangas, Luzon'], ['Known for', 'A volcano island in a lake, with a lake in its crater']],
    story: ['Taal is one of the most active volcanoes in the Philippines: a volcano island sitting in Taal Lake, with its own crater lake. Its eruptions have reshaped the land around it many times. On the voyage it sometimes takes the place of Banahaw.'],
  },
  {
    id: 'place_bohol',
    name: 'The Chocolate Hills',
    epithet: 'Bohol',
    sprite: 'tiles_burol',
    facts: [['Where', 'Bohol, Visayas'], ['Count', 'More than 1,200 hills']],
    story: ['More than a thousand rounded limestone hills covered in grass, which turns brown in the dry season. A Boholano legend tells of two giants who fought for days, throwing rocks and sand, and left the hills behind. Bohol is also where the sigbin is most talked about. On the voyage it sometimes takes the place of the punso fields.'],
  },
  {
    id: 'place_palawan',
    name: 'Palawan',
    epithet: 'Karst and lagoons',
    sprite: 'tiles_karst',
    facts: [['Where', 'Between the Sulu and South China Seas'], ['Known for', 'Limestone karst, lagoons, an underground river']],
    story: ['Sheer limestone cliffs and towers rise straight out of clear lagoons around El Nido and Coron. Puerto Princesa has an underground river that runs for kilometers under a karst mountain, a UNESCO World Heritage Site. On the voyage it sometimes takes the place of Ibalong.'],
  },
  {
    id: 'place_yungib',
    name: 'Yungib',
    epithet: 'The caves under the islands',
    sprite: 'deco_yungib',
    facts: [['Depth', 'Three chambers'], ['Guardian', 'A giant bungisngis'], ['Prize', 'The great kaban']],
    story: ['On some voyages a cave opens on a cleared island. Its chambers are dark except around the heroes. At the bottom waits a bungisngis grown huge in the dark, and behind it a great kaban (chest) with a weapon and two hasaan (whetstones). Each whetstone sharpens the weapon you carry by a level, up to five.'],
  },
];

/** Where each weapon comes from, for the Alamat. */
export const WEAPON_LORE: Record<WeaponId, string> = {
  kampilan: 'A long single-edged sword with a forked tip, associated with the warriors of the south and with Lapulapu.',
  pana: 'The bow, used across the islands for hunting and war.',
  agimat: 'An agimat or anting-anting is an amulet believed to protect its wearer; this one is mounted on a rod.',
  sumpit: 'The blowgun, still used for hunting in parts of Mindanao and Palawan, with darts dipped in plant poison.',
  sibat: 'The spear, the most common weapon of the islands; carried with a wooden shield, the kalasag.',
  lantaka: 'Small bronze swivel cannons cast in the southern sultanates and mounted on the rails of boats.',
  kris: 'The wavy-bladed dagger of the southern islands and the wider Malay world; each blade was thought to have a spirit.',
  itak: 'The farm bolo: a tool for cutting cane and clearing brush that every household owns.',
  tirador: 'The slingshot, every child\'s first weapon.',
  agung: 'The large bossed gong of the kulintang ensemble, played across Mindanao, Sulu and Borneo.',
  bagakay: 'Sharpened bamboo darts thrown by hand, described as a Visayan weapon in old accounts.',
  panabas: 'A heavy chopping sword with a broad, forward-curved blade, from Mindanao.',
  balaraw: 'A short double-edged dagger of the Tagalog and Visayan islands.',
  bangkaw: 'A throwing spear with a leaf-shaped iron head, carried by Visayan warriors.',
  lingganay: 'A bronze bell. Babaylan rang bells in rituals; their sound was said to call spirits and to drive them off.',
  baston: 'The rattan sticks of arnis (eskrima, kali), the Filipino martial art and national sport.',
  buntot_pagi: 'A whip made from a stingray\'s tail, its barbs left on. Kept against spirits, and feared by everything else.',
  barang: 'The barang is sorcery worked with beetles kept in a bamboo tube, the craft Siquijor is whispered about.',
  barong: 'The leaf-shaped blade of the Tausug of Sulu, short and heavy, made for one decisive cut.',
  talibong: 'A long, single-edged Visayan blade with a slight curve, both a tool and a weapon.',
  lambat: 'The fisher\'s throwing net, weighted with stones or lead along its edge.',
  sundang: 'The Visayan bolo: broad near the tip, heavy enough to fell a sapling, carried to the fields and to war alike.',
  gunong: 'A small straight dagger of the Maranao and Tausug, worn tucked at the waist and drawn for close work.',
  tungkod: 'A long staff. Arnis teaches the staff before the blade, and a kamagong staff is as hard as iron.',
  pana_apoy: 'Fire arrows, their heads wrapped in abaka fibre soaked in resin, were shot at the thatch of enemy forts.',
  pistola: 'The islands cast guns long before any foreign fleet came close; in this history the gunsmiths of Tondo kept going.',
  luthang: 'A Cebuano word that first meant a small cannon and came to mean muskets and matchlocks, which were made in the islands.',
  escopeta: 'A short gun with a flared mouth that scatters its shot: hard to miss with, from the deck of a boat.',
  sumpak: 'A pipe gun made in a village forge from a length of steel pipe and a carved wooden grip.',
  kulebrina: 'A long cannon. Panday Pira, the great cannon-founder of Manila, cast guns like it for the rajahs of the bay.',
};

export const DEITY_SOURCE = 'Tagalog mythology';

export interface StageInfo {
  title: string;
  baybayin: string;
  line: string;
  pool: EnemyType[];
  /** The island art; the default is `pulo<n>` for the n-th leg. */
  theme?: 'sulu' | 'ifugao' | 'bohol' | 'taal' | 'palawan';
}

/** Islands that can take a leg's place on a voyage: Sulu for Siquijor, Ifugao for Banahaw. */
export const STAGE_ALTS: Record<number, StageInfo[]> = {
  0: [{ title: 'BOHOL', baybayin: 'ᜊᜓᜑᜓᜎ᜔', line: 'The Chocolate Hills. Hundreds of round hills, and something walking backward between them.', pool: ['sigbin', 'sigbin', 'duwende', 'duwende', 'santelmo'], theme: 'bohol' }],
  1: [{ title: 'SULU', baybayin: 'ᜐᜓᜎᜓ', line: 'The Sulu Sea. Stilt houses over the reef. Fires drift on the water, and nobody is fishing.', pool: ['santelmo', 'santelmo', 'manananggal', 'sigbin', 'duwende', 'siyokoy'], theme: 'sulu' }],
  2: [
    { title: 'IFUGAO', baybayin: 'ᜁᜉᜓᜄᜏ᜔', line: 'The rice terraces. The bulul guard the rice. Tonight something walks the terrace walls.', pool: ['tikbalang', 'tiyanak', 'duwende', 'duwende', 'sigbin'], theme: 'ifugao' },
    { title: 'TAAL', baybayin: 'ᜆᜀᜎ᜔', line: 'A volcano inside a lake. Ash falls, the vents hiss, and fires drift over the water.', pool: ['santelmo', 'santelmo', 'tikbalang', 'tikbalang', 'duwende'], theme: 'taal' },
  ],
  3: [{ title: 'PALAWAN', baybayin: 'ᜉᜎᜏᜈ᜔', line: 'Limestone towers over an emerald lagoon. The forest here is very old.', pool: ['kapre', 'manananggal', 'tiyanak', 'tiyanak', 'duwende', 'amomongo'], theme: 'palawan' }],
};

export const CAVE = { title: 'YUNGIB', baybayin: 'ᜌᜓᜅᜒᜊ᜔', line: 'A cave under the island. Something laughs in the dark below.' };

export const STAGES: StageInfo[] = [
  { title: 'PUNSO', baybayin: 'ᜉᜓᜈ᜔ᜐᜓ', line: 'The fields of the earth mounds. Tabi-tabi po: the duwende do not want to be stepped on tonight.', pool: ['duwende', 'duwende', 'duwende', 'manananggal', 'nuno'] },
  { title: 'SIQUIJOR', baybayin: 'ᜐᜒᜃᜒᜑᜓᜇ᜔', line: 'The island of healers. Salt and ash in every pocket: the manananggal fly here.', pool: ['manananggal', 'manananggal', 'duwende', 'duwende', 'wakwak'] },
  { title: 'BANAHAW', baybayin: 'ᜊᜈᜑᜏ᜔', line: 'The sacred mountain. Shirts inside out: the tikbalang are leading travelers astray.', pool: ['tikbalang', 'tikbalang', 'duwende', 'manananggal'] },
  { title: 'IBALONG', baybayin: 'ᜁᜊᜎᜓᜅ᜔', line: 'The old forests of Bicol. Cigar smoke drifts from the balete: the kapre are awake.', pool: ['kapre', 'kapre', 'tikbalang', 'manananggal', 'duwende'] },
];

export const PORT = { title: 'TONDO', baybayin: 'ᜆᜓᜈ᜔ᜇᜓ', line: 'The port. Haliya waits by the balangay.' };
export const SHORE = { title: 'ALBAY', baybayin: 'ᜀᜎ᜔ᜊᜌ᜔', line: 'The shore beneath Mayon. The sea is the color of blood.' };

export const HALIYA_LINES = [
  'The balangay will carry you to the first island, maharlika.',
  'Catch the alitaptap. Their light fills your lamp, and a full lamp wakes your power.',
  'When the shots fly thick, dodge. Your amulets take the first blows, then mend.',
  'At each dambana, one of the old gods will bless you. Choose well.',
];

export interface DialogueLine {
  speaker: string;
  portrait: ImgKey;
  text: string;
  side: 'left' | 'right';
}

/** What Haliya says to each great spirit before the fight. */
const HALIYA_TO: Record<BossType, string> = {
  aswang: 'Show them your other face, neighbor. They are not afraid of it.',
  mambabarang: 'Put the beetles back in their tubes, sorcerer, or we will do it for you.',
  bungisngis: 'Laugh all you like, old giant. Every story ends with you tricked.',
  oryol: 'You chose Handyong once, Oryol. Choose the islands again.',
  berberoka: 'If it swallows you, do not wait to be spat out. Cut.',
  hukluban: 'I cannot see you this deep. Listen for her hand rising. And when she mends herself, do not let her.',
  bakunawa: 'Not this moon, serpent. Not while I wear this mask.',
};

export function bossDialogue(boss: BossType, hero: HeroId): DialogueLine[] {
  const g = GUARDIAN_BIOS[hero];
  const b = CREATURE_BIOS[boss];
  return [
    { speaker: b.name.toUpperCase(), portrait: b.portrait!, side: 'right', text: b.quote! },
    { speaker: 'HALIYA', portrait: 'portraits_haliya', side: 'left', text: HALIYA_TO[boss] },
    { speaker: g.name.toUpperCase(), portrait: g.portrait!, side: 'left', text: g.quote! },
  ];
}

export const DEFEAT_LINES = [
  'The moon has been swallowed before, and spat out. Rise, maharlika.',
  'The tide turns. So will you.',
  'Even Mactan was not won in one wave. Again.',
];
