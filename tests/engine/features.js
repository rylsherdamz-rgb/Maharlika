// Headless checks for the voyage features: weapons, chests and loot, caves, difficulty,
// pathing on every map, and the two legends' powers. Run with `npm run test:engine`.
const assert = require('node:assert/strict');
const E = require('../../.sim/game/engine.js');
const { defaultLoadout, HEROES, WEAPONS, DIFFICULTIES } = require('../../.sim/game/data.js');
const rooms = require('../../.sim/game/rooms.json');

const idle = () => ({ mx: 0, my: 0, attack: false, skill: false, dodge: false, ult: false });
let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
}

/** A voyage already landed on its first island with nothing alive on it. */
function island(hero = 'kidlat', difficulty = 1) {
  const g = E.newGame([defaultLoadout(hero)], { mode: 'voyage' }, difficulty);
  g.dialog = null;
  g.heroes[0].x = g.boat.x;
  g.heroes[0].y = g.boat.y;
  E.update(g, [idle()], 1 / 60); // sail
  g.enemies = [];
  g.banner = null;
  return g;
}

/** Clear the island: the last wave is done, so the chest, dambana and boat appear. */
function clear(g) {
  g.enemies = [];
  g.wave = g.waves;
  E.update(g, [idle()], 1 / 60);
}

function creature(g, type, dx = 40, hp = 30) {
  const h = g.heroes[0];
  const e = E.spawnEnemy(g, type, h.x + dx, h.y);
  e.spawn = 0;
  e.hp = e.maxHp = hp;
  return e;
}

test('every weapon in the armory can banish a creature', () => {
  for (const w of Object.keys(WEAPONS)) {
    let wins = 0;
    for (let trial = 0; trial < 4; trial++) {
      const g = island();
      const h = g.heroes[0];
      h.weapon = w;
      h.hp = h.maxHp = 99;
      g.wave = g.waves = 99;
      const e = creature(g, 'duwende', WEAPONS[w].melee ? 18 : 60, 12);
      for (let t = 0; t < 15 && g.enemies.includes(e); t += 1 / 60) {
        const d = Math.hypot(e.x - h.x, e.y - h.y) || 1;
        const want = WEAPONS[w].melee ? (d > 14 ? 1 : 0) : 0;
        E.update(g, [{ ...idle(), mx: ((e.x - h.x) / d) * want, my: ((e.y - h.y) / d) * want, attack: true }], 1 / 60);
        assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y), `${w}: creature position went bad`);
      }
      if (!g.enemies.includes(e)) wins++;
    }
    assert.ok(wins >= 3, `${w} banished only ${wins}/4 duwende`);
  }
});

test('a cleared voyage island has a kaban, and opening it drops loot', () => {
  const g = island();
  clear(g);
  assert.ok(g.chest && !g.chest.open, 'no chest on a cleared island');
  assert.ok(g.boat && g.shrine, 'no boat or dambana');
  const h = g.heroes[0];
  h.x = g.chest.x;
  h.y = g.chest.y;
  E.update(g, [idle()], 1 / 60);
  assert.ok(g.chest.open, 'the chest did not open');
  assert.ok(g.pickups.some((p) => p.kind === 'weapon' || p.kind === 'whetstone'), 'no weapon or whetstone in the chest');
});

test('walking onto a weapon swaps it and leaves the old one, which cannot be grabbed straight back', () => {
  const g = island();
  const h = g.heroes[0];
  g.wave = g.waves = 99;
  g.pickups.push({ id: 5000, kind: 'weapon', x: h.x, y: h.y, t: 0, weapon: 'lambat', armed: true });
  E.update(g, [idle()], 1 / 60);
  assert.equal(h.weapon, 'lambat');
  const left = g.pickups.find((p) => p.kind === 'weapon');
  assert.equal(left.weapon, 'kampilan');
  assert.equal(left.armed, false);
  E.update(g, [idle()], 1 / 60);
  assert.equal(h.weapon, 'lambat', 'swapped straight back while standing on it');
});

test('whetstones sharpen up to +5, then pay out barya', () => {
  const g = island();
  const h = g.heroes[0];
  g.wave = g.waves = 99;
  for (let i = 0; i < 6; i++) {
    g.pickups.push({ id: 6000 + i, kind: 'whetstone', x: h.x, y: h.y, t: 0, armed: true });
    E.update(g, [idle()], 1 / 60);
  }
  assert.equal(h.weaponLv, 5);
  assert.ok(g.coins >= 10);
  const e = creature(g, 'kapre', 200, 1000);
  E.damageEnemy(g, e, 10, h);
  assert.ok(1000 - e.hp >= 10 * 2 - 0.01, 'a +5 weapon should hit for double');
});

test('a cave: three chambers down, a guardian with the great kaban, and back to the island', () => {
  const g = island();
  g.caveStages = [g.stage];
  clear(g);
  assert.ok(g.caveDoor, 'no cave entrance');
  const h = g.heroes[0];
  const surface = g.room;
  h.x = g.caveDoor.x;
  h.y = g.caveDoor.y;
  E.update(g, [idle()], 1 / 60);
  assert.equal(g.cave?.depth, 1);
  assert.match(g.room, /^yungib_/);
  for (let depth = 1; depth <= E.CAVE_DEPTH; depth++) {
    assert.equal(g.cave.depth, depth);
    if (depth === E.CAVE_DEPTH) {
      const guardian = g.enemies.find((e) => e.elite);
      assert.ok(guardian, 'no guardian in the last chamber');
      E.damageEnemy(g, guardian, 1e6, h);
      assert.ok(g.chest?.big, 'the guardian left no great kaban');
    }
    clear(g);
    assert.ok(g.exit, `no way on at depth ${depth}`);
    h.x = g.exit.x;
    h.y = g.exit.y;
    E.update(g, [idle()], 1 / 60);
  }
  assert.equal(g.cave, null);
  assert.equal(g.room, surface);
  assert.equal(g.caves, 1);
  assert.ok(g.boat, 'the boat is gone after the cave');
});

test('difficulty scales creature health and shot speed', () => {
  const easy = island('kidlat', 0);
  const hard = island('kidlat', 2);
  const a = E.spawnEnemy(easy, 'kapre', 100, 100);
  const b = E.spawnEnemy(hard, 'kapre', 100, 100);
  assert.ok(b.maxHp > a.maxHp * 1.6, `Mahirap ${b.maxHp} vs Madali ${a.maxHp}`);
  const sa = E.shoot(easy, 0, 0, 0, 100, 1, false, 'shot_enemy');
  const sb = E.shoot(hard, 0, 0, 0, 100, 1, false, 'shot_enemy');
  assert.ok(sb.vx > sa.vx);
  const campaign = E.newGame([defaultLoadout('kidlat')], { mode: 'campaign', level: '1-1' }, 2);
  assert.equal(campaign.diff.id, 1, 'the campaign keeps its own tuning');
  assert.equal(DIFFICULTIES.length, 3);
});

test('voyages visit Sulu and Ifugao some of the time', () => {
  const seen = new Set();
  for (let i = 0; i < 60; i++) for (const s of E.buildRoute({ mode: 'voyage' })) seen.add(s.room.replace(/_[ab]$/, ''));
  for (const theme of ['pulo1', 'pulo2', 'sulu', 'pulo3', 'ifugao', 'pulo4']) assert.ok(seen.has(theme), `${theme} never visited`);
  for (const r of seen) if (r !== 'port' && r !== 'shore') assert.ok(rooms.rooms[`${r}_a`], `no map for ${r}`);
});

test('creatures reach a hero on every map (no one stuck on water or a corner)', () => {
  // walkers and fliers that close in (kapre and tikbalang keep their distance on purpose)
  for (const type of ['duwende', 'manananggal']) {
    for (const room of Object.keys(rooms.rooms)) {
      for (let i = 0; i < 2; i++) {
        const g = island();
        g.npc = null;
        g.room = room;
        g.grid = rooms.rooms[room].grid;
        g.wave = g.waves = 99;
        g.boat = g.shrine = g.chest = g.caveDoor = null;
        const h = g.heroes[0];
        h.hp = h.maxHp = 999;
        h.x = 2.5 * E.TILE;
        h.y = 7.5 * E.TILE;
        g.enemies = [];
        const p = E.randomFloor(g, 120);
        const e = creature(g, type, 0, 999);
        e.x = p.x;
        e.y = p.y;
        let reached = false;
        for (let t = 0; t < 25 && !reached; t += 1 / 30) {
          e.cd = 99;
          h.invuln = 1;
          E.update(g, [idle()], 1 / 30);
          reached = Math.hypot(e.x - h.x, e.y - h.y) < 18;
        }
        assert.ok(reached, `${room}: a ${type} from tile ${Math.round(p.x / 16)},${Math.round(p.y / 16)} never reached the hero`);
      }
    }
  }
});

test("Lam-ang's dog bites and his rooster raises him once", () => {
  const g = island('lamang');
  const h = g.heroes[0];
  g.wave = g.waves = 99;
  const e = creature(g, 'kapre', 60, 200);
  h.light = 100;
  E.update(g, [{ ...idle(), skill: true }], 1 / 60);
  assert.ok(h.dog, 'no dog');
  for (let t = 0; t < 3; t += 1 / 60) {
    e.cd = 99;
    h.invuln = 1;
    E.update(g, [idle()], 1 / 60);
  }
  assert.ok(e.hp < 200, 'the dog never bit');
  h.ult = 100;
  E.update(g, [{ ...idle(), ult: true }], 1 / 60);
  assert.ok(h.rise > 0);
  h.invuln = 0;
  h.dash = 0;
  E.hurtHero(g, h, 999);
  assert.equal(h.down, false, 'Lam-ang fell despite the rooster');
  assert.equal(h.hp, h.maxHp);
});

test("Urduja's war cry strengthens the crew; her blade storm cuts all around", () => {
  const g = island('urduja');
  const h = g.heroes[0];
  g.wave = g.waves = 99;
  h.light = 100;
  E.update(g, [{ ...idle(), skill: true }], 1 / 60);
  assert.ok(h.rally > 0);
  const e = creature(g, 'kapre', 200, 1000);
  E.damageEnemy(g, e, 10, h);
  assert.ok(1000 - e.hp >= 13.9, 'the war cry did not add damage');
  const a = creature(g, 'duwende', 20, 500);
  const b = creature(g, 'duwende', -20, 500);
  h.ult = 100;
  E.update(g, [{ ...idle(), ult: true }], 1 / 60);
  for (let t = 0; t < 1; t += 1 / 60) E.update(g, [idle()], 1 / 60);
  assert.ok(a.hp < 500 && b.hp < 500, 'the storm did not reach both sides');
});

test('every hero has a skill and an ultimate that run without error', () => {
  for (const def of HEROES) {
    const g = island(def.id);
    const h = g.heroes[0];
    g.wave = g.waves = 99;
    creature(g, 'duwende', 40);
    h.light = 100;
    h.ult = 100;
    E.update(g, [{ ...idle(), skill: true, ult: true }], 1 / 60);
    for (let t = 0; t < 4; t += 1 / 60) E.update(g, [idle()], 1 / 60);
    assert.ok(Number.isFinite(h.x) && Number.isFinite(h.y), `${def.id} ended somewhere strange`);
  }
});

test('levels (antas) rise as the crew banishes creatures', () => {
  const g = island();
  const h = g.heroes[0];
  g.wave = g.waves = 99;
  const hp = h.maxHp;
  for (let i = 0; i < 10; i++) E.damageEnemy(g, creature(g, 'kapre', 200, 40), 1e6, h);
  assert.ok(h.lv > 1, 'no level gained');
  assert.ok(h.maxHp > hp);
});

console.log(`${passed} passed`);
