import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { IMG } from '../assets';
import { BISA, BISA_IDS, BisaId, BOONS, CharmId, CHARMS, FORGE_IDS, FORGES, HEROES, RelicId, RELICS, WeaponId, weaponName, WEAPONS } from '../game/data';
import { getSave } from '../save';
import { Bio, CREATURE_BIOS, DEITY_SOURCE, GUARDIAN_BIOS, HALIYA_BIO, PLACE_BIOS, WEAPON_LORE, WORLD_BIOS } from '../game/story';
import { C, Screen, Scroll, SecondaryButton, Tabs } from '../kit';
import { BaybayinText, COLORS, PixelText, Sprite } from '../ui';
import { playSound } from '../audio';

const BAYBAYIN = /[\u1700-\u171f]/;

type Tab = 'guardians' | 'creatures' | 'gods' | 'places' | 'arms' | 'mutya' | 'world';

const DEITY_BIOS: Bio[] = Object.values(BOONS).map((b) => ({
  id: b.id,
  name: b.deity,
  epithet: b.domain,
  sprite: `ui_boon_${b.id}` as Bio['sprite'],
  facts: [['Blessing', b.name], ['Effect', b.desc]],
  story: [`${b.deity}: ${b.domain.toLowerCase()} in the Tagalog pantheon. At a dambana you may receive the blessing ${b.name}.`],
  source: DEITY_SOURCE,
}));

/** A line on each forge, for the Alamat. */
const FORGE_LORE: Record<(typeof FORGE_IDS)[number], string> = {
  tanso: 'Bronze, the old metal of the agung and the lantaka. Any weapon can be found cast in it, a little heavier and a little harder-hitting.',
  pilak: 'Silver. The old stories say it burns the aswang and everything that walks with her at night; a silvered blade or shot strikes them half again as hard.',
  ginto: 'Gold, the metal of the old datus, found in the hoards of the islands. A golden weapon hits hard, and the creatures it fells shake loose more barya.',
  bulalakaw: 'Bulalakaw is a falling star. Iron that came down from the sky is forged rarely, and lands true blows more often than any other.',
  diwata: 'A weapon a diwata has blessed. The rarest find of all: it strikes hardest and quickest, and the gods\' light gathers in it faster.',
};

/** What each bisa is, in the islands' own terms, for the Alamat. */
const BISA_LORE: Record<BisaId, string> = {
  kidlat: 'Kidlat is lightning. A blade struck by it, the old smiths said, remembers the strike, and passes it on.',
  apoy: 'Apoy is fire. Some blades come out of the forge and never quite cool.',
  dugo: 'Dugo is blood. A weapon with this bisa gives back a little of what it takes.',
  hangin: 'Hangin is wind. A weapon with this bisa is light in the hand and quick, like the amihan off the sea.',
  swerte: 'Swerte is luck: the kind a weapon carries from one owner to the next, and is said to keep.',
};

const ARMS_BIOS: Bio[] = [
  ...(Object.keys(WEAPONS) as WeaponId[]).map((w) => ({
    id: `weapon_${w}`,
    name: WEAPONS[w].name,
    epithet: WEAPONS[w].melee ? 'Weapon · close' : 'Weapon · ranged',
    sprite: `weapons_${w}` as Bio['sprite'],
    facts: [['In the game', WEAPONS[w].desc]] as [string, string][],
    story: [WEAPON_LORE[w]],
  })),
  ...(Object.keys(CHARMS) as CharmId[]).map((c) => ({
    id: `charm_${c}`,
    name: CHARMS[c].name,
    epithet: 'Anting-anting (charm)',
    sprite: `ui_charm_${c}` as Bio['sprite'],
    facts: [['In the game', CHARMS[c].desc]] as [string, string][],
    story: [CHARMS[c].lore],
    source: 'Folk belief',
  })),
  // the five forges a weapon can be found in
  ...FORGE_IDS.map((f) => ({
    id: `forge_${f}`,
    name: FORGES[f].name,
    epithet: `Forge · ${FORGES[f].en}`,
    sprite: `weapons_kampilan_${f}` as Bio['sprite'],
    facts: [['Rarity', FORGES[f].rarity], ['Effect', FORGES[f].desc], ['For example', weaponName('kampilan', f)]] as [string, string][],
    story: [FORGE_LORE[f]],
  })),
  // the powers a found weapon may carry
  ...BISA_IDS.map((b) => ({
    id: `bisa_${b}`,
    name: `Bisa: ${BISA[b].name}`,
    epithet: 'A power in a found weapon',
    sprite: `weapons_kris_${b === 'kidlat' ? 'bulalakaw' : b === 'apoy' ? 'tanso' : b === 'dugo' ? 'pilak' : b === 'hangin' ? 'diwata' : 'ginto'}` as Bio['sprite'],
    facts: [['Effect', BISA[b].desc], ['For example', weaponName('kris', 'ginto', b)], ['Found', 'More often in rarer metals']] as [string, string][],
    story: [BISA_LORE[b]],
  })),
];

/** Mga Mutya: found charms show in full; the rest only say who guards them. */
const mutyaBios = (): Bio[] =>
  (Object.keys(RELICS) as RelicId[]).map((id) => {
    const r = RELICS[id];
    const found = getSave().mutya.includes(id);
    return found
      ? { id: `mutya_${id}`, name: r.name, epithet: r.en, sprite: `relics_${id}` as Bio['sprite'], facts: [['Guarded by', r.from], ['Effect', r.desc]], story: [r.lore] }
      : { id: `mutya_${id}`, name: '? ? ?', epithet: 'Not yet found', sprite: 'ui_lock' as Bio['sprite'], facts: [['Guarded by', r.from]], story: ['Defeat its guardian to carry this mutya, and it will be written here.'] };
  });

const TABS: { id: Tab; label: string; entries: Bio[] }[] = [
  { id: 'guardians', label: 'HEROES', entries: [...HEROES.map((h) => GUARDIAN_BIOS[h.id]), HALIYA_BIO] },
  { id: 'creatures', label: 'CREATURES', entries: Object.values(CREATURE_BIOS) },
  { id: 'gods', label: 'GODS', entries: DEITY_BIOS },
  { id: 'places', label: 'PLACES', entries: PLACE_BIOS },
  { id: 'arms', label: 'ARMS', entries: ARMS_BIOS },
  { id: 'mutya', label: 'MUTYA', entries: [] },
  { id: 'world', label: 'WORLD', entries: WORLD_BIOS },
];

export function codexTabFor(id: string): Tab {
  return TABS.find((t) => t.entries.some((e) => e.id === id))?.id ?? 'guardians';
}

/** Alamat ("legends"): the lore book, with readable bios for every hero, creature, god and place. */
export default function CodexScreen({ initial, onBack, onPrologue }: { initial?: string; onBack: () => void; onPrologue?: () => void }) {
  const [tab, setTab] = useState<Tab>(initial ? codexTabFor(initial) : 'guardians');
  const entriesOf = (t: Tab) => (t === 'mutya' ? mutyaBios() : TABS.find((x) => x.id === t)!.entries);
  const entries = entriesOf(tab);
  const [sel, setSel] = useState<string>(initial ?? entries[0].id);
  const bio = entries.find((e) => e.id === sel) ?? entries[0];
  const wide = bio.portrait?.startsWith('story_');

  return (
    <Screen
      bg="screen_select_bg"
      title="ALAMAT"
      onBack={onBack}
      shade={0.7}
      right={onPrologue ? <SecondaryButton label="PROLOGO" onPress={onPrologue} size={8} style={{ minHeight: 32 }} /> : undefined}
      left={
        <Tabs
          items={TABS.map((t) => [t.id, t.label] as [Tab, string])}
          value={tab}
          onChange={(v) => {
            setTab(v);
            setSel(entriesOf(v)[0].id);
          }}
        />
      }
    >
      <View style={styles.body}>
        <Scroll style={styles.list} contentContainerStyle={{ gap: 4 }}>
          {entries.map((e) => (
            <Pressable key={e.id} onPress={() => { playSound('tap'); setSel(e.id); }} style={[styles.item, e.id === bio.id && styles.itemOn]}>
              <Sprite name={e.sprite} size={28} />
              <PixelText size={8} color={e.id === bio.id ? COLORS.light : COLORS.text} style={{ marginLeft: 8, flex: 1 }}>
                {e.name}
              </PixelText>
            </Pressable>
          ))}
        </Scroll>

        <View style={styles.detail}>
          <Scroll contentContainerStyle={{ paddingBottom: 8 }}>
            <View style={styles.top}>
              {bio.portrait ? (
                <Image
                  source={IMG[bio.portrait]}
                  fadeDuration={0}
                  resizeMode="stretch"
                  style={wide ? styles.wideArt : styles.portrait}
                />
              ) : (
                <View style={styles.portraitFrame}>
                  <Sprite name={bio.sprite} size={72} />
                </View>
              )}
              <View style={styles.titleCol}>
                <PixelText size={13} color={COLORS.gold}>
                  {bio.name}
                </PixelText>
                <PixelText size={8} color={COLORS.armor} style={{ marginBottom: 6 }}>
                  {bio.epithet}
                </PixelText>
                {bio.facts.map(([k, v]) => (
                  <View key={k} style={styles.fact}>
                    <PixelText size={7} color={COLORS.dim} shadow={false} style={styles.factKey}>
                      {k.toUpperCase()}
                    </PixelText>
                    {BAYBAYIN.test(v) ? (
                      <BaybayinText size={14} style={{ flex: 1 }}>
                        {v.replace(/[^\u1700-\u171f ]/g, '').trim()}
                      </BaybayinText>
                    ) : (
                      <PixelText size={7} shadow={false} style={{ flex: 1 }}>
                        {v}
                      </PixelText>
                    )}
                  </View>
                ))}
              </View>
            </View>
            {bio.story.map((p, k) => (
              <PixelText key={k} size={8} shadow={false} style={styles.para}>
                {p}
              </PixelText>
            ))}
            {bio.source && (
              <PixelText size={7} color={COLORS.armor} shadow={false} style={{ marginTop: 8 }}>
                {`From: ${bio.source}`}
              </PixelText>
            )}
            {bio.quote && (
              <PixelText size={8} color={COLORS.light} shadow={false} style={styles.quote}>
                “{bio.quote}”
              </PixelText>
            )}
          </Scroll>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg, paddingHorizontal: 20, paddingVertical: 12 },
  shade: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(6,14,18,0.55)' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  tabs: { flexDirection: 'row', gap: 6 },
  tab: { paddingHorizontal: 12, paddingVertical: 6, borderWidth: 2, borderColor: COLORS.edge, backgroundColor: COLORS.panel },
  tabOn: { backgroundColor: COLORS.light, borderColor: COLORS.light },
  body: { flex: 1, flexDirection: 'row', gap: 12 },
  list: { width: 190, flexGrow: 0 },
  item: { flexDirection: 'row', alignItems: 'center', padding: 6, backgroundColor: C.surface, borderWidth: 2, borderColor: C.surface },
  itemOn: { borderColor: C.gold },
  detail: { flex: 1, padding: 12, backgroundColor: C.surface, borderWidth: 2, borderColor: C.line },
  top: { flexDirection: 'row', gap: 14, marginBottom: 8 },
  portrait: { width: 96, height: 96, backgroundColor: COLORS.panelLight, borderWidth: 2, borderColor: COLORS.border },
  portraitFrame: { width: 96, height: 96, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.panelLight, borderWidth: 2, borderColor: COLORS.border },
  wideArt: { width: 171, height: 96, borderWidth: 2, borderColor: COLORS.border },
  titleCol: { flex: 1 },
  fact: { flexDirection: 'row', marginVertical: 1 },
  factKey: { width: 86 },
  para: { marginTop: 6 },
  quote: { marginTop: 8, fontStyle: 'italic' },
});
