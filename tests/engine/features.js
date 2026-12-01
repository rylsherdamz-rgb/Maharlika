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

/** Step onto the boat (or a cave mouth) and ride the trip through to the other side. */
function go(g) {
  E.update(g, [idle()], 1 / 60);
  for (let i = 0; g.travel && i < 600; i++) E.update(g, [idle()], 1 / 60);
}

/** A voyage already landed on its first island with nothing alive on it. */
function island(hero = 'kidlat', difficulty = 1) {
  const g = E.newGame([defaultLoadout(hero)], { mode: 'voyage' }, difficulty);
  g.dialog = null;
  g.heroes[0].x = g.boat.x;
  g.heroes[0].y = g.boat.y;
  go(g); // sail
  g.enemies = [];
  g.banner = null;
  return g;
}

/** Clear the island: the last wave is done, so the chest, dambana and boat appear. */
function clear(g) {
  g.enemies = [];
  g.wave = g.waves;
  g.hitstop = 0; // the freeze after a last kill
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
  go(g);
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
    go(g);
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
  for (const type of ['duwende', 'manananggal', 'wakwak', 'amomongo']) {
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
  for (let i = 0; i < 20 && !(h.rise > 0); i++) E.update(g, [idle()], 1 / 60); // past any hit-stop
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
  // a critical blow above freezes the world for a moment, and a one-frame press would be lost
  // in the freeze (the game screen holds a press until the engine takes it; this test does not)
  g.hitstop = 0;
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

test('kills chain into a combo that pays more, and a hit breaks it', () => {
  const g = island();
  const h = g.heroes[0];
  g.wave = g.waves = 99;
  for (let i = 0; i < 12; i++) E.damageEnemy(g, creature(g, 'duwende', 200, 5), 1e6, h);
  assert.equal(g.combo.n, 12);
  assert.equal(E.comboTier(g.combo.n), 2);
  assert.ok(g.hitstop > 0, 'a kill should hold the world for a heartbeat');
  h.invuln = 0;
  E.hurtHero(g, h, 1);
  assert.equal(g.combo.n, 0, 'a hit should break the chain');
  assert.equal(g.combo.best, 12);
  E.damageEnemy(g, creature(g, 'duwende', 200, 5), 1e6, h);
  for (let t = 0; t < E.COMBO_TIME + 0.5; t += 1 / 60) E.update(g, [idle()], 1 / 60);
  assert.equal(g.combo.n, 0, 'the chain should lapse when the timer runs out');
});

test('a blow slipped mid-roll is a perfect dodge (sakto), once per roll', () => {
  const g = island();
  const h = g.heroes[0];
  g.wave = g.waves = 99;
  const hp = h.hp;
  E.update(g, [{ ...idle(), mx: 1, dodge: true }], 1 / 60);
  assert.ok(h.dash > 0);
  E.hurtHero(g, h, 1);
  assert.equal(h.hp, hp, 'the roll should slip the blow');
  assert.ok(h.sakto && g.slowmo > 0 && h.light > 0 && h.dodgeCd === 0);
  const slow = g.slowmo;
  E.hurtHero(g, h, 1);
  assert.equal(g.slowmo, slow, 'only the first blow of a roll counts');
});

test('a wave cleared without a hit pays the malinis bonus', () => {
  const g = island();
  const coins = g.pickups.filter((p) => p.kind === 'coin').length;
  g.enemies = [];
  g.wave = 1;
  g.waves = 2;
  g.waveHurts = g.hurts;
  E.update(g, [idle()], 1 / 60);
  assert.ok(g.pickups.filter((p) => p.kind === 'coin').length > coins, 'no bonus coins');
  assert.equal(g.wave, 1, 'a breather comes before the next wave');
  assert.ok(g.breather > 0);
  for (let t = 0; t < E.BREATHER + 0.1; t += 1 / 60) E.update(g, [idle()], 1 / 60);
  assert.equal(g.wave, 2, 'the next wave should follow the breather');
  assert.equal(g.pickups.filter((p) => p.kind === 'coin').length, 0, 'the breather should pull the coins in');
});

test('a dodge pressed a moment early still fires (input buffer)', () => {
  const g = island();
  const h = g.heroes[0];
  g.wave = g.waves = 99;
  h.dodgeCd = 0.05;
  E.update(g, [{ ...idle(), mx: 1, dodge: true }], 1 / 60);
  assert.equal(h.dash, 0, 'still cooling down');
  for (let t = 0; t < 0.1; t += 1 / 60) E.update(g, [{ ...idle(), mx: 1 }], 1 / 60);
  assert.ok(h.dash > 0 || h.dodgeCd > 0.5, 'the early press was lost');
  const g2 = island();
  const h2 = g2.heroes[0];
  g2.wave = g2.waves = 99;
  h2.dodgeCd = 0.5;
  E.update(g2, [{ ...idle(), dodge: true }], 1 / 60);
  for (let t = 0; t < 0.6; t += 1 / 60) E.update(g2, [idle()], 1 / 60);
  assert.equal(h2.dash, 0, 'a stale press should expire, not fire late');
});

/** Like island(), with vows sworn. */
function sworn(vows, difficulty = 1) {
  const g = E.newGame([defaultLoadout('kidlat')], { mode: 'voyage' }, difficulty, vows);
  g.dialog = null;
  g.heroes[0].x = g.boat.x;
  g.heroes[0].y = g.boat.y;
  go(g);
  g.enemies = [];
  g.banner = null;
  return g;
}

test('Mahirap and the vow of blood make every blow hit harder', () => {
  const lost = (g) => {
    const h = g.heroes[0];
    h.armor = 0;
    h.hp = 10;
    E.hurtHero(g, h, 1);
    return 10 - h.hp;
  };
  assert.equal(lost(sworn([])), 1);
  assert.equal(lost(sworn([], 2)), 2);
  assert.equal(lost(sworn(['dugo'], 2)), 3);
});

test('vows are left behind in the campaign', () => {
  const g = E.newGame([defaultLoadout('kidlat')], { mode: 'campaign', level: '1-1' }, 1, ['dugo', 'gutom']);
  assert.deepEqual(g.vows, []);
});

test('lamon ng buwan: the moon wanes while creatures stand, and they grow wild', () => {
  const g = sworn([]);
  const h = g.heroes[0];
  h.hp = h.maxHp = 999;
  g.wave = g.waves = 99;
  const e = creature(g, 'duwende', 120, 999);
  e.stun = 9999;
  for (let t = 0; t < E.LAMON_STEP + 0.5; t += 1 / 30) E.update(g, [idle()], 1 / 30);
  assert.equal(g.galit, 1, 'one stack of fury after a step');
  for (let t = 0; t < E.LAMON_STEP * 4; t += 1 / 30) E.update(g, [idle()], 1 / 30);
  assert.equal(g.galit, E.LAMON_MAX, 'fury is capped');
  const fast = sworn(['lamon']);
  fast.wave = fast.waves = 99;
  creature(fast, 'duwende', 120, 999).stun = 9999;
  for (let t = 0; t < E.LAMON_STEP / 2 + 0.5; t += 1 / 30) E.update(fast, [idle()], 1 / 30);
  assert.equal(fast.galit, 1, 'the hungry serpent eats twice as fast');
});

test('creatures under fury cover more ground', () => {
  const run = (galit) => {
    const g = sworn([]);
    g.wave = g.waves = 99;
    g.heroes[0].hp = 999;
    const e = creature(g, 'manananggal', 150, 999);
    g.galit = galit;
    g.lamon = galit * E.LAMON_STEP;
    // the ground walked, step by step: a rock in the way on one random island must not decide it
    let walked = 0;
    for (let i = 0; i < 30; i++) {
      const [x, y] = [e.x, e.y];
      E.update(g, [idle()], 1 / 60);
      walked += Math.hypot(e.x - x, e.y - y);
    }
    return walked;
  };
  const over = (galit) => Array.from({ length: 8 }, () => run(galit)).reduce((a, b) => a + b, 0);
  assert.ok(over(3) > over(0) * 1.3, 'fury should speed the creature');
});

test('the vow of hunger turns herbs into fireflies; the vow of no fence holds the amulets', () => {
  const g = sworn(['gutom', 'bakod']);
  g.wave = g.waves = 99;
  for (let i = 0; i < 40; i++) {
    const e = creature(g, 'duwende', 200, 1);
    E.damageEnemy(g, e, 99, g.heroes[0]);
  }
  assert.equal(g.pickups.filter((p) => p.kind === 'potion_health').length, 0);
  const h = g.heroes[0];
  creature(g, 'duwende', 200, 999).stun = 9999;
  h.armor = 0;
  h.sinceHit = 99;
  for (let t = 0; t < 6; t += 1 / 30) E.update(g, [idle()], 1 / 30);
  assert.equal(h.armor, 0, 'amulets should wait for a clear island');
  g.enemies = [];
  g.wave = 0;
  g.waves = 0;
  for (let t = 0; t < 3; t += 1 / 30) E.update(g, [idle()], 1 / 30);
  assert.ok(h.armor > 0, 'amulets recharge once the island is clear');
});

test('campaign levels cross islands on the way; the last one ends in a boat home', () => {
  const { LEVELS } = require('../../.sim/game/campaign.js');
  for (const lv of LEVELS) {
    const route = E.buildRoute({ mode: 'campaign', level: lv.id });
    assert.equal(route.length, lv.islands, `${lv.id}: wrong number of islands`);
    assert.equal(route[route.length - 1].room, lv.room, `${lv.id}: its own island should come last`);
    assert.equal(new Set(route.map((r) => r.room)).size, route.length, `${lv.id}: an island repeats`);
    for (const st of route) assert.ok(rooms.rooms[st.room], `${lv.id}: no map ${st.room}`);
  }
  const g = E.newGame([defaultLoadout('kidlat')], { mode: 'campaign', level: '1-1' });
  g.dialog = null;
  assert.equal(g.route.length, 2);
  clear(g);
  assert.ok(g.boat && !g.home, 'the first island should send the crew on');
  assert.equal(g.result, null);
  g.heroes[0].x = g.boat.x;
  g.heroes[0].y = g.boat.y;
  E.update(g, [idle()], 1 / 60);
  assert.equal(g.travel?.kind, 'sail', 'boarding should set sail, not jump');
  assert.equal(g.stage, 0, 'still on the first island while the boat leaves');
  go(g);
  assert.equal(g.stage, 1, 'landed on the next island');
  assert.ok(g.arrive > 0, 'the new island fades in');
  clear(g);
  assert.equal(g.result, null, 'the last island no longer ends the level on the spot');
  assert.ok(g.boat && g.home && g.chest, 'a kaban and the boat home');
  g.heroes[0].x = g.boat.x;
  g.heroes[0].y = g.boat.y;
  go(g);
  assert.equal(g.result, 'victory');
});

test('every voyage island theme comes up, Bohol, Taal and Palawan among them', () => {
  const themes = new Set();
  for (let i = 0; i < 400; i++) E.newGame([defaultLoadout('kidlat')]).route.forEach((r) => themes.add(E.themeOf(r.room)));
  for (const t of ['pulo1', 'bohol', 'pulo2', 'sulu', 'pulo3', 'ifugao', 'taal', 'pulo4', 'palawan']) assert.ok(themes.has(t), `missing ${t}`);
});

test('critical hits land about one blow in ten, at double damage, with a big number', () => {
  const g = island();
  let crits = 0;
  const N = 3000;
  for (let i = 0; i < N; i++) {
    g.enemies = [];
    E.spawnEnemy(g, 'kapre', g.heroes[0].x + 30, g.heroes[0].y);
    const e = g.enemies[0];
    e.hp = e.maxHp = 1e6;
    g.texts = [];
    E.damageEnemy(g, e, 4, g.heroes[0]);
    if (g.texts.some((t) => t.big)) crits++;
  }
  assert.ok(crits > N * 0.06 && crits < N * 0.14, `crit share ${crits / N}`);
});

test('a cave guardian drops its mutya, and a second copy turns into barya', () => {
  const g = island();
  const before = g.heroes[0].mods.speed;
  E.spawnEnemy(g, 'tikbalang', g.heroes[0].x + 30, g.heroes[0].y, true);
  g.cave = { depth: 3, surface: { room: g.room, grid: g.grid, chest: null, shrine: null, boat: null, door: { x: 0, y: 0 } } };
  const e = g.enemies.at(-1);
  E.damageEnemy(g, e, 1e6, g.heroes[0]);
  assert.deepEqual(g.relics, ['buhok_tikbalang']);
  assert.ok(g.heroes[0].mods.speed > before * 1.15, 'the golden hair makes the crew faster');
  const coins = g.pickups.filter((p) => p.kind === 'coin').length;
  E.applyRelic(g, 'buhok_tikbalang', 100, 100);
  assert.equal(g.relics.length, 1);
  assert.ok(g.pickups.filter((p) => p.kind === 'coin').length >= coins + 10);
});

test("the kapre's stone heals the crew on every new island", () => {
  const g = island();
  E.applyRelic(g, 'mutya_kapre', 0, 0);
  g.heroes[0].hp = 1;
  clear(g);
  g.heroes[0].x = g.boat.x;
  g.heroes[0].y = g.boat.y;
  go(g);
  assert.ok(g.heroes[0].hp >= 2);
});

test('great creatures arrive with a title card', () => {
  const g = E.newGame([defaultLoadout('kidlat')], { mode: 'bossrush' });
  assert.ok(g.titleCard && g.titleCard.name, 'a card for the first great spirit');
});

test('a local greets the crew on a voyage island and thanks them after', () => {
  const g = E.newGame([defaultLoadout('liksi')], { mode: 'voyage' }, 1, [], { scenes: true });
  g.dialog = null;
  g.heroes[0].x = g.boat.x;
  g.heroes[0].y = g.boat.y;
  go(g);
  assert.ok(g.dialog && g.dialog.lines.length >= 3, 'the landing scene plays');
  assert.equal(g.dialog.lines.at(-1).speaker, 'LIKSI', 'the hero answers');
  g.dialog = null;
  clear(g);
  assert.ok(g.npc && g.npc.name !== 'HALIYA' && g.npc.sprite.startsWith('npc_'), 'the local comes out once it is safe');
});

test("Aling Nena's stall: buying spends barya, and being short says so", () => {
  const g = island();
  clear(g); // stage 1: no stall
  assert.equal(g.shop, null);
  g.heroes[0].x = g.boat.x;
  g.heroes[0].y = g.boat.y;
  go(g);
  g.dialog = null;
  clear(g); // stage 2: her stall is open
  assert.ok(g.shop && g.shop.items.length === 3, 'three things on the mat');
  assert.equal(g.shop.items[0].kind, 'herb');
  const spots = [g.boat, g.shrine, g.chest, ...g.shop.items];
  for (const a of g.shop.items) for (const b of spots) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 16, 'nothing overlaps on the mat');
  const herb = g.shop.items[0];
  g.coins = 0;
  g.heroes[0].x = herb.x;
  g.heroes[0].y = herb.y;
  E.update(g, [idle()], 1 / 60);
  assert.ok(!herb.sold && g.texts.some((t) => t.text === 'KULANG ANG BARYA'));
  g.coins = 500;
  g.heroes[0].hp = 1;
  E.update(g, [idle()], 1 / 60);
  assert.ok(herb.sold && g.coins === 500 - herb.price && g.heroes[0].hp === 4);
});

test("Haliya's greeting opens the voyage at the docks", () => {
  const T = require('../../.sim/game/tales.js');
  const first = T.haliyaGreeting(T.NEW_MEMORY, ['kidlat']);
  assert.equal(first.remark, 'first');
  const later = T.haliyaGreeting({ ...T.NEW_MEMORY, runs: 3, deaths: 1, lastReached: 'SIQUIJOR', seen: ['first'] }, ['kidlat']);
  assert.match(later.lines[0].text, /SIQUIJOR/);
  const g = E.newGame([defaultLoadout('kidlat')], { mode: 'voyage' }, 1, [], { greeting: first.lines });
  assert.equal(g.dialog.lines[0].speaker, 'HALIYA');
});

test('the objective line says what to do next', () => {
  const g = island();
  E.spawnEnemy(g, 'duwende', 100, 100);
  assert.match(E.objective(g), /left/);
  clear(g);
  assert.match(E.objective(g), /Kaban/);
  assert.match(E.objective(g), /balangay/);
  E.skipDialog(g);
  assert.equal(g.dialog, null);
});

test('a body wider than a tile cannot straddle a single rock (the giant crashes into a boulder)', () => {
  const g = island();
  g.grid = g.grid.map((row) => row.map(() => 0));
  g.grid[7][11] = 2; // one boulder in open ground
  const [x, y] = [11.5 * E.TILE, 7.5 * E.TILE - 3];
  for (const hw of [5, 9, 11, 20]) assert.equal(E.boxFree(g, x, y, hw), false, `half-width ${hw} fits over the boulder`);
  assert.equal(E.boxFree(g, x - 2 * E.TILE, y, 11), true, 'open ground reads as blocked');
  // the Bungisngis charges straight at the boulder and stops against it, reeling
  const e = E.spawnEnemy(g, 'bungisngis', x - 4 * E.TILE, y);
  e.spawn = 0;
  e.lb.armed = true;
  e.lb.mode = 'act';
  e.lb.move = 'charge';
  e.lb.t = 0.05;
  e.lb.dx = 1;
  e.lb.dy = 0;
  g.heroes[0].x = x + 6 * E.TILE;
  for (let t = 0; t < 1.4 && e.lb.mode === 'act'; t += 1 / 60) E.update(g, [idle()], 1 / 60);
  assert.ok(e.x < x - E.TILE * 0.5, `he passed through the boulder to x=${e.x.toFixed(0)}`);
  assert.equal(e.lb.mode, 'stun', 'he did not crash into the boulder');
});

test('loot dropped by a creature felled against the rock rolls out to where a hero can reach it', () => {
  for (let trial = 0; trial < 10; trial++) {
    const g = island();
    let rock = null;
    for (let y = 2; y < g.grid.length - 2 && !rock; y++)
      for (let x = 2; x < g.grid[0].length - 2 && !rock; x++)
        if (g.grid[y][x] !== 0 && g.grid[y][x] !== 4 && g.grid[y][x + 1] === 0) rock = { x: (x + 0.5) * E.TILE, y: (y + 0.5) * E.TILE };
    const e = E.spawnEnemy(g, 'kapre', rock.x, rock.y, true); // a champion: it carries a whetstone or herbs
    e.spawn = 0;
    E.damageEnemy(g, e, e.hp + 50, g.heroes[0]);
    const loot = g.pickups.filter((p) => p.kind !== 'coin' && p.kind !== 'energy_orb');
    assert.ok(loot.length > 0, 'the champion dropped nothing');
    for (const p of loot) assert.ok(E.boxFree(g, p.x, p.y, 5), `${p.kind} left in the rock at (${p.x.toFixed(0)}, ${p.y.toFixed(0)})`);
  }
});

test("a cave guardian felled against the rock leaves its kaban on open floor, named before the steps", () => {
  for (let trial = 0; trial < 10; trial++) {
    const g = island();
    g.cave = { depth: E.CAVE_DEPTH, surface: {} };
    g.wave = g.waves = 1;
    // a rock tile with open floor beside it: the guardian dies pressed into it
    let rock = null;
    for (let y = 2; y < g.grid.length - 2 && !rock; y++)
      for (let x = 2; x < g.grid[0].length - 2 && !rock; x++)
        if (g.grid[y][x] !== 0 && g.grid[y][x] !== 4 && g.grid[y][x + 1] === 0) rock = { x: (x + 0.5) * E.TILE, y: (y + 0.5) * E.TILE };
    assert.ok(rock, 'no rock beside floor on this island');
    const e = E.spawnEnemy(g, 'kapre', rock.x, rock.y, true);
    e.spawn = 0;
    E.damageEnemy(g, e, e.hp + 50, g.heroes[0]);
    assert.ok(g.chest && g.chest.big, 'the guardian left no great kaban');
    const tx = Math.floor(g.chest.x / E.TILE);
    const ty = Math.floor(g.chest.y / E.TILE);
    assert.equal(g.grid[ty][tx], 0, `the kaban is in the rock at tile (${tx}, ${ty})`);
    assert.ok(E.boxFree(g, g.chest.x, g.chest.y, 5), 'a hero cannot stand at the kaban');
    g.enemies = []; // the felled guardian leaves the field on the next update
    g.exit = { x: 328, y: 120 };
    assert.match(E.objective(g), /^Kaban/);
    g.chest.open = true;
    assert.match(E.objective(g), /^Climb back/);
  }
});

test('a fast shot at point-blank lands even in a slow frame (no passing through)', () => {
  for (const w of Object.keys(WEAPONS).filter((k) => !WEAPONS[k].melee)) {
    const g = island();
    const h = g.heroes[0];
    h.weapon = w;
    h.atkCd = 0;
    const e = creature(g, 'manananggal', 2, 50);
    E.update(g, [{ ...idle(), attack: true }], 0.05); // 20 fps, the slowest frame the game steps
    E.update(g, [idle()], 0.05);
    assert.ok(e.hp < 50 || e.poison > 0, `${w}: a creature on top of the hero was not hit`);
  }
});

test('a santelmo out over the water comes in to the shore, where blades can reach it', () => {
  const g = island();
  g.grid = rooms.rooms.shore.grid; // open sea along the top
  const h = g.heroes[0];
  h.x = 8.5 * E.TILE;
  h.y = 3.5 * E.TILE;
  const e = creature(g, 'santelmo', 0, 40);
  e.x = h.x;
  e.y = 1 * E.TILE; // over the water, closer than it likes to be
  assert.ok(E.isWater(g, e.x, e.y));
  for (let t = 0; t < 2; t += 1 / 60) E.update(g, [idle()], 1 / 60);
  assert.ok(!E.isWater(g, e.x, e.y), `it stayed over the water at (${e.x.toFixed(0)}, ${e.y.toFixed(0)})`);
});

test('an archer creature behind a rock comes round it instead of waiting there', () => {
  for (const type of ['kapre', 'tikbalang']) {
    const g = island();
    g.grid = rooms.rooms.c4_2.grid; // rocks at (7,6) and (8,6)
    const h = g.heroes[0];
    h.x = 6.5 * E.TILE;
    h.y = 6.3 * E.TILE;
    const e = creature(g, type, 0, 40);
    e.x = 10.5 * E.TILE; // 64 px off, the rocks between: in its comfortable range, but blind
    e.y = 6.3 * E.TILE;
    const [x0, y0] = [e.x, e.y];
    for (let t = 0; t < 1.5; t += 1 / 60) {
      h.hp = h.maxHp;
      E.update(g, [idle()], 1 / 60);
    }
    assert.ok(Math.hypot(e.x - x0, e.y - y0) > 6, `${type} stood still behind the rock`);
  }
});

// ---- the great spirits on land, each with the counter from its story
const B = require('../../.sim/game/bosses.js');

/** A great spirit on a quiet island, its opening words done and its props laid out. */
function spirit(type, hero = 'kidlat', open = false) {
  const g = island(hero);
  g.wave = g.waves = 99;
  g.jars = []; // a great spirit's ground has no banga (only islands the crew fights waves on do)
  if (open) g.grid = g.grid.map((row) => row.map(() => 0)); // no rock between the crew and the props
  const e = E.spawnEnemy(g, type, E.CENTER.x, E.CENTER.y);
  e.spawn = 0;
  E.update(g, [idle()], 1 / 60);
  return { g, e, h: g.heroes[0] };
}

/** Stand by a prop and swing (auto-aim turns to it, being nearest) until it breaks. */
function smash(g, h, p, e) {
  for (let t = 0; t < 4 && p.hp > 0; t += 1 / 60) {
    h.x = p.x - 10;
    h.y = p.y;
    h.hp = h.maxHp;
    e.x = p.x + 70; // the spirit kept off to one side
    e.lb.mode = 'idle';
    e.lb.t = -5;
    E.update(g, [{ ...idle(), attack: true }], 1 / 60);
  }
}

test('each great spirit on land says how to beat it when the fight begins', () => {
  for (const type of ['aswang', 'mambabarang', 'bungisngis', 'oryol']) {
    const { g, e } = spirit(type);
    assert.ok(e.lb.armed && g.banner && g.banner.sub.length > 10, `${type} gave no hint`);
  }
});

test('the Aswang: a struck sack spills salt, and crossing it burns her into reeling', () => {
  const { g, e, h } = spirit('aswang');
  assert.equal(e.lb.props.length, 3);
  assert.ok(e.lb.props.every((p) => p.kind === 'sack'));
  const sack = e.lb.props[0];
  // the sacks fall where they fall; keep the other two out of this one swing's reach
  e.lb.props.slice(1).forEach((p, i) => {
    p.x = sack.x + (i ? -1 : 1) * 120;
    p.y = sack.y;
  });
  smash(g, h, sack, e);
  assert.equal(sack.hp, 0, 'the sack did not break');
  assert.equal(e.lb.salt.length, 1);
  // she lunges through it
  e.lb.mode = 'idle';
  e.x = sack.x;
  e.y = sack.y;
  E.update(g, [idle()], 1 / 60);
  assert.equal(e.lb.mode, 'stun', 'the salt did not burn her');
  assert.equal(e.lb.salt.length, 0, 'the salt is spent on her');
  const hp = e.hp;
  E.damageEnemy(g, e, 10);
  assert.ok(hp - e.hp >= 19.9, 'a reeling spirit takes double');
  // the spent sacks come back
  e.lb.props.forEach((p) => (p.hp = 0));
  for (let t = 0; t < 12; t += 1 / 60) {
    h.hp = h.maxHp; // the wait must not end the run
    E.update(g, [idle()], 1 / 60);
  }
  assert.ok(e.lb.props.some((p) => p.hp > 0), 'the sacks never came back');
});

test('the Mambabarang: his beetles guard him until his bamboo tubes are broken', () => {
  const { g, e, h } = spirit('mambabarang');
  assert.ok(e.lb.props.length === 3 && e.lb.props.every((p) => p.kind === 'tube'));
  e.hp = e.maxHp = 1000;
  let hp = e.hp;
  E.damageEnemy(g, e, 10);
  assert.ok(hp - e.hp < 4, `a guarded blow did ${hp - e.hp}`);
  for (const p of e.lb.props) smash(g, h, p, e);
  assert.ok(e.lb.props.every((p) => p.hp <= 0), 'a tube still stands');
  assert.equal(e.lb.mode, 'stun', 'breaking the last tube did not stagger him');
  hp = e.hp;
  E.damageEnemy(g, e, 10);
  assert.ok(hp - e.hp >= 19.9, 'unguarded and reeling, he should take double');
  for (let t = 0; t < 12; t += 1 / 60) {
    h.hp = h.maxHp; // the wait must not end the run
    E.update(g, [idle()], 1 / 60);
  }
  assert.ok(e.lb.props.every((p) => p.hp > 0), 'the tubes never grew back');
});

test('the Mambabarang: a shot from afar cracks a tube too', () => {
  const { g, e, h } = spirit('mambabarang', 'mayumi', true); // a bow, on open ground
  const p = e.lb.props[0];
  for (let t = 0; t < 4 && p.hp === 4; t += 1 / 60) {
    h.x = p.x - 50;
    h.y = p.y - 2;
    h.hp = h.maxHp;
    e.x = p.x + 80;
    e.lb.mode = 'idle';
    e.lb.t = -5;
    E.update(g, [{ ...idle(), attack: true }], 1 / 60);
  }
  assert.ok(p.hp < 4, 'arrows never reached the tube');
});

test('Oryol: two blows as she draws breath break her song', () => {
  const { g, e, h } = spirit('oryol');
  e.lb.move = '';
  e.lb.mode = 'idle';
  e.lb.t = 99;
  // she starts something; make it the song
  for (let i = 0; i < 50 && e.lb.move !== 'song'; i++) {
    e.lb.mode = 'idle';
    e.lb.t = 99;
    E.update(g, [idle()], 1 / 60);
  }
  assert.equal(e.lb.move, 'song');
  assert.equal(e.lb.mode, 'tele');
  E.damageEnemy(g, e, 1, h);
  assert.equal(e.lb.mode, 'tele', 'one blow should not be enough');
  E.damageEnemy(g, e, 1, h);
  assert.equal(e.lb.mode, 'stun', 'the song did not break');
  for (let t = 0; t < 0.5; t += 1 / 60) E.update(g, [idle()], 1 / 60);
  assert.equal(h.slow, 0, 'a broken song still charmed the hero');
});

// ---- the Berberoka: it swallows, and the one inside cuts their way out
/** The Berberoka on open ground beside the hero, lunging straight at them. */
function lunging(hero = 'kidlat') {
  const { g, e, h } = spirit('berberoka', hero, true);
  e.hp = e.maxHp = 2000;
  h.x = e.x - 30;
  h.y = e.y;
  h.hp = h.maxHp = 99;
  h.invuln = 0;
  Object.assign(e.lb, { mode: 'act', move: 'lunok', t: 0.01, dx: -1, dy: 0 });
  for (let t = 0; t < 0.4 && e.lb.held < 0; t += 1 / 60) E.update(g, [idle()], 1 / 60);
  return { g, e, h };
}

test('the Berberoka swallows a hero it lunges into; blows from inside count double and cut them free', () => {
  const { g, e, h } = lunging();
  assert.equal(e.lb.held, h.slot, 'the lunge did not swallow the hero');
  assert.equal(e.lb.move, 'busog');
  assert.match(g.banner.sub, /inside/i, 'no hint to strike from inside');
  // the hero is held inside it
  E.update(g, [{ ...idle(), mx: 1 }], 1 / 60);
  assert.ok(Math.hypot(h.x - e.x, h.y - e.y) < 3, 'the swallowed hero walked away');
  // a blow from inside does double
  const hp = e.hp;
  E.damageEnemy(g, e, 10, h);
  assert.ok(hp - e.hp >= 19.9, `a blow from inside did ${hp - e.hp}`);
  // three more, and the hero cuts free; the Berberoka reels
  E.damageEnemy(g, e, 1, h);
  E.damageEnemy(g, e, 1, h);
  assert.equal(e.lb.held, h.slot, 'three blows should not be enough');
  E.damageEnemy(g, e, 1, h);
  assert.equal(e.lb.held, -1, 'four blows from inside did not cut the hero free');
  assert.equal(e.lb.mode, 'stun');
  assert.equal(e.lb.why, 'PINUTOL');
  assert.ok(Math.hypot(h.x - e.x, h.y - e.y) > 10, 'the freed hero is still inside');
});

test('a hero swallowed and fighting with their own weapon cuts free; one who does nothing is spat out, hurt', () => {
  for (const w of ['kampilan', 'pana', 'sumpit']) {
    const { g, e, h } = lunging();
    h.weapon = w;
    for (let t = 0; t < 3 && e.lb.held >= 0; t += 1 / 60) E.update(g, [{ ...idle(), attack: true }], 1 / 60);
    assert.equal(e.lb.mode, 'stun', `${w}: attacking from inside did not cut free in time`);
  }
  const { g, e, h } = lunging();
  const whole = h.hp + h.armor; // amulets take a hit before health does
  for (let t = 0; t < 3.5 && e.lb.held >= 0; t += 1 / 60) E.update(g, [idle()], 1 / 60);
  assert.equal(e.lb.held, -1, 'it never let go');
  assert.notEqual(e.lb.mode, 'stun', 'spitting out should not stun it');
  assert.ok(h.hp + h.armor < whole, 'being held inside did no harm');
});

test('the Berberoka drinks: its breath draws the crew in', () => {
  const { g, e, h } = spirit('berberoka', 'kidlat', true);
  h.x = e.x - 90;
  h.y = e.y;
  h.hp = h.maxHp = 99;
  Object.assign(e.lb, { mode: 'act', move: 'higop', t: 0.01 });
  const d0 = Math.hypot(h.x - e.x, h.y - e.y);
  for (let t = 0; t < 0.8; t += 1 / 60) E.update(g, [idle()], 1 / 60);
  assert.ok(Math.hypot(h.x - e.x, h.y - e.y) < d0 - 15, 'the hero was not drawn in');
});

test('the Berberoka fights in the boss rush (at its pool in Apayao, before the Bakunawa) and in the watch', () => {
  const g = E.newGame([defaultLoadout('kidlat')], { mode: 'bossrush' }, 1);
  const bosses = g.route.map((s) => s.boss);
  assert.deepEqual(bosses, ['aswang', 'mambabarang', 'bungisngis', 'oryol', 'berberoka', 'hukluban', 'bakunawa']);
  assert.equal(g.route[4].room, 'c6_5');
  assert.equal(g.route[5].room, 'c7_5', 'Hukluban waits at the inner door');
  assert.equal(g.route[6].room, 'shore', 'the Bakunawa lost its shore');
  const w = E.newGame([defaultLoadout('kidlat')], { mode: 'endless' }, 1);
  w.dialog = null;
  w.wave = 24;
  w.enemies = [];
  for (let t = 0; t < 3 && !w.enemies.length; t += 1 / 60) E.update(w, [idle()], 1 / 60);
  assert.ok(w.enemies.some((x) => x.type === 'berberoka'), 'wave 25 of the watch did not bring the Berberoka');
});

// ---- forged weapons: 21 weapons x 5 forges, found as loot
const { FORGES, FORGE_IDS, weaponName } = require('../../.sim/game/data.js');

/** Run fn with the dice fixed (no true blows), then put them back. */
function noLuck(fn) {
  const real = Math.random;
  Math.random = () => 0.99;
  try {
    return fn();
  } finally {
    Math.random = real;
  }
}

test('forged weapons drop by rarity, and luckier sources turn up rarer metals', () => {
  const g = island();
  const count = (luck) => {
    const n = { plain: 0 };
    for (let i = 0; i < 20000; i++) {
      const f = E.rollForge(g, luck) ?? 'plain';
      n[f] = (n[f] ?? 0) + 1;
    }
    return n;
  };
  const low = count(0);
  const high = count(3);
  assert.ok(low.plain > low.tanso && low.tanso > low.pilak && low.pilak > low.ginto && low.ginto > low.bulalakaw && low.bulalakaw > low.diwata, JSON.stringify(low));
  assert.ok(low.diwata > 0, 'a blessed weapon never drops');
  assert.ok(high.diwata + high.bulalakaw > (low.diwata + low.bulalakaw) * 1.5, `luck does not help: ${JSON.stringify({ low, high })}`);
});

test('a forged weapon hits harder; silver bites the aswang and her kin', () => {
  const hitWith = (forge, type = 'duwende') => {
    const g = island();
    const h = g.heroes[0];
    h.weapon = 'kampilan';
    h.forge = forge;
    h.atkCd = 0;
    const e = creature(g, type, 12, 500);
    e.lb = undefined;
    noLuck(() => E.update(g, [{ ...idle(), attack: true }], 1 / 60));
    return 500 - e.hp;
  };
  const plain = hitWith(undefined);
  assert.ok(plain > 0, 'the plain kampilan missed');
  assert.ok(Math.abs(hitWith('ginto') - plain * 1.3) < 0.15, `gold did ${hitWith('ginto')} against plain ${plain}`);
  assert.ok(hitWith('diwata') > hitWith('ginto'), 'the rarest forge is not the strongest');
  const silverOnAswang = hitWith('pilak', 'aswang');
  const plainOnAswang = hitWith(undefined, 'aswang');
  assert.ok(silverOnAswang >= plainOnAswang * 1.2 * 1.5 - 0.2, `silver did ${silverOnAswang} to the aswang against plain ${plainOnAswang}`);
});

test('picking up a forged weapon swaps it, and the old one stays on the ground with its forge', () => {
  const g = island();
  const h = g.heroes[0];
  h.weapon = 'kampilan';
  h.forge = 'tanso';
  g.pickups.push({ id: g.nextId++, kind: 'weapon', x: h.x, y: h.y, t: 1, weapon: 'kris', forge: 'bulalakaw', armed: true });
  E.update(g, [idle()], 1 / 60);
  assert.equal(h.weapon, 'kris');
  assert.equal(h.forge, 'bulalakaw');
  const left = g.pickups.find((p) => p.kind === 'weapon');
  assert.ok(left && left.weapon === 'kampilan' && left.forge === 'tanso', 'the old weapon lost its forge');
  assert.equal(weaponName('kris', 'bulalakaw'), 'Bulalakaw na Kris');
  assert.equal(weaponName('kampilan', 'ginto'), 'Gintong Kampilan');
});

test('every great spirit leaves a forged weapon behind', () => {
  for (const type of ['aswang', 'mambabarang', 'bungisngis', 'oryol', 'berberoka']) {
    const g = island();
    g.wave = g.waves = 99;
    const e = E.spawnEnemy(g, type, E.CENTER.x, E.CENTER.y);
    e.spawn = 0;
    E.damageEnemy(g, e, e.hp + 100, g.heroes[0]);
    const drop = g.pickups.find((p) => p.kind === 'weapon');
    assert.ok(drop && drop.forge, `${type} dropped no forged weapon`);
  }
});

test('all 150 forged weapons have their art', () => {
  const registry = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../src/assets.ts'), 'utf8');
  let n = 0;
  for (const w of Object.keys(WEAPONS))
    for (const f of FORGE_IDS) {
      assert.ok(registry.includes(`weapons_${w}_${f}:`), `no art for ${weaponName(w, f)}`);
      n++;
    }
  assert.equal(n, 150);
  assert.equal(FORGE_IDS.length, Object.keys(FORGES).length);
});

test('guns flash at the muzzle; the long guns smoke and kick the shooter back, the culverin holds time', () => {
  for (const [w, kicks] of [['pistola', false], ['luthang', true], ['escopeta', true], ['sumpak', false], ['kulebrina', true]]) {
    const g = island();
    const h = g.heroes[0];
    h.weapon = w;
    h.aim = 0;
    g.wave = g.waves = 99;
    const x0 = h.x;
    E.update(g, [{ ...idle(), attack: true }], 1 / 60);
    assert.ok(g.fx.some((f) => f.kind === 'muzzle'), `${w}: no muzzle flash`);
    assert.equal(g.fx.some((f) => f.kind === 'smoke'), kicks, `${w}: smoke`);
    assert.equal(h.x < x0, kicks, `${w}: recoil`);
    assert.equal(g.bullets.filter((b) => b.fromHero).length, WEAPONS[w].count ?? 1, `${w}: shot count`);
    if (w === 'kulebrina') assert.ok(g.hitstop > 0, 'the culverin should hold time a beat');
  }
});

test('the nuno calls duwende up from the earth (never more than three), and lays drifting curses', () => {
  const g = island();
  g.wave = g.waves = 99;
  const nuno = creature(g, 'nuno', 80, 999);
  nuno.cd = 0;
  for (let t = 0; t < 30; t += 1 / 30) {
    g.heroes[0].invuln = 1;
    g.heroes[0].hp = g.heroes[0].maxHp;
    E.update(g, [idle()], 1 / 30);
  }
  const kin = g.enemies.filter((e) => e.type === 'duwende');
  assert.ok(kin.length >= 1 && kin.length <= 3, `${kin.length} duwende`);
  const g2 = island();
  g2.wave = g2.waves = 99;
  const n2 = creature(g2, 'nuno', 80, 999);
  n2.cd = 0;
  E.update(g2, [idle()], 1 / 60);
  const curses = g2.bullets.filter((b) => b.sprite === 'shot_curse');
  assert.equal(curses.length, 3);
  assert.ok(curses.every((b) => b.homing > 0), 'curses should drift after the crew');
});

test('the siyokoy spits three jets of water; the amomongo marks where it will land', () => {
  const g = island();
  g.wave = g.waves = 99;
  const s = creature(g, 'siyokoy', 90, 999);
  s.cd = 0;
  E.update(g, [idle()], 1 / 60);
  assert.equal(g.bullets.filter((b) => b.sprite === 'shot_water').length, 3);
  const g2 = island();
  g2.wave = g2.waves = 99;
  const a = creature(g2, 'amomongo', 70, 999);
  a.ai.t = 0;
  E.update(g2, [idle()], 1 / 60);
  assert.equal(a.ai.mode, 'crouch');
  assert.ok(g2.marks.some((m) => m.kind === 'ring'), 'no landing mark');
});

test('a blow throws sparks; a banished creature flashes, flattens and lets its spirit go', () => {
  const g = island();
  g.wave = g.waves = 99;
  const e = creature(g, 'wakwak', 30, 20);
  E.damageEnemy(g, e, 5, g.heroes[0]);
  assert.ok(g.fx.filter((f) => f.kind === 'spark').length >= 3, 'no sparks');
  E.damageEnemy(g, e, 99, g.heroes[0]);
  assert.ok(g.fx.some((f) => f.kind === 'death' && f.sprite === 'wakwak'), 'no death');
  assert.ok(g.fx.some((f) => f.kind === 'wisp'), 'no spirit');
  const spark = g.fx.find((f) => f.kind === 'spark');
  const y0 = spark.y;
  const vy0 = spark.vy;
  for (let i = 0; i < 5; i++) E.update(g, [idle()], 1 / 60);
  assert.ok(spark.vy > vy0 && spark.y !== y0, 'sparks should fly and fall');
});

test('banga stand on islands the crew fights on; two blows or a walk-through break one and it spills', () => {
  const g = island();
  assert.ok(g.jars.length >= 3 && g.jars.length <= 5, `${g.jars.length} jars`);
  const [a, b] = g.jars;
  E.strikeJar(g, a);
  assert.equal(a.hp, 1, 'one blow only cracks it');
  const before = g.pickups.length + g.enemies.length;
  E.strikeJar(g, a);
  assert.equal(a.hp, 0);
  assert.ok(g.pickups.length + g.enemies.length > before, 'nothing spilled');
  const h = g.heroes[0];
  h.x = b.x;
  h.y = b.y - 3;
  g.wave = g.waves = 99;
  E.update(g, [idle()], 1 / 60);
  assert.ok(!g.jars.includes(b), 'walking into a banga should knock it over');
  // the port has none
  const port = E.newGame([defaultLoadout('kidlat')], { mode: 'voyage' }, 1);
  assert.equal(port.jars.length, 0);
});

test('a bisa: kidlat leaps to another creature, apoy burns, hangin quickens, dugo mends, swerte pays', () => {
  const { BISA_IDS, weaponName } = require('../../.sim/game/data.js');
  assert.equal(weaponName('kris', 'ginto', 'kidlat'), 'Gintong Kris ng Kidlat');
  // kidlat: with enough blows, one leaps
  const g = island();
  g.wave = g.waves = 99;
  const h = g.heroes[0];
  h.bisa = 'kidlat';
  const a = creature(g, 'kapre', 30, 9999);
  const b = creature(g, 'kapre', 60, 9999);
  for (let i = 0; i < 60; i++) E.damageEnemy(g, a, 1, h);
  assert.ok(b.hp < 9999, 'the lightning never leapt');
  // apoy
  h.bisa = 'apoy';
  const c = creature(g, 'duwende', 30, 99);
  E.damageEnemy(g, c, 1, h);
  assert.ok(c.poison > 0, 'apoy should burn');
  // hangin: quicker strikes
  const g2 = island();
  const h2 = g2.heroes[0];
  g2.wave = g2.waves = 99;
  E.update(g2, [{ ...idle(), attack: true }], 1 / 60);
  const plain = h2.atkCd;
  h2.atkCd = 0;
  h2.bisa = 'hangin';
  E.update(g2, [{ ...idle(), attack: true }], 1 / 60);
  assert.ok(h2.atkCd < plain, 'hangin should strike faster');
  // dugo: the sixth kill mends
  const g3 = island();
  g3.wave = g3.waves = 99;
  const h3 = g3.heroes[0];
  h3.bisa = 'dugo';
  h3.hp = 1;
  for (let i = 0; i < 6; i++) E.damageEnemy(g3, creature(g3, 'duwende', 30, 1), 5, h3);
  assert.equal(h3.hp, 2);
  // swerte: an extra barya from each kill
  const g4 = island();
  g4.wave = g4.waves = 99;
  g4.heroes[0].bisa = 'swerte';
  E.damageEnemy(g4, creature(g4, 'duwende', 30, 1), 5, g4.heroes[0]);
  assert.equal(g4.pickups.filter((p) => p.kind === 'coin').length, 2);
  assert.equal(BISA_IDS.length, 5);
});

test('found weapons carry a bisa more often the rarer their metal, and swaps keep it', () => {
  const g = island();
  let withBisa = 0;
  for (let i = 0; i < 400; i++) {
    g.pickups = [];
    E.damageEnemy(g, E.spawnEnemy(g, 'aswang', E.CENTER.x, E.CENTER.y), 99999, g.heroes[0]);
    if (g.pickups.find((p) => p.kind === 'weapon')?.bisa) withBisa++;
    g.enemies = [];
  }
  assert.ok(withBisa > 60 && withBisa < 380, `${withBisa}/400 great-spirit weapons had a bisa`);
  const g2 = island();
  g2.wave = g2.waves = 99;
  const h = g2.heroes[0];
  h.bisa = 'apoy';
  g2.pickups.push({ id: 999, kind: 'weapon', x: h.x, y: h.y, t: 1, weapon: 'kris', forge: 'pilak', bisa: 'kidlat', armed: true });
  E.update(g2, [idle()], 1 / 60);
  assert.equal(h.bisa, 'kidlat');
  const left = g2.pickups.find((p) => p.kind === 'weapon');
  assert.equal(left.bisa, 'apoy', 'the old weapon should keep its bisa');
});

test('chapter six: Apayao, its creatures and the Berberoka; every chapter ends on an omen', () => {
  const { CHAPTERS, levelById } = require('../../.sim/game/campaign.js');
  assert.equal(CHAPTERS.length, 7);
  const ch = CHAPTERS[5];
  assert.equal(ch.boss, 'berberoka');
  assert.deepEqual(ch.reward, { kind: 'hero', id: 'aliguyon' });
  for (const lv of ch.levels) assert.ok(rooms.rooms[lv.room], `${lv.id} has no map ${lv.room}`);
  for (const c of CHAPTERS) assert.ok(c.omen.title && c.omen.text.length > 80, `chapter ${c.n} has no omen`);
  const g = E.newGame([defaultLoadout('kidlat')], { mode: 'campaign', level: '6-5' }, 1);
  assert.ok(g.enemies.some((e) => e.type === 'berberoka') || g.route.at(-1).boss === 'berberoka');
  assert.ok(levelById('6-2').pool.includes('wakwak'));
});

test('the four new legends: their skills and ultimates do what they say', () => {
  const play = (hero) => {
    const g = island(hero);
    g.wave = g.waves = 99;
    return g;
  };
  // Aliguyon: the top spins, and Pumbakhayon throws spears at his side
  let g = play('aliguyon');
  let h = g.heroes[0];
  h.light = 999;
  E.update(g, [{ ...idle(), skill: true }], 1 / 60);
  assert.ok(h.storm > 0, 'Paikot should spin');
  h.ult = 100;
  creature(g, 'kapre', 80, 999);
  E.update(g, [{ ...idle(), ult: true }], 1 / 60);
  for (let t = 0; t < 1; t += 1 / 60) E.update(g, [idle()], 1 / 60);
  assert.ok(g.bullets.some((b) => b.sprite === 'shot_spear' && b.fromHero), 'Pumbakhayon threw nothing');
  // Sulayman: leaps where he aims and staggers what is there
  g = play('sulayman');
  h = g.heroes[0];
  h.aim = 0;
  h.light = 999;
  const x0 = h.x;
  const near = creature(g, 'kapre', 70, 999);
  E.update(g, [{ ...idle(), skill: true }], 1 / 60);
  assert.ok(h.x > x0 + 30, 'Lipad should carry him forward');
  assert.ok(near.hp < 999 && near.stun > 0, 'the landing should strike and stagger');
  // ...and his ultimate cuts the strongest down first
  const big = creature(g, 'amomongo', -60, 5000);
  h.ult = 100;
  E.update(g, [{ ...idle(), ult: true }], 1 / 60);
  for (let i = 0; i < 20; i++) E.update(g, [idle()], 1 / 60); // a true blow on landing may hold time a beat
  assert.ok(big.hp < 5000, 'the strongest was not struck');
  // Tuwaang: rides the lightning, then walks among the dead, untouchable
  g = play('tuwaang');
  h = g.heroes[0];
  h.aim = 0;
  h.light = 999;
  const tx = h.x;
  E.update(g, [{ ...idle(), skill: true }], 1 / 60);
  assert.ok(h.x > tx + 40, 'the lightning should carry him');
  h.ult = 100;
  h.invuln = 0;
  E.update(g, [{ ...idle(), ult: true }], 1 / 60);
  assert.ok(h.shade > 0);
  const hp = h.hp;
  h.invuln = 0;
  E.hurtHero(g, h, 3);
  assert.equal(h.hp, hp, 'a shade cannot be hurt');
  // Pira: the swivel gun fires on its own
  g = play('pira');
  h = g.heroes[0];
  h.light = 999;
  E.update(g, [{ ...idle(), skill: true }], 1 / 60);
  assert.ok(h.turret, 'no lantaka');
  creature(g, 'duwende', 90, 999);
  for (let t = 0; t < 1; t += 1 / 60) E.update(g, [idle()], 1 / 60);
  assert.ok(g.bullets.some((b) => b.sprite === 'shot_bullet' && b.fromHero), 'the lantaka never fired');
});

test('no banga is left standing under the kaban, the dambana, the boat or the wares once an island is cleared', () => {
  for (let i = 0; i < 20; i++) {
    const g = island();
    // crowd the island with jars, everywhere a prop might appear
    for (let y = 2; y < 12; y++) for (let x = 2; x < 20; x++) g.jars.push({ id: 9000 + y * 30 + x, x: (x + 0.5) * E.TILE, y: (y + 0.5) * E.TILE, hp: 2, shake: 0 });
    clear(g);
    const spots = [g.boat, g.shrine, g.chest, g.caveDoor, g.npc, ...(g.shop?.items ?? [])].filter(Boolean);
    for (const j of g.jars) for (const p of spots) assert.ok(Math.hypot(j.x - p.x, j.y - p.y) > 20, 'a banga sits under a prop');
  }
});

test('a press during the freeze after a kill is held and fires when it ends (a co-op tap arrives once)', () => {
  for (const what of ['skill', 'ult', 'dodge']) {
    const g = island('kidlat');
    g.wave = g.waves = 99;
    const h = g.heroes[0];
    h.light = 999;
    h.ult = 100;
    creature(g, 'kapre', 80, 999);
    g.hitstop = 0.25; // the longest freeze: a great spirit falling
    E.update(g, [{ ...idle(), [what]: true }], 1 / 60); // pressed once, mid-freeze, never again
    for (let i = 0; i < 40; i++) E.update(g, [idle()], 1 / 60);
    if (what === 'skill') assert.ok(h.light < 999, 'the skill press was lost in the freeze');
    if (what === 'ult') assert.ok(h.ult < 100, 'the ultimate press was lost in the freeze');
    if (what === 'dodge') assert.ok(h.dodgeCd > 0, 'the dodge press was lost in the freeze');
  }
});

test('Hukluban: her raised hand kills in its circle; raised to mend her, three blows stop it', () => {
  const { g, e, h } = spirit('hukluban', 'kidlat', true);
  // the hand that kills: it lands where it was raised, and stepping out of the circle is the answer
  e.lb.mode = 'idle';
  e.lb.t = 99;
  e.lb.move = '';
  e.lb.phase = 1;
  e.lb.armed = true;
  e.x = h.x + 60;
  e.y = h.y;
  let tries = 0;
  while (e.lb.move !== 'kamay' && tries++ < 50) {
    e.lb.mode = 'idle';
    e.lb.t = 99;
    E.update(g, [idle()], 1 / 60);
  }
  assert.equal(e.lb.move, 'kamay');
  assert.ok(g.marks.some((m) => m.kind === 'ring'), 'no circle where the hand will fall');
  const hp = h.hp + h.armor;
  h.invuln = 0;
  for (let t = 0; t < 1.2; t += 1 / 60) {
    h.x = e.lb.spots[0].x;
    h.y = e.lb.spots[0].y;
    E.update(g, [idle()], 1 / 60);
  }
  assert.ok(h.hp + h.armor < hp, 'standing in the circle should hurt');
  // the hand raised to mend: left alone it heals her; struck three times it is stopped
  const mend = (strike) => {
    const s = spirit('hukluban', 'kidlat', true);
    const b = s.e.lb;
    b.armed = true;
    b.phase = 2;
    s.e.hp = s.e.maxHp / 2 - 50;
    const before = s.e.hp;
    for (let i = 0; i < 80 && b.move !== 'lunas'; i++) {
      b.mode = 'idle';
      b.t = 99;
      E.update(s.g, [idle()], 1 / 60);
    }
    assert.equal(b.move, 'lunas');
    if (strike) for (let i = 0; i < 3; i++) E.damageEnemy(s.g, s.e, 1, s.h);
    for (let t = 0; t < 2.5 && b.mode !== 'stun'; t += 1 / 60) {
      s.h.hp = s.h.maxHp;
      E.update(s.g, [idle()], 1 / 60);
    }
    return { mended: s.e.hp > before, stunned: b.mode === 'stun' };
  };
  const alone = mend(false);
  assert.ok(alone.mended && !alone.stunned, 'left alone, the hand should mend her');
  const stopped = mend(true);
  assert.ok(stopped.stunned && !stopped.mended, 'three blows should stop the hand and set her reeling');
});

test('chapter seven: down into Kasamaan, Hukluban at its end, the story left open toward Sitan', () => {
  const { CHAPTERS } = require('../../.sim/game/campaign.js');
  const ch = CHAPTERS[6];
  assert.equal(ch.boss, 'hukluban');
  assert.ok(ch.omen.title.startsWith('Itutuloy'));
  assert.ok(CHAPTERS[5].omen.title.startsWith('Sa Dilim'), 'chapter six now leads on');
  for (const lv of ch.levels) assert.ok(rooms.rooms[lv.room], `${lv.id} has no map`);
  const g = E.newGame([defaultLoadout('kidlat')], { mode: 'campaign', level: '7-5' }, 1);
  assert.equal(g.route.at(-1).boss, 'hukluban');
});

console.log(`${passed} passed`);
