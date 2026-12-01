import type { BoonId, HeroId, Loadout } from '../game/data';

/** The port the host phone listens on. */
export const PORT = 47321;
export const MAX_PLAYERS = 4;
/** How often the host sends the world, and joiners their controls (ms). */
export const TICK_MS = 33;

/** Joiner -> host. */
export type ClientMsg =
  | { t: 'probe' } // "is anyone hosting here?" while searching the Wi-Fi
  | { t: 'hello'; loadout: Loadout; v: number }
  | { t: 'input'; mx: number; my: number; a: boolean; s: boolean; d: boolean; u: boolean }
  | { t: 'choose'; id: BoonId }
  | { t: 'advance' };

/** Host -> joiner. */
export type HostMsg =
  | { t: 'here'; hero: HeroId; players: number; open: boolean; v: number } // answer to a probe
  | { t: 'welcome'; slot: number }
  | { t: 'full' }
  | { t: 'version' }
  | { t: 'lobby'; heroes: (HeroId | null)[] }
  | { t: 'start'; slot: number; heroes: HeroId[] }
  | { t: 'state'; g: object } // the world as encodeGame wrote it, inline rather than as a string
  | { t: 'left'; slot: number };

/** Bumped whenever the messages change, so mismatched builds refuse to play together. */
export const PROTOCOL_VERSION = 4;

/** Messages are JSON, one per line; TCP may split or merge them, so buffer until each newline. */
export function lineReader(onLine: (line: string) => void) {
  let buf = '';
  return (chunk: string | { toString(): string }) => {
    buf += typeof chunk === 'string' ? chunk : chunk.toString();
    let i = buf.indexOf('\n');
    while (i >= 0) {
      const line = buf.slice(0, i);
      buf = buf.slice(i + 1);
      if (line) onLine(line);
      i = buf.indexOf('\n');
    }
  };
}
