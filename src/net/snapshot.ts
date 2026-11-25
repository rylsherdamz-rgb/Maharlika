import { HEROES } from '../game/data';
import type { Game, SoundId } from '../game/engine';
import roomData from '../game/rooms.json';

/**
 * The host sends the whole world to every joiner many times a second. Only what the
 * screen draws goes over the wire: hero definitions travel as their id, the map as
 * its room name, and numbers are rounded to a tenth of a pixel.
 */
export function encodeGame(g: Game, sounds: SoundId[]): string {
  return JSON.stringify({ ...g, sounds }, (key, v) => {
    if (key === 'def' && v && typeof v === 'object') return v.id;
    if (key === 'grid' || key === 'hit' || key === 'path' || key === 'mods') return undefined;
    // shots are most of a busy frame: a joiner only draws where they are and which way they fly
    if (key === 'bullets' && Array.isArray(v)) return (v as Game['bullets']).map(({ id, x, y, vx, vy, sprite, r }) => ({ id, x, y, vx, vy, sprite, r }));
    if (key === 'texts' && Array.isArray(v)) return (v as Game['texts']).map(({ vx: _drift, ...t }) => t);
    if (typeof v === 'number' && !Number.isInteger(v)) return Math.round(v * 10) / 10;
    return v;
  });
}

type Moving = { x: number; y: number };

function lerpById<T extends Moving & { id: number }>(prev: T[], next: T[], a: number): T[] {
  const before = new Map(prev.map((o) => [o.id, o]));
  return next.map((o) => {
    const p = before.get(o.id);
    return p ? { ...o, x: p.x + (o.x - p.x) * a, y: p.y + (o.y - p.y) * a } : o;
  });
}

/**
 * What a joiner draws between two snapshots: heroes, creatures, shots and pickups slide from
 * where they were to where they are, so 30 updates a second look like 60. `a` runs 0 -> 1.
 * Across a room change nothing is blended.
 */
export function blendGame(prev: Game | null, next: Game, a: number): Game {
  if (!prev || prev.room !== next.room || a >= 1) return next;
  const t = Math.max(0, a);
  const heroes = next.heroes.map((h) => {
    const p = prev.heroes[h.slot];
    return p && !h.down ? { ...h, x: p.x + (h.x - p.x) * t, y: p.y + (h.y - p.y) * t } : h;
  });
  return {
    ...next,
    heroes,
    enemies: lerpById(prev.enemies, next.enemies, t),
    bullets: lerpById(prev.bullets, next.bullets, t),
    pickups: lerpById(prev.pickups, next.pickups, t),
  };
}

/** The world from a host's 'state' message: the JSON text, or the object it already parsed to. */
export function decodeGame(state: string | object): Game {
  const g = (typeof state === 'string' ? JSON.parse(state) : state) as Game & { heroes: { def: unknown }[] };
  for (const h of g.heroes) h.def = HEROES.find((d) => d.id === (h.def as unknown as string))!;
  g.grid = roomData.rooms[g.room].grid;
  for (const e of g.enemies) if (e.boss) e.boss.path = [];
  return g;
}
