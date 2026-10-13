import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ImgKey } from '../assets';
import { CharmId, CHARMS, HEROES, HeroId, Loadout, PERKS, PerkId, WeaponId, WEAPONS } from '../game/data';
import { equip, equippedWeapon, loadoutFor, ownsHero, useSave, wearCharm } from '../save';
import { COLORS, CoverImage, Panel, PixelButton, PixelText, Sprite, useTicker } from '../ui';

function StatRow({ icon, value, color }: { icon: ImgKey; value: number | string; color: string }) {
  return (
    <View style={styles.stat}>
      <Sprite name={icon} size={14} />
      <PixelText size={9} color={color} style={{ marginLeft: 6 }}>
        {value}
      </PixelText>
    </View>
  );
}

/**
 * Choose a hero and the weapon they carry. Any owned weapon fits any hero; tindahan
 * upgrades apply to every hero. `join` is the path for boarding a friend's crew.
 */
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
  const cardW = Math.min(80, (width * 0.52) / HEROES.length);
  const spriteSize = Math.min(cardW - 14, height * 0.15);
  const perkLine = (Object.keys(PERKS) as PerkId[])
    .filter((p) => save.perks[p] > 0)
    .map((p) => `${PERKS[p].name} ${save.perks[p]}`)
    .join(' · ');

  return (
    <View style={styles.root}>
      <CoverImage name="screen_select_bg" />
      <PixelText size={13} color={COLORS.gold} style={styles.heading}>
        {join ? 'WHO BOARDS THE CREW?' : 'CHOOSE YOUR MAHARLIKA'}
      </PixelText>
      <View style={styles.body}>
        <View>
          <View style={styles.cards}>
            {HEROES.map((h) => {
              const active = h.id === sel;
              const mine = save.heroes.includes(h.id);
              return (
                <Pressable key={h.id} onPress={() => setSel(h.id)}>
                  <Panel color={active ? h.color : COLORS.edge} style={[styles.card, { width: cardW }, active && { transform: [{ translateY: -6 }] }]}>
                    <Sprite name={`heroes_${h.id}_${active ? t % 2 : 0}` as ImgKey} size={spriteSize} style={!mine ? { opacity: 0.3 } : undefined} />
                    {!mine && <Sprite name="ui_lock" size={14} style={{ position: 'absolute', top: spriteSize / 2 }} />}
                    <PixelText size={7} color={active ? h.color : COLORS.dim} style={{ marginTop: 4 }}>
                      {h.name.toUpperCase()}
                    </PixelText>
                  </Panel>
                </Pressable>
              );
            })}
          </View>
          {/* the loadout: every weapon this player owns */}
          <PixelText size={7} color={COLORS.dim} style={{ marginTop: 10, marginBottom: 4 }}>
            SANDATA · tap to arm {hero.name}
          </PixelText>
          <ScrollView horizontal style={{ maxWidth: cardW * HEROES.length + 48 }} contentContainerStyle={{ gap: 6 }}>
            {(Object.keys(WEAPONS) as WeaponId[]).map((w) => {
              const has = save.weapons.includes(w);
              const on = weapon.id === w;
              return (
                <Pressable key={w} disabled={!has || !owned} onPress={() => equip(sel, w)} style={[styles.weapon, on && { borderColor: COLORS.gold }, !has && { opacity: 0.3 }]}>
                  <Sprite name={`weapons_${w}` as ImgKey} size={28} />
                  <PixelText size={6} color={on ? COLORS.gold : COLORS.dim} shadow={false}>
                    {has ? WEAPONS[w].name : 'TINDAHAN'}
                  </PixelText>
                </Pressable>
              );
            })}
          </ScrollView>
          {/* the anting-anting worn by this player, whichever hero they choose */}
          <PixelText size={7} color={COLORS.dim} style={{ marginTop: 8, marginBottom: 4 }}>
            ANTING-ANTING · one charm, worn by any hero
          </PixelText>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', maxWidth: cardW * HEROES.length + 48 }}>
            <Pressable onPress={() => wearCharm(null)} style={[styles.weapon, styles.charm, !save.charm && { borderColor: COLORS.gold }]}>
              <PixelText size={7} color={!save.charm ? COLORS.gold : COLORS.dim}>
                NONE
              </PixelText>
            </Pressable>
            {save.charms.map((c: CharmId) => (
              <Pressable key={c} onPress={() => wearCharm(c)} style={[styles.weapon, styles.charm, save.charm === c && { borderColor: COLORS.gold }]}>
                <Sprite name={`ui_charm_${c}` as ImgKey} size={22} />
                <PixelText size={6} color={save.charm === c ? COLORS.gold : COLORS.dim} shadow={false}>
                  {CHARMS[c].name}
                </PixelText>
              </Pressable>
            ))}
            {save.charms.length === 0 && (
              <PixelText size={6} color={COLORS.dim} shadow={false} style={{ alignSelf: 'center' }}>
                Buy charms at the tindahan.
              </PixelText>
            )}
          </View>
        </View>

        <Panel color={hero.color} style={[styles.info, { width: Math.min(270, width * 0.33) }]}>
          <ScrollView>
            <PixelText size={12} color={hero.color}>
              {hero.name.toUpperCase()}
            </PixelText>
            <PixelText size={7} color={COLORS.dim}>
              {`${hero.title} · ${hero.home}`}
            </PixelText>
            <PixelText size={6} color={COLORS.text} shadow={false} style={{ marginBottom: 6, opacity: 0.85 }}>
              {hero.lore}
            </PixelText>
            {!owned && hero.unlock && (
              <PixelText size={7} color="#ff8a7a" style={{ marginBottom: 6 }}>
                {hero.unlock.chapter
                  ? `Locked. Earned by clearing chapter ${hero.unlock.chapter}, or ${hero.unlock.price} barya at the tindahan.`
                  : `Locked. ${hero.unlock.price} barya at the tindahan.`}
              </PixelText>
            )}
            <View style={styles.statLine}>
              <StatRow icon="ui_heart" value={hero.hp + save.perks.buhay} color="#ff8a7a" />
              <StatRow icon="ui_shield" value={hero.armor} color={COLORS.armor} />
              <StatRow icon="ui_energy" value={hero.speed} color={COLORS.light} />
            </View>
            <View style={styles.skill}>
              <Sprite name="ui_energy" size={14} />
              <View style={{ marginLeft: 8, flex: 1 }}>
                <PixelText size={8} color={COLORS.gold}>{`Skill · ${hero.skill.name}`}</PixelText>
                <PixelText size={6} color={COLORS.text} shadow={false}>
                  {hero.skill.desc}
                </PixelText>
              </View>
            </View>
            <View style={styles.skill}>
              <Sprite name="ui_star" size={14} />
              <View style={{ marginLeft: 8, flex: 1 }}>
                <PixelText size={8} color="#ff8ad8">{`Ultimate · ${hero.ult.name}`}</PixelText>
                <PixelText size={6} color={COLORS.text} shadow={false}>
                  {hero.ult.desc}
                </PixelText>
              </View>
            </View>
            <View style={[styles.skill, { alignItems: 'center' }]}>
              <Sprite name={`weapons_${weapon.id}` as ImgKey} size={28} />
              <View style={{ marginLeft: 8, flex: 1 }}>
                <PixelText size={8} color={COLORS.light}>
                  {weapon.name}
                </PixelText>
                <PixelText size={6} color={COLORS.dim} shadow={false}>
                  {weapon.desc}
                </PixelText>
              </View>
            </View>
            {save.charm && (
              <PixelText size={6} color={COLORS.light} shadow={false}>
                {`Charm: ${CHARMS[save.charm].name} · ${CHARMS[save.charm].desc}`}
              </PixelText>
            )}
            {perkLine.length > 0 && (
              <PixelText size={6} color={COLORS.gold} shadow={false}>
                {`Upgrades: ${perkLine}`}
              </PixelText>
            )}
          </ScrollView>
        </Panel>
      </View>
      <View style={styles.footer}>
        <PixelButton label="BACK" onPress={onBack} color="#5a4a78" size={10} />
        <PixelButton label="STORY" onPress={() => onStory(sel)} color="#5a4a78" size={10} style={{ marginLeft: 12 }} />
        {join ? (
          <PixelButton label={owned ? 'FIND A CREW' : 'LOCKED'} onPress={() => owned && onCoop(loadoutFor(sel))} color={owned ? '#2c5a60' : COLORS.edge} style={{ marginLeft: 12 }} />
        ) : (
          <>
            <PixelButton label="CO-OP" onPress={() => owned && onCoop(loadoutFor(sel))} color={owned ? '#2c5a60' : COLORS.edge} size={10} style={{ marginLeft: 12 }} />
            <PixelButton label={owned ? 'SET SAIL' : 'LOCKED'} onPress={() => owned && onPick(loadoutFor(sel))} color={owned ? hero.color : COLORS.edge} style={{ marginLeft: 12 }} />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg, paddingHorizontal: 20, paddingVertical: 12 },
  heading: { textAlign: 'center' },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 },
  cards: { flexDirection: 'row', alignItems: 'flex-end' },
  card: { alignItems: 'center', marginHorizontal: 3, paddingHorizontal: 2 },
  charm: { width: 64, minHeight: 40, justifyContent: 'center' },
  weapon: { width: 64, alignItems: 'center', paddingVertical: 4, borderWidth: 2, borderColor: COLORS.edge, backgroundColor: 'rgba(18,14,32,0.9)' },
  info: { maxHeight: '100%' },
  statLine: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  stat: { flexDirection: 'row', alignItems: 'center' },
  skill: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6 },
  footer: { flexDirection: 'row', justifyContent: 'center' },
});
