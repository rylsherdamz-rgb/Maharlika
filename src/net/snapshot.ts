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
    if (typeof v === 'number' && !Number.isInteger(v)) return Math.round(v * 10) / 10;
    return v;
  });
}

export function decodeGame(json: string): Game {
  const g = JSON.parse(json) as Game & { heroes: { def: unknown }[] };
  for (const h of g.heroes) h.def = HEROES.find((d) => d.id === (h.def as unknown as string))!;
  g.grid = roomData.rooms[g.room].grid;
  for (const e of g.enemies) if (e.boss) e.boss.path = [];
  return g;
}
