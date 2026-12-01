import { CAST_TIME, Hero } from './game/engine';
import type { HeroId } from './game/data';

/** How long a dodge lasts (the engine's roll), for timing its frames. */
export const DODGE_TIME = 0.2;

/** A sprite drawn for a moment around a hero while they cast: an arrow, a star, a net in flight. */
export interface Ghost {
  key: string;
  x: number;
  y: number;
  size: number;
  opacity?: number;
  rotate?: number; // degrees
}

/** How a hero's body moves while casting, plus the sprites that come with it. */
export interface CastLook {
  pose: string; // which frame of their sheet to hold
  dx: number;
  dy: number;
  rotate: number; // degrees
  sx: number;
  sy: number;
  ghosts: Ghost[];
}

/** How a hero gets out of the way: a tumble, a dash that leaves afterimages, or a blink of light. */
export type DodgeStyle = 'roll' | 'dash' | 'blink';

export const DODGE_STYLE: Record<HeroId, DodgeStyle> = {
  kidlat: 'roll',
  banog: 'roll',
  alon: 'roll',
  lamang: 'roll',
  urduja: 'roll',
  liksi: 'dash',
  hiraya: 'dash',
  mayumi: 'blink',
  amihan: 'blink',
  dalisay: 'blink',
  aliguyon: 'roll',
  sulayman: 'dash',
  tuwaang: 'blink',
  pira: 'roll',
};

const bumpOf = (k: number) => Math.sin(k * Math.PI); // 0 → 1 → 0 across the cast
const easeOut = (k: number) => 1 - (1 - k) * (1 - k);
const backOut = (k: number) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); // overshoots, then settles

/** Sprites spaced evenly on a circle. */
function ring(key: string, x: number, y: number, n: number, r: number, size: number, spin: number, opacity: number): Ghost[] {
  return Array.from({ length: n }, (_, i) => {
    const a = spin + (i / n) * Math.PI * 2;
    return { key, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.7, size, opacity, rotate: (a * 180) / Math.PI };
  });
}

/** Each hero's own casting move, for their skill and their ultimate, `time` being the world clock. */
export function castLook(h: Hero, time: number): CastLook {
  const ult = h.castUlt;
  const k = 1 - h.cast / (ult ? CAST_TIME.ult : CAST_TIME.skill); // 0 at the cast, 1 when done
  const bump = bumpOf(k);
  const fade = 1 - k;
  const look: CastLook = { pose: 'attack_1', dx: 0, dy: 0, rotate: 0, sx: 1, sy: 1, ghosts: [] };
  const { x, y, aim, facing } = h;
  const ax = Math.cos(aim);
  const ay = Math.sin(aim);
  switch (h.def.id) {
    case 'kidlat':
      if (!ult) {
        // Bagyo: one full turn of the body with the blade out
        look.rotate = 360 * easeOut(k) * facing;
      } else {
        // Kulog ng Mactan: blade raised to the sky, the bolt comes down on it
        look.dy = -6 * bump;
        look.sy = 1 + 0.1 * bump;
        if (Math.floor(time * 20) % 2 === 0 || k < 0.2) look.ghosts.push({ key: 'fx_bolt', x, y: y - 16 - 4 * bump, size: 16, opacity: fade });
      }
      break;
    case 'liksi':
      if (!ult) {
        // Ulan ng Pana: leans back to draw, a fan of arrows leaves her
        look.rotate = -14 * bump * facing;
        look.pose = k < 0.4 ? 'attack_0' : 'attack_1';
        for (let i = -2; i <= 2; i++) {
          const a = aim + i * 0.35;
          const d = 6 + easeOut(k) * 18;
          look.ghosts.push({ key: 'projectiles_shot_arrow', x: x + Math.cos(a) * d, y: y + 2 + Math.sin(a) * d, size: 9, opacity: fade, rotate: (a * 180) / Math.PI });
        }
      } else {
        // Ulan ng Bituin: eyes to the sky, stars wheel overhead
        look.dy = -2 * bump;
        look.ghosts.push(...ring('projectiles_shot_star', x, y - 18, 3, 7 + 4 * k, 8, time * 6, fade));
      }
      break;
    case 'mayumi':
      // the babaylan rises off the ground as the anito gather to her
      look.dy = (ult ? -9 : -5) * bump;
      look.sx = look.sy = 1 + (ult ? 0.1 : 0) * bump;
      look.pose = 'idle_0';
      look.ghosts.push(...ring('projectiles_shot_spirit', x, y + look.dy, ult ? 8 : 6, (ult ? 26 : 20) * (1 - easeOut(k)) + 4, 7, time * 5, 0.4 + 0.6 * bump));
      if (ult) look.ghosts.push({ key: 'projectiles_shot_spirit', x, y: y - 20 - 6 * k, size: 6 + 8 * backOut(Math.min(1, k * 1.5)), opacity: fade });
      break;
    case 'amihan':
      if (!ult) {
        // Tambal: kneels and works the herbs
        look.sy = 1 - 0.15 * bump;
        look.sx = 1 + 0.08 * bump;
        look.dy = 2 * bump;
        look.pose = 'idle_1';
      } else {
        // Hilom: arms lifted, healing light spreads over the crew
        look.dy = -4 * bump;
      }
      for (let i = 0; i < (ult ? 5 : 3); i++) {
        const a = (i / (ult ? 5 : 3)) * Math.PI * 2 + time;
        const r = ult ? 14 : 8;
        look.ghosts.push({ key: `fx_heal_${Math.floor(time * 8 + i) % 2}`, x: x + Math.cos(a) * r, y: y - 4 - k * 14 + Math.sin(a) * 3, size: 8, opacity: fade });
      }
      break;
    case 'banog':
      if (!ult) {
        // Kalasag: braced low behind the shield
        look.sx = 1 + 0.15 * bump;
        look.sy = 1 - 0.12 * bump;
        look.pose = 'idle_0';
        look.ghosts.push({ key: 'fx_ring_shield', x: x + ax * 8, y: y + 2 + ay * 8, size: 20 * backOut(Math.min(1, k * 2)), opacity: fade });
      } else if (k < 0.3) {
        // Dagit: crouch, gathering...
        look.sy = 0.8;
        look.sx = 1.12;
      } else {
        // ...then the hawk stretches out along the dive
        look.sx = 1.3 - 0.3 * k;
        look.sy = 0.85;
        look.ghosts.push({ key: `fx_dust_${Math.floor(k * 3) % 3}`, x: x - ax * 10, y: y + 6 - ay * 10, size: 12, opacity: fade });
      }
      break;
    case 'alon':
      if (!ult) {
        // Kanyon: the lantaka kicks him back, smoke at the muzzle
        look.dx = -ax * 5 * bump;
        look.dy = -ay * 5 * bump;
        look.ghosts.push({ key: `fx_boom_${k < 0.5 ? 0 : 1}`, x: x + ax * 14, y: y + 3 + ay * 14, size: 14 * (1 - k * 0.5), opacity: fade });
      } else {
        // Bagyong Bakal: feet planted, shells climb into the sky
        look.sy = 1 - 0.1 * bump;
        for (let i = 0; i < 3; i++) {
          const t = Math.min(1, k * 1.6 - i * 0.2);
          if (t > 0) look.ghosts.push({ key: 'projectiles_shot_ball', x: x + (i - 1) * 8 * t, y: y - 6 - t * 28, size: 6, opacity: 1 - t });
        }
      }
      break;
    case 'dalisay': {
      // the gong is struck: the body pulses on each beat, rings of sound go out
      const beats = ult ? 3 : 2;
      look.sx = look.sy = 1 + 0.12 * Math.abs(Math.sin(k * beats * Math.PI));
      look.pose = Math.floor(k * beats * 2) % 2 ? 'attack_0' : 'attack_1';
      look.ghosts.push(...ring('projectiles_shot_chime', x, y + 2, ult ? 8 : 4, 6 + easeOut(k) * (ult ? 34 : 22), 7, 0, fade));
      break;
    }
    case 'hiraya':
      if (!ult) {
        // Lambat: leans into the throw, the net opens as it flies to where it lands
        look.rotate = 15 * bump * facing;
        look.dx = ax * 3 * bump;
        const t = easeOut(Math.min(1, k * 1.3));
        look.ghosts.push({ key: 'projectiles_shot_net', x: x + ax * 70 * t, y: y + ay * 70 * t - Math.sin(t * Math.PI) * 14, size: 8 + t * 22, opacity: fade, rotate: k * 180 });
      } else {
        // Habagat: turns with the monsoon, dust whipping around her
        look.rotate = 540 * easeOut(k) * facing;
        look.ghosts.push(...ring(`fx_dust_${Math.floor(time * 10) % 3}`, x, y + 4, 4, 12 + 10 * k, 10, time * 9, fade));
      }
      break;
    case 'lamang':
      if (!ult) {
        // Asong Puti: drops low and whistles for the dog
        look.sy = 1 - 0.12 * bump;
        look.dy = 2 * bump;
        look.pose = 'idle_0';
        look.ghosts.push({ key: `fx_sparkle_${Math.floor(time * 10) % 2}`, x: x + facing * 6, y: y - 6, size: 6, opacity: fade });
      } else {
        // Muling Buhay: the rooster crows and he stands tall in its gold
        look.dy = -5 * bump;
        look.sx = look.sy = 1 + 0.12 * bump;
        look.ghosts.push(...ring(`fx_sparkle_${Math.floor(time * 8) % 2}`, x, y - 2, 6, 10 + 6 * k, 7, -time * 4, fade));
        look.ghosts.push({ key: 'ui_star', x, y: y - 20 - 4 * k, size: 10 * backOut(Math.min(1, k * 2)), opacity: fade });
      }
      break;
    case 'urduja':
      if (!ult) {
        // Sigaw ng Hukbo: barong raised high, she grows with the shout
        look.sx = look.sy = 1 + 0.15 * backOut(Math.min(1, k * 2)) * fade;
        look.dy = -3 * bump;
        look.ghosts.push({ key: 'fx_ring_rally', x, y: y + 3, size: 12 + easeOut(k) * 40, opacity: fade * 0.8 });
      } else {
        // Unos ng Talim: three turns into the storm of blades
        look.rotate = 1080 * easeOut(k) * facing;
      }
      break;
  }
  return look;
}

/** Afterimages behind a dashing hero, nearest first. */
export function dashTrail(h: Hero): Ghost[] {
  const k = Math.min(1, ((DODGE_TIME - h.dash) / DODGE_TIME) * 2);
  return [1, 2, 3].map((i) => ({
    key: `heroes_${h.def.id}_walk_${i % 4}`,
    x: h.x - h.dashDx * i * 7 * k,
    y: h.y - h.dashDy * i * 7 * k,
    size: 16,
    opacity: 0.45 - i * 0.12,
  }));
}
