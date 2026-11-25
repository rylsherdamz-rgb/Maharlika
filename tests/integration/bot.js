// A simple player for whole-run tests: it walks the map by breadth-first search over floor tiles,
// fights the nearest creature (auto-aim does the aiming), rings the agung when the Bakunawa
// raises the moon, breaks the Mambabarang's tubes while they guard him, picks the first blessing,
// opens the kaban, and boards the balangay.
const { sim } = require('./harness');
const E = sim('game/engine.js');
const Bosses = sim('game/bosses.js');
const { WEAPONS } = sim('game/data.js');

const HW = 5; // a hero's half-width, as the engine moves them
const DT = 1 / 30;

function tileOf(g, x, y) {
  return [Math.floor(x / E.TILE), Math.floor((y + 3) / E.TILE)];
}

/** Steps from every floor tile to the floor tile nearest the goal. */
function field(g, gx, gy) {
  const H = g.grid.length;
  const W = g.grid[0].length;
  let [tx, ty] = tileOf(g, gx, gy);
  if (g.grid[ty]?.[tx] !== 0) {
    // the goal is in the sea or on a rock: aim for the closest floor beside it
    let best = Infinity;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (g.grid[y][x] === 0) {
          const d = (x - tx) ** 2 + (y - ty) ** 2;
          if (d < best) [best, tx, ty] = [d, x, y];
        }
  }
  const f = new Array(W * H).fill(Infinity);
  const q = [ty * W + tx];
  f[q[0]] = 0;
  for (let i = 0; i < q.length; i++) {
    const c = q[i];
    const cx = c % W;
    const cy = (c - cx) / W;
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + ox;
      const ny = cy + oy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || g.grid[ny][nx] !== 0) continue;
      const n = ny * W + nx;
      if (f[n] !== Infinity) continue;
      f[n] = f[c] + 1;
      q.push(n);
    }
  }
  return { f, W };
}

function clearLine(g, ax, ay, bx, by) {
  const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 4);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (!E.boxFree(g, ax + (bx - ax) * t, ay + (by - ay) * t, HW)) return false;
  }
  return true;
}

/** True when a shot could fly from a to b (it crosses floor and water, not rocks or trees). */
function sight(g, ax, ay, bx, by) {
  const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 6);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const v = g.grid[Math.floor((ay + (by - ay) * t) / E.TILE)]?.[Math.floor((ax + (bx - ax) * t) / E.TILE)];
    if (v !== 0 && v !== 4) return false;
  }
  return true;
}

function toward(h, x, y) {
  const d = Math.hypot(x - h.x, y - h.y) || 1;
  return [(x - h.x) / d, (y - h.y) / d];
}

/** A unit direction from the hero toward (x, y), around rocks and water. */
function steer(g, h, x, y) {
  if (clearLine(g, h.x, h.y, x, y)) return toward(h, x, y);
  const { f, W } = field(g, x, y);
  const [hx, hy] = tileOf(g, h.x, h.y);
  let best = f[hy * W + hx];
  let to = null;
  for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const v = f[(hy + oy) * W + hx + ox];
    if (v !== undefined && v < best) [best, to] = [v, [hx + ox, hy + oy]];
  }
  if (!to) return toward(h, x, y);
  return toward(h, (to[0] + 0.5) * E.TILE, (to[1] + 0.5) * E.TILE - 3);
}

const nearest = (h, list) => list.slice().sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];

/** What the bot wants this frame: a place to stand, and how close is close enough. */
function goal(g, h, mem) {
  // phase three of the Bakunawa: all three agung must sound together
  // (once it is deafened, strike it while it reels rather than ring them again)
  const quiet = g.gongs.filter((x) => x.rung < 1.5);
  if (quiet.length && g.enemies.some((e) => e.type === 'bakunawa' && e.hp > 0 && e.boss.mode !== 'stun')) {
    const gong = nearest(h, quiet);
    return { x: gong.x, y: gong.y + 8, near: 10 };
  }
  // the Mambabarang's beetles guard him while a bamboo tube stands: break those first
  const guarded = g.enemies.find((e) => e.lb && e.hp > 0 && Bosses.landBossGuard(e) < 1);
  if (guarded) {
    const tube = nearest(h, guarded.lb.props.filter((p) => p.hp > 0));
    const clear = !WEAPONS[h.weapon].melee && sight(g, h.x, h.y + 2, tube.x, tube.y - 4);
    return { x: tube.x, y: tube.y, near: clear ? 45 : 10 };
  }
  const foes = g.enemies.filter((e) => e.hp > 0 && E.present(e) && !(e.boss && E.bossHidden(e.boss)));
  if (foes.length) {
    const e = nearest(h, foes);
    // an archer stands off only while its shots land; when they keep striking a rock's corner
    // (no harm done for two seconds), it closes in like a blade would
    if (mem.target !== e.id || e.hp < mem.targetHp) [mem.target, mem.targetHp, mem.since] = [e.id, e.hp, g.time];
    const landing = g.time - mem.since < 2 && sight(g, h.x, h.y + 2, e.x, e.y);
    return { x: e.x, y: e.y, near: WEAPONS[h.weapon].melee || !landing ? 12 : 55 };
  }
  if (g.enemies.length) return { x: E.CENTER.x, y: E.CENTER.y, near: 30 }; // wait for it to surface
  if (g.chest && !g.chest.open) return { x: g.chest.x, y: g.chest.y, near: 4 };
  if (g.exit) return { x: g.exit.x, y: g.exit.y, near: 2 };
  if (g.shrine && !h.shrineUsed) return { x: g.shrine.x, y: g.shrine.y, near: 4 };
  if (g.caveDoor && mem.caves) return { x: g.caveDoor.x, y: g.caveDoor.y, near: 2 };
  if (g.boat) return { x: g.boat.x, y: g.boat.y, near: 2 };
  return null;
}

/**
 * Play `g` until it ends or `limit` seconds of game time pass. `sturdy` keeps the crew alive, so
 * the run tests the flow of the game rather than the bot's skill.
 * Returns { result, seconds, stuck } where `stuck` describes the stage if time ran out.
 */
function play(g, { limit = 900, sturdy = true, caves = false, onFrame } = {}) {
  const mems = g.heroes.map(() => ({ caves, last: null, still: 0, wiggle: 0, wx: 0, wy: 0, target: -1, targetHp: 0, since: 0 }));
  let t = 0;
  for (; t < limit && !g.result; t += DT) {
    if (g.dialog) E.skipDialog(g);
    const inputs = g.heroes.map((h, i) => {
      const mem = mems[i];
      if (h.choice) E.chooseBoon(g, h.slot, h.choice[0]);
      if (sturdy) h.hp = h.maxHp;
      if (h.down) return { mx: 0, my: 0, attack: false, skill: false, dodge: false, ult: false };
      const want = goal(g, h, mem);
      let mx = 0;
      let my = 0;
      if (want && Math.hypot(want.x - h.x, want.y - h.y) > want.near) [mx, my] = steer(g, h, want.x, want.y);
      // nudge free of corners the tile search cannot see (a body wider than its tile)
      if (mem.wiggle > 0) {
        mem.wiggle -= DT;
        [mx, my] = [mem.wx, mem.wy];
      } else if ((mx || my) && !g.travel) {
        const moved = mem.last ? Math.hypot(h.x - mem.last.x, h.y - mem.last.y) : 1;
        mem.still = moved < 0.05 ? mem.still + DT : 0;
        if (mem.still > 0.6) {
          const a = Math.random() * Math.PI * 2;
          [mem.wx, mem.wy, mem.wiggle, mem.still] = [Math.cos(a), Math.sin(a), 0.3, 0];
        }
      }
      mem.last = { x: h.x, y: h.y };
      return { mx, my, attack: true, skill: Math.random() < 0.02, dodge: false, ult: Math.random() < 0.02 };
    });
    E.update(g, inputs, DT);
    onFrame?.(g, t);
  }
  const stop = g.route[g.stage];
  return {
    result: g.result,
    seconds: t,
    stuck: g.result ? null : `${stop.label} (${stop.kind}, stage ${g.stage + 1}/${g.route.length}): ${g.enemies.length} creatures left, wave ${g.wave}/${g.waves}, objective "${E.objective(g)}"`,
  };
}

/** Everything a frame of play must keep true. */
function sane(g) {
  const bad = (o, what) => {
    if (!Number.isFinite(o.x) || !Number.isFinite(o.y)) throw new Error(`${what} has a bad position (${o.x}, ${o.y}) in ${g.room}`);
  };
  for (const h of g.heroes) {
    bad(h, `hero ${h.def.id}`);
    if (h.x < 0 || h.y < 0 || h.x > E.ROOM_W || h.y > E.ROOM_H) throw new Error(`hero ${h.def.id} left the map at (${h.x}, ${h.y}) in ${g.room}`);
  }
  for (const e of g.enemies) bad(e, `creature ${e.type}`);
  for (const b of g.bullets) bad(b, 'a shot');
  for (const p of g.pickups) bad(p, `pickup ${p.kind}`);
  if (!Number.isFinite(g.coins) || g.coins < 0) throw new Error(`barya went bad: ${g.coins}`);
}

module.exports = { play, sane, DT };
