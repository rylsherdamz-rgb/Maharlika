import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { IMG, ImgKey } from '../assets';
import { CharmId, CHARMS, HEROES, HeroId, Loadout, WeaponId, WEAPONS } from '../game/data';
import { C, Card, PrimaryButton, Screen, Scroll, SecondaryButton } from '../kit';
import { equip, equippedWeapon, loadoutFor, ownsHero, useSave, wearCharm } from '../save';
import { PixelText, Sprite, useTicker } from '../ui';
import { playSound } from '../audio';

function Stat({ icon, value, color }: { icon: ImgKey; value: number | string; color: string }) {
  return (
    <View style={styles.stat}>
      <Sprite name={icon} size={12} />
      <PixelText size={9} color={color}>
        {value}
      </PixelText>
    </View>
  );
}

/** A small chip in a loadout row: a weapon or a charm. */
function Chip({ icon, label, on, disabled, onPress }: { icon?: ImgKey; label: string; on: boolean; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable disabled={disabled} onPress={() => { playSound('tap'); onPress(); }} style={[styles.chip, on && styles.chipOn, disabled && { opacity: 0.3 }]}>
      {icon && <Sprite name={icon} size={22} />}
      <PixelText size={6} color={on ? C.gold : C.dim} shadow={false}>
        {label}
      </PixelText>
    </Pressable>
  );
}

/**
 * Choose a hero, the weapon they carry and the charm you wear. Any owned weapon fits any hero.
 * `join` is the path for boarding a friend's crew.
 */
/**
 * A name's text size that fits its card on one line: Pixelify Sans runs up to 0.62 em a letter, and
 * PixelText sets 1.45 px of font per unit of size. The card loses 12 px to padding and border.
 * (fit on PixelText shrinks text on phones; the web ignores it, so the size is worked out here.)
 */
function nameSize(name: string, cardW: number) {
  const fits = (cardW - 12) / (name.length * 0.62 * 1.45);
  return Math.max(4, Math.min(7, Math.floor(fits * 2) / 2));
}

export default function SelectScreen({
  join = false,
  onBack,
  onPick,
  onCoop,
  onStory,
}: {
  join?: boolean;
  onBack: () => void;
  onPick: (lo: Loadout) => void;
  onCoop: (lo: Loadout) => void;
  onStory: (id: HeroId) => void;
}) {
  const { width, height } = useWindowDimensions();
  const save = useSave();
  const [sel, setSel] = useState<HeroId>(save.heroes[0] ?? 'kidlat');
  const t = useTicker(180);
  const hero = HEROES.find((h) => h.id === sel)!;
  const owned = ownsHero(sel);
  const weapon = WEAPONS[equippedWeapon(sel)];
  // Where there is room (tablets, desktop), the crew is a grid seven across: fourteen heroes in two
  // even rows. On a short phone that grid would shrink every card past reading, so the crew becomes
  // one row of full-size cards that swipes sideways, the chosen hero kept in view.
  const COLS = 7;
  const gridW = Math.min(76, (width * 0.56) / COLS - 6, (height - 290) / 2 - 6);
  const strip = gridW < 58;
  const cardW = strip ? 64 : gridW;
  const rail = useRef<ScrollView>(null);
  const selIndex = HEROES.findIndex((h) => h.id === sel);
  useEffect(() => {
    if (strip) rail.current?.scrollTo({ x: Math.max(0, selIndex * (cardW + 6) - cardW * 1.5), animated: true });
  }, [strip, selIndex, cardW]);

  return (
    <Screen
      bg="screen_select_bg"
      title={join ? 'BOARD A CREW' : 'CHOOSE YOUR CREW'}
      onBack={onBack}
      shade={0.6}
      left={
        <>
          <SecondaryButton label="STORY" onPress={() => onStory(sel)} />
          {!join && <SecondaryButton label="CO-OP" tone="teal" disabled={!owned} onPress={() => onCoop(loadoutFor(sel))} />}
        </>
      }
      primary={
        join ? (
          <PrimaryButton label={owned ? 'FIND A CREW' : 'LOCKED'} disabled={!owned} onPress={() => onCoop(loadoutFor(sel))} />
        ) : (
          <PrimaryButton label={owned ? 'SET SAIL' : 'LOCKED'} disabled={!owned} onPress={() => onPick(loadoutFor(sel))} />
        )
      }
    >
      <View style={styles.body}>
        <Scroll style={{ flex: 1 }}>
          {(() => {
            const cards = HEROES.map((h) => {
              const mine = save.heroes.includes(h.id);
              return (
                <Card key={h.id} selected={h.id === sel} locked={!mine} onPress={() => setSel(h.id)} style={[styles.heroCard, { width: cardW }]}>
                  <Sprite name={`heroes_${h.id}_${h.id === sel ? t % 2 : 0}` as ImgKey} size={cardW - 22} />
                  <PixelText size={nameSize(h.name, cardW)} fit color={h.id === sel ? C.gold : C.dim}>
                    {h.name.toUpperCase()}
                  </PixelText>
                </Card>
              );
            });
            if (!strip) return <View style={[styles.grid, { maxWidth: COLS * (cardW + 6) }]}>{cards}</View>;
            return (
              <>
                <PixelText size={7} color={C.dim} style={styles.rowLabel}>
                  {`CREW · ${save.heroes.length}/${HEROES.length}   ← SWIPE →`}
                </PixelText>
                <ScrollView ref={rail} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
                  {cards}
                </ScrollView>
              </>
            );
          })()}
          <PixelText size={7} color={C.dim} style={styles.rowLabel}>
            WEAPON
          </PixelText>
          <Scroll horizontal style={styles.strip} contentContainerStyle={styles.stripInner}>
            {(Object.keys(WEAPONS) as WeaponId[])
              .filter((w) => save.weapons.includes(w))
              .map((w) => (
                <Chip key={w} icon={`weapons_${w}` as ImgKey} label={WEAPONS[w].name} on={weapon.id === w} disabled={!owned} onPress={() => equip(sel, w)} />
              ))}
          </Scroll>
          <PixelText size={7} color={C.dim} style={styles.rowLabel}>
            CHARM
          </PixelText>
          <Scroll horizontal style={styles.strip} contentContainerStyle={styles.stripInner}>
            <Chip label="NONE" on={!save.charm} onPress={() => wearCharm(null)} />
            {save.charms.map((c: CharmId) => (
              <Chip key={c} icon={`ui_charm_${c}` as ImgKey} label={CHARMS[c].name} on={save.charm === c} onPress={() => wearCharm(c)} />
            ))}
          </Scroll>
        </Scroll>

        <View style={styles.info}>
          <Scroll>
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              {height > 420 && <Image source={IMG[`portraits_${hero.id}` as ImgKey]} style={[styles.portrait, { borderColor: hero.color }]} fadeDuration={0} />}
              <View style={{ flex: 1 }}>
                <PixelText size={14} color={hero.color}>
                  {hero.name.toUpperCase()}
                </PixelText>
                <PixelText size={8} color={C.dim} shadow={false}>
                  {`${hero.title} · ${hero.home}`}
                </PixelText>
              </View>
            </View>
            {height > 420 && (
              <PixelText size={7} color={C.text} shadow={false} style={{ marginTop: 6, fontStyle: 'italic' }}>
                {hero.lore}
              </PixelText>
            )}
            {!owned && hero.unlock && (
              <PixelText size={8} color={C.red} style={{ marginTop: 4 }}>
                {hero.unlock.chapter ? `Clear chapter ${hero.unlock.chapter}, or ${hero.unlock.price} barya at the tindahan.` : `${hero.unlock.price} barya at the tindahan.`}
              </PixelText>
            )}
            <View style={styles.stats}>
              <Stat icon="ui_heart" value={hero.hp + save.perks.buhay} color="#ff8a7a" />
              <Stat icon="ui_shield" value={hero.armor} color={C.teal} />
              <Stat icon="ui_energy" value={hero.speed} color={C.gold} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Sprite name={`ui_skill_${hero.id}` as ImgKey} size={22} />
              <PixelText size={9} color={C.gold}>{`Skill · ${hero.skill.name}`}</PixelText>
            </View>
            <PixelText size={7} shadow={false} style={styles.line}>
              {hero.skill.desc}
            </PixelText>
            <PixelText size={9} color="#ff8ad8">{`Ultimate · ${hero.ult.name}`}</PixelText>
            <PixelText size={7} shadow={false} style={styles.line}>
              {hero.ult.desc}
            </PixelText>
            <PixelText size={9}>{weapon.name}</PixelText>
            <PixelText size={7} color={C.dim} shadow={false} style={styles.line}>
              {weapon.desc}
            </PixelText>
            {save.charm && (
              <PixelText size={7} color={C.teal} shadow={false}>
                {`${CHARMS[save.charm].name}: ${CHARMS[save.charm].desc}`}
              </PixelText>
            )}
          </Scroll>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, flexDirection: 'row', gap: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  rail: { flexDirection: 'row', gap: 6, paddingRight: 12 },
  heroCard: { padding: 4 },
  rowLabel: { marginTop: 8, marginBottom: 3 },
  strip: { flexGrow: 0, height: 52 },
  stripInner: { gap: 6, alignItems: 'center' },
  chip: { width: 64, height: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface, borderWidth: 2, borderColor: C.line },
  chipOn: { borderColor: C.gold, backgroundColor: C.raised },
  info: { width: '38%', padding: 10, backgroundColor: C.surface, borderWidth: 2, borderColor: C.line },
  stats: { flexDirection: 'row', gap: 14, marginVertical: 6 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  line: { marginBottom: 6 },
  portrait: { width: 56, height: 56, borderWidth: 2 },
});
