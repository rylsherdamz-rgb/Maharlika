import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ImgKey } from '../assets';
import { playSound } from '../audio';
import { CharmId, CHARMS, HEROES, HeroId, PerkId, PERKS, WeaponId, WEAPONS } from '../game/data';
import { buyProduct, restorePurchases } from '../iap';
import { C, Card, PrimaryButton, Screen, Scroll, SecondaryButton, Tabs } from '../kit';
import { PRODUCTS, useStoreState } from '../products';
import { BARYA_POUCHES, buyCharm, buyHero, buyPerk, buyPouch, buyWeapon, perkPrice, useSave } from '../save';
import { PixelText, Sprite } from '../ui';

type Tab = 'heroes' | 'weapons' | 'charms' | 'perks' | 'premium';
const PERK_ICON: Record<PerkId, ImgKey> = { buhay: 'ui_heart', lakas: 'weapons_kampilan', liwanag: 'ui_energy' };

interface Item {
  id: string;
  icon: ImgKey;
  name: string;
  text: string;
  price: number | null; // null: owned, maxed or not on sale
  currency: 'barya' | 'ginto' | 'store';
  label?: string; // a store price, shown as the store gives it ("₱49.00")
  status: string; // shown when there is nothing to buy
  buy: () => boolean | void;
}

/** The tindahan. Pick something to see it; buy it with the one gold button. */
export default function ShopScreen({ onBack }: { onBack: () => void }) {
  const save = useSave();
  const store = useStoreState();
  const [tab, setTab] = useState<Tab>('heroes');
  const [sel, setSel] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const items: Item[] =
    tab === 'heroes'
      ? HEROES.filter((h) => h.unlock).map((h) => {
          const legend = h.unlock!.ginto !== undefined;
          return {
            id: h.id,
            icon: `heroes_${h.id}_0` as ImgKey,
            name: h.name,
            text: `${h.title}. Fights with the ${WEAPONS[h.weapon].name.toLowerCase()}. Skill: ${h.skill.name}. Ultimate: ${h.ult.name}.${
              h.unlock!.chapter ? ` Also earned by clearing chapter ${h.unlock!.chapter}.` : ''
            }${legend ? ' A legend: paid for in ginto, or with the Pakete ng Alamat.' : ''}`,
            price: save.heroes.includes(h.id) ? null : legend ? h.unlock!.ginto! : (h.unlock!.price ?? 0),
            currency: legend ? ('ginto' as const) : ('barya' as const),
            status: 'In your crew',
            buy: () => buyHero(h.id as HeroId),
          };
        })
      : tab === 'weapons'
        ? (Object.keys(WEAPONS) as WeaponId[])
            .filter((w) => WEAPONS[w].price > 0)
            .map((w) => ({
              id: w,
              icon: `weapons_${w}` as ImgKey,
              name: WEAPONS[w].name,
              text: `${WEAPONS[w].desc} Any hero can carry it.`,
              price: save.weapons.includes(w) ? null : WEAPONS[w].price,
              currency: 'barya' as const,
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
              currency: 'barya' as const,
              status: 'Owned',
              buy: () => buyCharm(c),
            }))
          : tab === 'perks'
            ? (Object.keys(PERKS) as PerkId[]).map((p) => ({
                id: p,
                icon: PERK_ICON[p],
                name: `${PERKS[p].name}  ${'◆'.repeat(save.perks[p])}${'◇'.repeat(PERKS[p].prices.length - save.perks[p])}`,
                text: `${PERKS[p].desc}: ${PERKS[p].per}. Works for every hero in every mode.`,
                price: perkPrice(p),
                currency: 'barya' as const,
                status: 'Mastered',
                buy: () => buyPerk(p),
              }))
            : [
                ...PRODUCTS.map((p) => {
                  const owned = !!p.grant.pack && save.packs.includes(p.grant.pack);
                  const known = store.prices[p.sku];
                  return {
                    id: p.sku,
                    icon: p.icon as ImgKey,
                    name: p.name,
                    text: p.desc,
                    price: owned || !known ? null : 0,
                    currency: 'store' as const,
                    label: known,
                    status: owned ? 'Owned' : store.status === 'connecting' ? 'Connecting' : 'Unavailable',
                    buy: () => {
                      void buyProduct(p.sku);
                    },
                  };
                }),
                ...BARYA_POUCHES.map((b) => ({
                  id: b.id,
                  icon: 'items_coin' as ImgKey,
                  name: b.name,
                  text: `Trade ${b.ginto} ginto for ${b.barya.toLocaleString()} barya.`,
                  price: b.ginto,
                  currency: 'ginto' as const,
                  status: '',
                  buy: () => buyPouch(b.id),
                })),
              ];
  const item = items.find((i) => i.id === sel) ?? items[0];
  const purse = item?.currency === 'ginto' ? save.ginto : save.coins;

  const buy = () => {
    if (!item || item.price === null) return;
    if (item.currency === 'store') {
      // the store sheet takes over; the outcome arrives in the store state
      setNote(null);
      item.buy();
      return;
    }
    if (item.buy()) {
      playSound('boon');
      setNote(`${item.name.split('  ')[0]} is yours.`);
    } else {
      playSound('hurt');
      setNote(`You need ${item.price - purse} more ${item.currency}.`);
    }
  };

  const priceText = (i: Item) => (i.currency === 'store' ? (i.label ?? '') : `${i.price}${i.currency === 'ginto' ? ' G' : ''}`);
  const busy = store.busy !== null;
  const short = item && item.price !== null && item.currency !== 'store' ? item.price - purse : 0;
  // the store's own news (prices loading, a purchase settled) only concerns the real-money items
  const message = note ?? (item?.currency === 'store' ? store.message : null);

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
            ['premium', 'GINTO'],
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
          <PrimaryButton
            label={item.currency === 'store' ? (busy ? 'WAIT…' : `BUY · ${item.label}`) : `BUY · ${item.price}${item.currency === 'ginto' ? ' GINTO' : ''}`}
            disabled={item.currency === 'store' ? busy : purse < item.price}
            onPress={buy}
          />
        ) : (
          <PrimaryButton label={item?.status.toUpperCase() ?? ''} disabled onPress={() => {}} />
        )
      }
    >
      <View style={styles.body}>
        <Scroll style={{ flex: 1 }} contentContainerStyle={styles.grid}>
          {items.map((i) => (
            <Card
              key={i.id}
              selected={i.id === item?.id}
              onPress={() => {
                // a message about the last purchase belongs to that item, not the next one
                setSel(i.id);
                setNote(null);
              }}
              style={styles.card}
            >
              <Sprite name={i.icon} size={36} />
              <PixelText size={7} color={i.id === item?.id ? C.gold : C.text} style={{ marginTop: 4 }}>
                {i.name.split('  ')[0].toUpperCase()}
              </PixelText>
              <PixelText size={7} color={i.price === null ? C.teal : i.currency === 'barya' ? C.dim : '#ffe882'} shadow={false}>
                {i.price === null ? i.status : priceText(i)}
              </PixelText>
            </Card>
          ))}
        </Scroll>
        {item && (
          <Scroll style={styles.detail} contentContainerStyle={{ padding: 12 }}>
            <Sprite name={item.icon} size={56} />
            <PixelText size={12} color={C.gold} style={{ marginTop: 6 }}>
              {item.name.toUpperCase()}
            </PixelText>
            <PixelText size={8} shadow={false} style={{ marginTop: 4 }}>
              {item.text}
            </PixelText>
            {message ? (
              <PixelText size={8} color={C.teal} style={{ marginTop: 8 }}>
                {message}
              </PixelText>
            ) : (
              short > 0 && (
                // say why the button is grey
                <PixelText size={8} color={C.dim} style={{ marginTop: 8 }}>
                  {`You need ${short.toLocaleString()} more ${item.currency}.`}
                </PixelText>
              )
            )}
            {tab === 'premium' && (
              <>
                <PixelText size={7} color={C.dim} shadow={false} style={{ marginTop: 10 }}>
                  {`You have ${save.ginto} ginto. Ginto also comes from great victories: each chapter's great spirit, Mahirap voyages and the Halimaw boss rush.`}
                </PixelText>
                {store.status === 'ready' && (
                  <SecondaryButton
                    label={store.busy === 'restore' ? 'RESTORING…' : 'RESTORE PURCHASES'}
                    size={8}
                    disabled={busy}
                    onPress={() => void restorePurchases()}
                    style={{ marginTop: 10 }}
                  />
                )}
              </>
            )}
          </Scroll>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, flexDirection: 'row', gap: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { width: 96, minHeight: 84 },
  detail: { width: '36%', flexGrow: 0, backgroundColor: C.surface, borderWidth: 2, borderColor: C.line },
});
