import roomData from './rooms.json';

/**
 * The size of an island and a few small helpers, shared by the engine and the great spirits
 * (bosses.ts). They live here so the two can use them without importing each other.
 */
export const TILE = roomData.tile;
export const ROOM_W = roomData.width * TILE;
export const ROOM_H = roomData.height * TILE;
export const CENTER = { x: 11.5 * TILE, y: 7.5 * TILE };

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);
export const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
