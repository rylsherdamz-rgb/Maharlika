import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ImgKey } from '../assets';
import { playSound } from '../audio';
import { CharmId, CHARMS, HEROES, HeroId, PerkId, PERKS, WeaponId, WEAPONS } from '../game/data';
import { C, Card, PrimaryButton, Screen, Scroll, Tabs } from '../kit';
import { buyCharm, buyHero, buyPerk, buyWeapon, perkPrice, useSave } from '../save';
import { PixelText, Sprite } from '../ui';

type Tab = 'heroes' | 'weapons' | 'charms' | 'perks';
const PERK_ICON: Record<PerkId, ImgKey> = { buhay: 'ui_heart', lakas: 'weapons_kampilan', liwanag: 'ui_energy' };

interface Item {
  id: string;
  icon: ImgKey;
  name: string;
  text: string;
  price: number | null; // null: owned or maxed
  status: string; // shown when there is nothing to buy
  buy: () => boolean;
}

/** The tindahan. Pick something to see it; buy it with the one gold button. */
export default function ShopScreen({ onBack }: { onBack: () => void }) {
  const save = useSave();
  const [tab, setTab] = useState<Tab>('heroes');
  const [sel, setSel] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const items: Item[] =
    tab === 'heroes'
      ? HEROES.filter((h) => h.unlock).map((h) => ({
          id: h.id,
          icon: `heroes_${h.id}_0` as ImgKey,
          name: h.name,
          text: `${h.title}. Fights with the ${WEAPONS[h.weapon].name.toLowerCase()}. Ultimate: ${h.ult.name}.${h.unlock!.chapter ? ` Also earned by clearing chapter ${h.unlock!.chapter}.` : ''}`,
          price: save.heroes.includes(h.id) ? null : h.unlock!.price,
          status: 'In your crew',
          buy: () => buyHero(h.id as HeroId),
        }))
      : tab === 'weapons'
        ? (Object.keys(WEAPONS) as WeaponId[])
            .filter((w) => WEAPONS[w].price > 0)
            .map((w) => ({
              id: w,
              icon: `weapons_${w}` as ImgKey,
              name: WEAPONS[w].name,
              text: `${WEAPONS[w].desc} Any hero can carry it.`,
              price: save.weapons.includes(w) ? null : WEAPONS[w].price,
              status: 'Owned',
              buy: () => buyWeapon(w),
            }))
        : tab === 'charms'
          ? (Object.keys(CHARMS) as CharmId[]).map((c) => ({
              id: c,
              icon: `ui_charm_${c}` as ImgKey,
              name: CHARMS[c].name,
              text: `${CHARMS[c].desc}. ${CHARMS[c].lore}`,
              price: save.charms.includes(c) ? null : CHARMS[c].price,
              status: 'Owned',
              buy: () => buyCharm(c),
            }))
          : (Object.keys(PERKS) as PerkId[]).map((p) => ({
              id: p,
              icon: PERK_ICON[p],
              name: `${PERKS[p].name}  ${'◆'.repeat(save.perks[p])}${'◇'.repeat(PERKS[p].prices.length - save.perks[p])}`,
              text: `${PERKS[p].desc}: ${PERKS[p].per}. Works for every hero in every mode.`,
              price: perkPrice(p),
              status: 'Mastered',
              buy: () => buyPerk(p),
            }));
  const item = items.find((i) => i.id === sel) ?? items[0];

  const buy = () => {
    if (!item || item.price === null) return;
    if (item.buy()) {
      playSound('boon');
      setNote(`${item.name.split('  ')[0]} is yours.`);
    } else {
      playSound('hurt');
      setNote(`You need ${item.price - save.coins} more barya.`);
    }
  };

  return (
    <Screen
      bg="screen_tindahan_bg"
      title="TINDAHAN"
      onBack={onBack}
      shade={0.45}
      left={
        <Tabs
          items={[
            ['heroes', 'HEROES'],
            ['weapons', 'WEAPONS'],
            ['charms', 'CHARMS'],
            ['perks', 'UPGRADES'],
          ]}
          value={tab}
          onChange={(v) => {
            setTab(v);
            setSel(null);
            setNote(null);
          }}
        />
      }
      primary={
        item && item.price !== null ? (
          <PrimaryButton label={`BUY · ${item.price}`} disabled={save.coins < item.price} onPress={buy} />
        ) : (
          <PrimaryButton label={item?.status.toUpperCase() ?? ''} disabled onPress={() => {}} />
        )
      }
    >
      <View style={styles.body}>
        <Scroll style={{ flex: 1 }} contentContainerStyle={styles.grid}>
          {items.map((i) => (
            <Card key={i.id} selected={i.id === item?.id} onPress={() => setSel(i.id)} style={styles.card}>
              <Sprite name={i.icon} size={36} />
              <PixelText size={7} color={i.id === item?.id ? C.gold : C.text} style={{ marginTop: 4 }}>
                {i.name.split('  ')[0].toUpperCase()}
              </PixelText>
              <PixelText size={7} color={i.price === null ? C.teal : C.dim} shadow={false}>
                {i.price === null ? i.status : `${i.price}`}
              </PixelText>
            </Card>
          ))}
        </Scroll>
        {item && (
          <View style={styles.detail}>
            <Sprite name={item.icon} size={56} />
            <PixelText size={12} color={C.gold} style={{ marginTop: 6 }}>
              {item.name.toUpperCase()}
            </PixelText>
            <PixelText size={8} shadow={false} style={{ marginTop: 4 }}>
              {item.text}
            </PixelText>
            {note && (
              <PixelText size={8} color={C.teal} style={{ marginTop: 8 }}>
                {note}
              </PixelText>
            )}
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, flexDirection: 'row', gap: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { width: 96, minHeight: 84 },
  detail: { width: '36%', padding: 12, backgroundColor: C.surface, borderWidth: 2, borderColor: C.line },
});
