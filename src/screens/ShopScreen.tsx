import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ImgKey } from '../assets';
import { CharmId, CHARMS, HEROES, PerkId, PERKS, WeaponId, WEAPONS } from '../game/data';
import { playSound } from '../audio';
import { buyCharm, buyHero, buyPerk, buyWeapon, perkPrice, useSave } from '../save';
import { COLORS, CoverImage, Panel, PixelButton, PixelText, Sprite } from '../ui';

type Tab = 'heroes' | 'weapons' | 'charms' | 'perks';
const PERK_ICON: Record<PerkId, ImgKey> = { buhay: 'ui_heart', lakas: 'weapons_kampilan', liwanag: 'ui_energy' };

/** The tindahan: spend the barya earned on the islands. */
export default function ShopScreen({ onBack }: { onBack: () => void }) {
  const save = useSave();
  const [tab, setTab] = useState<Tab>('heroes');
  const [note, setNote] = useState<string | null>(null);

  const attempt = (ok: boolean, what: string) => {
    if (ok) {
      playSound('boon');
      setNote(`${what} is yours.`);
    } else {
      playSound('hurt');
      setNote('Not enough barya yet. The islands pay well for every creature driven off.');
    }
  };

  const card = (key: string, sprite: ImgKey, title: string, body: string, status: React.ReactNode) => (
    <Panel key={key} color={COLORS.edge} style={styles.card}>
      <Sprite name={sprite} size={40} />
      <PixelText size={9} color={COLORS.gold} style={{ marginTop: 4 }}>
        {title}
      </PixelText>
      <PixelText size={6} shadow={false} style={{ textAlign: 'center', minHeight: 30 }}>
        {body}
      </PixelText>
      {status}
    </Panel>
  );
  const owned = <PixelText size={8} color={COLORS.armor}>OWNED</PixelText>;
  const price = (n: number, onPress: () => void) => <PixelButton label={`${n} BARYA`} onPress={onPress} size={7} color={save.coins >= n ? COLORS.gold : COLORS.edge} />;

  return (
    <View style={styles.root}>
      <CoverImage name="screen_select_bg" />
      <View style={styles.shade} />
      <View style={styles.header}>
        <PixelText size={14} color={COLORS.gold}>
          TINDAHAN
        </PixelText>
        <View style={styles.tabs}>
          {(
            [
              ['heroes', 'BAYANI'],
              ['weapons', 'SANDATA'],
              ['charms', 'ANTING-ANTING'],
              ['perks', 'LAKAS'],
            ] as [Tab, string][]
          ).map(([id, label]) => (
            <Pressable key={id} onPress={() => setTab(id)} style={[styles.tab, tab === id && styles.tabOn]}>
              <PixelText size={8} color={tab === id ? COLORS.bg : COLORS.dim} shadow={false}>
                {label}
              </PixelText>
            </Pressable>
          ))}
        </View>
        <View style={styles.coins}>
          <Sprite name="items_coin" size={18} />
          <PixelText size={11} color={COLORS.gold}>
            {save.coins}
          </PixelText>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.grid}>
        {tab === 'heroes' &&
          HEROES.filter((h) => h.unlock).map((h) =>
            card(
              h.id,
              `heroes_${h.id}_0` as ImgKey,
              h.name.toUpperCase(),
              `${h.title}. ${WEAPONS[h.weapon].name}. Ultimate: ${h.ult.name}.${h.unlock!.chapter ? ` Or clear chapter ${h.unlock!.chapter}.` : ''}`,
              save.heroes.includes(h.id) ? owned : price(h.unlock!.price, () => attempt(buyHero(h.id), h.name)),
            ),
          )}
        {tab === 'weapons' &&
          (Object.keys(WEAPONS) as WeaponId[])
            .filter((w) => WEAPONS[w].price > 0)
            .map((w) => {
              const def = WEAPONS[w];
              return card(w, `weapons_${w}` as ImgKey, def.name.toUpperCase(), `${def.desc} Any hero can carry it.`, save.weapons.includes(w) ? owned : price(def.price, () => attempt(buyWeapon(w), def.name)));
            })}
        {tab === 'charms' &&
          (Object.keys(CHARMS) as CharmId[]).map((c) => {
            const def = CHARMS[c];
            return card(c, `ui_charm_${c}` as ImgKey, def.name.toUpperCase(), `${def.desc}. ${def.lore}`, save.charms.includes(c) ? owned : price(def.price, () => attempt(buyCharm(c), def.name)));
          })}
        {tab === 'perks' &&
          (Object.keys(PERKS) as PerkId[]).map((p) => {
            const def = PERKS[p];
            const next = perkPrice(p);
            return card(
              p,
              PERK_ICON[p],
              `${def.name.toUpperCase()}  ${'◆'.repeat(save.perks[p])}${'◇'.repeat(def.prices.length - save.perks[p])}`,
              `${def.desc}: ${def.per}. Every hero, every mode.`,
              next === null ? <PixelText size={8} color={COLORS.armor}>MASTERED</PixelText> : price(next, () => attempt(buyPerk(p), `${def.name} rank ${save.perks[p] + 1}`)),
            );
          })}
      </ScrollView>

      <View style={styles.footer}>
        <PixelButton label="BACK" onPress={onBack} color="#5a4a78" size={10} />
        {note && (
          <PixelText size={7} color={COLORS.light} style={{ marginLeft: 12, flex: 1 }}>
            {note}
          </PixelText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg, paddingHorizontal: 20, paddingVertical: 12 },
  shade: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(10,8,22,0.6)' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  tabs: { flexDirection: 'row', gap: 6, flex: 1 },
  tab: { paddingHorizontal: 10, paddingVertical: 5, borderWidth: 2, borderColor: COLORS.edge, backgroundColor: COLORS.panel },
  tabOn: { backgroundColor: COLORS.gold, borderColor: COLORS.gold },
  coins: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', paddingBottom: 8 },
  card: { width: 150, alignItems: 'center', gap: 4 },
  footer: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
});
