import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { CHAPTERS, levelById, ModeId, MODES, Reward, Run } from './game/campaign';
import { CharmId, CHARMS, RelicId, DIFFICULTIES, HEROES, HeroId, Loadout, NO_PERKS, PerkId, PERKS, Perks, VOW_COINS, VOW_GINTO, VOW_IDS, VowId, WeaponId, WEAPONS } from './game/data';
import { DEFAULT_RELAY } from './net/relay';
import { haliyaGreeting, Memory, NEW_MEMORY } from './game/tales';

/** Everything the game remembers between sessions, on this phone only. */
export interface SaveData {
  v: 1;
  coins: number; // barya
  heroes: HeroId[];
  weapons: WeaponId[];
  equip: Partial<Record<HeroId, WeaponId>>;
  perks: Perks;
  levels: Record<string, { stars: number; time: number }>;
  endless: number; // best wave on the watch
  claimed: string[]; // chapter rewards already given
  muted: boolean;
  relay: string; // online co-op server address
  charms: CharmId[];
  charm: CharmId | null; // the one worn
  seen: string[]; // chapter cutscenes already shown ("intro:2", "outro:2")
  music: number; // 0..1
  shake: number; // screen shake strength, 0 (off) .. 1 (full)
  ginto: number; // the premium coin: from the store, and a little from great victories
  hirap: 0 | 1 | 2; // voyage and endless difficulty (Madali, Katamtaman, Mahirap)
  mahirap: boolean; // Mahirap opens once a voyage is won
  vows: VowId[]; // panata sworn for the next voyage, watch or boss rush (open with Mahirap)
  sworn: number; // the most vows ever sworn on a won voyage
  receipts: string[]; // store transactions already granted, so none is granted twice
  packs: string[]; // one-time store packs owned (restorable)
  memory: Memory; // what Haliya remembers of earlier voyages
  mutya: RelicId[]; // every mutya ever found (for the Alamat)
}

const KEY = 'maharlika.save.v1';
const STARTERS: HeroId[] = ['kidlat', 'liksi', 'mayumi', 'amihan'];

function fresh(): SaveData {
  return {
    v: 1,
    coins: 0,
    heroes: [...STARTERS],
    weapons: STARTERS.map((h) => HEROES.find((d) => d.id === h)!.weapon),
    equip: {},
    perks: { ...NO_PERKS },
    levels: {},
    endless: 0,
    claimed: [],
    muted: false,
    relay: DEFAULT_RELAY,
    charms: [],
    charm: null,
    seen: [],
    music: 0.4,
    shake: 1,
    ginto: 0,
    hirap: 1,
    mahirap: false,
    vows: [],
    sworn: 0,
    receipts: [],
    packs: [],
    memory: { ...NEW_MEMORY },
    mutya: [],
  };
}

let data: SaveData = fresh();
const listeners = new Set<() => void>();

function commit(next: SaveData) {
  data = next;
  for (const l of listeners) l();
  AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {
    // storage can be unavailable (private browsing); the game still plays
  });
}

/** Read the save once at start-up. A missing or damaged save starts fresh. */
export async function loadSave() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      data = { ...fresh(), ...parsed, perks: { ...NO_PERKS, ...parsed.perks }, memory: { ...NEW_MEMORY, ...parsed.memory } };
      for (const l of listeners) l();
    }
  } catch {
    data = fresh();
  }
}

export function getSave() {
  return data;
}

export function useSave(): SaveData {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => data,
  );
}

// ---------------------------------------------------------------- loadouts
export function ownsHero(id: HeroId) {
  return data.heroes.includes(id);
}

export function ownsWeapon(id: WeaponId) {
  return data.weapons.includes(id);
}

export function equippedWeapon(hero: HeroId): WeaponId {
  const w = data.equip[hero];
  return w && ownsWeapon(w) ? w : HEROES.find((h) => h.id === hero)!.weapon;
}

export function loadoutFor(hero: HeroId): Loadout {
  return { hero, weapon: equippedWeapon(hero), perks: { ...data.perks }, charm: data.charm ?? undefined };
}

export function wearCharm(id: CharmId | null) {
  if (id && !data.charms.includes(id)) return;
  commit({ ...data, charm: id });
}

export function markSeen(key: string) {
  if (!data.seen.includes(key)) commit({ ...data, seen: [...data.seen, key] });
}

export function setDifficulty(hirap: 0 | 1 | 2) {
  if (hirap === 2 && !data.mahirap) return;
  commit({ ...data, hirap });
}

export function toggleVow(id: VowId) {
  if (!data.mahirap) return;
  const vows = data.vows.includes(id) ? data.vows.filter((v) => v !== id) : VOW_IDS.filter((v) => v === id || data.vows.includes(v));
  commit({ ...data, vows });
}

export function setMusicVolume(music: number) {
  commit({ ...data, music });
}

export function setShake(shake: number) {
  commit({ ...data, shake });
}

/** Start over: everything back to a fresh save (settings are kept). */
export function resetProgress() {
  commit({ ...fresh(), muted: data.muted, relay: data.relay, music: data.music, shake: data.shake });
}

export function equip(hero: HeroId, weapon: WeaponId) {
  if (!ownsWeapon(weapon)) return;
  commit({ ...data, equip: { ...data.equip, [hero]: weapon } });
}

export function setMutedSave(muted: boolean) {
  commit({ ...data, muted });
}

export function setRelay(relay: string) {
  commit({ ...data, relay: relay.trim() });
}

// ---------------------------------------------------------------- the tindahan (shop)
function spend(price: number, change: (d: SaveData) => SaveData) {
  if (data.coins < price) return false;
  commit(change({ ...data, coins: data.coins - price }));
  return true;
}

function grantHero(d: SaveData, id: HeroId): SaveData {
  if (d.heroes.includes(id)) return d;
  const weapon = HEROES.find((h) => h.id === id)!.weapon;
  return { ...d, heroes: [...d.heroes, id], weapons: d.weapons.includes(weapon) ? d.weapons : [...d.weapons, weapon] };
}

/** Barya heroes cost barya; the legends cost ginto. */
export function buyHero(id: HeroId) {
  const unlock = HEROES.find((h) => h.id === id)?.unlock;
  if (!unlock || ownsHero(id)) return false;
  if (unlock.ginto !== undefined) return spendGinto(unlock.ginto, (d) => grantHero(d, id));
  return spend(unlock.price ?? 0, (d) => grantHero(d, id));
}

// ---------------------------------------------------------------- ginto (premium)
function spendGinto(price: number, change: (d: SaveData) => SaveData) {
  if (data.ginto < price) return false;
  commit(change({ ...data, ginto: data.ginto - price }));
  return true;
}

/** Trade ginto for a pouch of barya. */
export const BARYA_POUCHES = [
  { id: 'supot', name: 'Supot ng Barya', ginto: 50, barya: 800 },
  { id: 'bayong', name: 'Bayong ng Barya', ginto: 200, barya: 3600 },
] as const;

export function buyPouch(id: (typeof BARYA_POUCHES)[number]['id']) {
  const p = BARYA_POUCHES.find((x) => x.id === id)!;
  return spendGinto(p.ginto, (d) => ({ ...d, coins: d.coins + p.barya }));
}

/**
 * What a store product gives. Called once per store transaction (`receipt`); repeats are ignored,
 * so a purchase the store reports twice, or a restore, never pays out twice.
 */
export function grantProduct(receipt: string, grant: { ginto?: number; heroes?: HeroId[]; pack?: string }) {
  if (data.receipts.includes(receipt)) return false;
  if (grant.pack && data.packs.includes(grant.pack)) {
    commit({ ...data, receipts: [...data.receipts, receipt].slice(-200) });
    return false;
  }
  let d: SaveData = { ...data, receipts: [...data.receipts, receipt].slice(-200), ginto: data.ginto + (grant.ginto ?? 0) };
  for (const h of grant.heroes ?? []) d = grantHero(d, h);
  if (grant.pack) d.packs = [...d.packs, grant.pack];
  commit(d);
  return true;
}

export function buyWeapon(id: WeaponId) {
  return !ownsWeapon(id) && spend(WEAPONS[id].price, (d) => ({ ...d, weapons: [...d.weapons, id] }));
}

export function buyCharm(id: CharmId) {
  return !data.charms.includes(id) && spend(CHARMS[id].price, (d) => ({ ...d, charms: [...d.charms, id], charm: d.charm ?? id }));
}

export function perkPrice(id: PerkId): number | null {
  return PERKS[id].prices[data.perks[id]] ?? null;
}

export function buyPerk(id: PerkId) {
  const price = perkPrice(id);
  return price !== null && spend(price, (d) => ({ ...d, perks: { ...d.perks, [id]: d.perks[id] + 1 } }));
}

// ---------------------------------------------------------------- progress
export function levelCleared(id: string) {
  return (data.levels[id]?.stars ?? 0) > 0;
}

/** Level 1-1 is always open; every other level opens when the one before it is cleared. */
export function levelOpen(id: string) {
  const all = CHAPTERS.flatMap((c) => c.levels);
  const i = all.findIndex((l) => l.id === id);
  return i === 0 || (i > 0 && levelCleared(all[i - 1].id));
}

export function modeOpen(id: ModeId) {
  const after = MODES.find((m) => m.id === id)?.after;
  return !after || levelCleared(after) || data.claimed.includes(`mode:${id}`);
}

export interface RunOutcome {
  victory: boolean;
  coins: number; // picked up during the run
  time: number;
  hurts: number; // hits the crew took
  players: number;
  wave: number; // endless: wave reached
  difficulty: 0 | 1 | 2;
  vows: number; // panata sworn for this run
}

export interface RunRewards {
  coins: number;
  stars: number; // campaign only
  firstClear: boolean;
  unlocked: Reward[];
  best?: boolean; // a new endless record
  ginto: number; // premium coin earned by this run
  mahirap?: boolean; // Mahirap just opened
  sworn?: boolean; // a new record of vows kept on a won voyage
}

/** Bank what a run earned and give out any first-clear rewards. */
export function recordRun(run: Run, out: RunOutcome): RunRewards {
  let d = { ...data };
  let coins = out.coins;
  let stars = 0;
  let firstClear = false;
  let best = false;
  let ginto = 0;
  let mahirap = false;
  let sworn = false;
  const unlocked: Reward[] = [];
  if (run.mode === 'campaign') {
    const level = levelById(run.level);
    if (level && out.victory) {
      stars = 1 + (out.hurts <= 2 * out.players * level.islands ? 1 : 0) + (out.time <= level.par ? 1 : 0);
      const prev = d.levels[run.level];
      firstClear = !prev;
      coins += 15 * level.chapter + (firstClear ? 40 : 0) + (level.kind === 'boss' ? 60 : 0);
      d.levels = { ...d.levels, [run.level]: { stars: Math.max(stars, prev?.stars ?? 0), time: Math.min(out.time, prev?.time ?? Infinity) } };
      const chapter = CHAPTERS[level.chapter - 1];
      const key = `chapter:${chapter.n}`;
      if (level.kind === 'boss' && !d.claimed.includes(key)) {
        d.claimed = [...d.claimed, key];
        ginto += 25;
        unlocked.push(chapter.reward);
        const r = chapter.reward;
        if (r.kind === 'hero') d = grantHero(d, r.id);
        else if (r.kind === 'weapon' && !d.weapons.includes(r.id)) d.weapons = [...d.weapons, r.id];
        else if (r.kind === 'mode') d.claimed = [...d.claimed, `mode:${r.id}`];
      }
    }
  } else if (run.mode === 'voyage') {
    coins += out.victory ? 200 : 0;
    if (out.victory && !d.mahirap) {
      d.mahirap = true;
      mahirap = true;
    }
    if (out.victory && out.difficulty === 2) ginto += 20;
    if (out.victory) ginto += VOW_GINTO * out.vows;
    if (out.victory && out.vows > d.sworn) {
      d.sworn = out.vows;
      sworn = true;
    }
  } else if (run.mode === 'endless') {
    coins += out.wave * 6;
    if (out.wave > d.endless) {
      d.endless = out.wave;
      best = true;
    }
  } else if (run.mode === 'bossrush') {
    coins += out.victory ? 400 : 0;
    if (out.victory) ginto += 15 + VOW_GINTO * out.vows;
  }
  // a vow kept is paid for, win or lose
  if (run.mode !== 'campaign') coins = Math.round(coins * (1 + VOW_COINS * out.vows));
  if (run.mode === 'voyage' || run.mode === 'endless') coins = Math.round(coins * DIFFICULTIES[out.difficulty].coins);
  // the mutya brings luck
  if (d.charm === 'mutya') coins = Math.round(coins * 1.3);
  d.coins += coins;
  d.ginto += ginto;
  commit(d);
  return { coins, stars, firstClear, unlocked, best, ginto, mahirap, sworn };
}


/** Haliya's words at the docks for this crew, from what she remembers. */
export function greetingFor(heroes: HeroId[]) {
  return haliyaGreeting(data.memory, heroes);
}

/** A one-time remark, once heard, is not said again. */
export function markRemark(id: string) {
  if (!data.memory.seen.includes(id)) commit({ ...data, memory: { ...data.memory, seen: [...data.memory.seen, id] } });
}

/** After a voyage: where it ended, who sailed, and what they found, for Haliya to remember. */
export function rememberVoyage(out: { victory: boolean; reached: string; heroes: HeroId[]; relics: number; caves: number }) {
  const m = data.memory;
  commit({
    ...data,
    memory: {
      ...m,
      runs: m.runs + 1,
      deaths: m.deaths + (out.victory ? 0 : 1),
      wins: m.wins + (out.victory ? 1 : 0),
      lastReached: out.reached,
      lastVictory: out.victory,
      heroesPlayed: [...new Set([...m.heroesPlayed, ...out.heroes])],
      relicsFound: m.relicsFound + out.relics,
      cavesCleared: m.cavesCleared + out.caves,
    },
  });
}

/** Keep every mutya found in any mode, for the Mga Mutya page of the Alamat. */
export function recordMutya(found: RelicId[]) {
  const fresh = found.filter((r) => !data.mutya.includes(r));
  if (fresh.length) commit({ ...data, mutya: [...data.mutya, ...fresh] });
}
