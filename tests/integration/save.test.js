// The save file against its storage: what is written comes back after a restart, damaged or
// foreign saves never crash the game, and the tindahan and the store pay out exactly once.
const assert = require('node:assert/strict');
const { storage, sim, test, run } = require('./harness');
const S = sim('save.js');
const { HEROES, WEAPONS, PERKS } = sim('game/data.js');
const KEY = 'maharlika.save.v1';

const settle = () => new Promise((r) => setImmediate(r));

/** A save with plenty to spend. */
function rich(coins = 100000, ginto = 5000) {
  S.resetProgress();
  S.grantProduct(`test:${Math.random()}`, { ginto });
  S.recordRun({ mode: 'endless' }, { victory: false, coins, time: 1, hurts: 0, players: 1, wave: 0, difficulty: 1, vows: 0 });
}

test('a session survives a restart: purchases, progress, settings', async () => {
  rich();
  assert.ok(S.buyWeapon('sibat'));
  S.equip('kidlat', 'sibat');
  assert.ok(S.buyCharm('asin'));
  assert.ok(S.buyPerk('lakas'));
  assert.ok(S.buyHero('hiraya'));
  S.recordRun({ mode: 'campaign', level: '1-1' }, { victory: true, coins: 5, time: 30, hurts: 0, players: 1, wave: 1, difficulty: 1, vows: 0 });
  S.setMusicVolume(0.25);
  S.setShake(0);
  S.markSeen('prologue');
  S.recordMutya(['mutya_kapre']);
  const before = S.getSave();
  await settle();
  const disk = storage.items.get(KEY);
  // close the app: the copy in memory is gone, only the disk remains
  S.resetProgress();
  await settle();
  storage.items.set(KEY, disk);
  await S.loadSave();
  assert.deepEqual(S.getSave(), before);
  assert.equal(S.loadoutFor('kidlat').weapon, 'sibat');
  assert.equal(S.loadoutFor('kidlat').charm, 'asin');
  assert.ok(S.levelOpen('1-2'));
});

test('a save that cannot be read starts fresh instead of crashing', async () => {
  for (const raw of ['{not json', 'null', '42', '[]', '"text"']) {
    rich();
    storage.items.set(KEY, raw);
    await S.loadSave();
    const s = S.getSave();
    assert.deepEqual(s.heroes, ['kidlat', 'liksi', 'mayumi', 'amihan'], `after ${raw}`);
    assert.equal(s.coins, 0, `after ${raw}`);
  }
});

test('an old or foreign save keeps what still makes sense and drops the rest', async () => {
  storage.items.set(
    KEY,
    JSON.stringify({
      v: 1,
      coins: 1200.7,
      ginto: -50,
      heroes: ['banog', 'diwata', 42, 'banog'],
      weapons: ['sibat', 'laser'],
      equip: { kidlat: 'sibat', liksi: 'laser', ghost: 'sibat' },
      perks: { lakas: 99, buhay: -3, liwanag: 'x' },
      levels: { '1-1': { stars: 3, time: 40 }, '9-9': { stars: 3, time: 1 }, '1-2': { stars: 0, time: 5 } },
      charms: ['asin', 'unknown'],
      charm: 'unknown',
      music: 4,
      hirap: 2,
      mahirap: false,
      vows: ['dugo'],
      mutya: ['mutya_kapre', 'mutya_of_nowhere'],
      memory: { runs: 3, heroesPlayed: ['kidlat', 'diwata'] },
      endless: 'lots',
    }),
  );
  await S.loadSave();
  const s = S.getSave();
  assert.equal(s.coins, 1200);
  assert.equal(s.ginto, 0);
  assert.deepEqual(s.heroes, ['kidlat', 'liksi', 'mayumi', 'amihan', 'banog']);
  assert.ok(s.weapons.includes('sibat') && !s.weapons.includes('laser'));
  assert.ok(s.weapons.includes(HEROES.find((h) => h.id === 'banog').weapon), "a hero's own weapon comes with the hero");
  assert.deepEqual(s.equip, { kidlat: 'sibat' });
  assert.deepEqual(s.perks, { lakas: PERKS.lakas.prices.length, buhay: 0, liwanag: 0 });
  assert.deepEqual(s.levels, { '1-1': { stars: 3, time: 40 } });
  assert.deepEqual(s.charms, ['asin']);
  assert.equal(s.charm, null);
  assert.equal(s.music, 1);
  assert.equal(s.hirap, 1, 'Mahirap is not open yet');
  assert.deepEqual(s.vows, [], 'vows need Mahirap');
  assert.deepEqual(s.mutya, ['mutya_kapre']);
  assert.equal(s.memory.runs, 3);
  assert.deepEqual(s.memory.heroesPlayed, ['kidlat']);
  assert.equal(s.endless, 0);
  // every screen that draws the crew can build a loadout for every owned hero
  for (const h of s.heroes) assert.ok(WEAPONS[S.loadoutFor(h).weapon], `no weapon for ${h}`);
});

test('a save written by this build reads back unchanged', () => {
  rich();
  S.buyWeapon('kris');
  S.buyCharm('bawang');
  S.recordRun({ mode: 'voyage' }, { victory: true, coins: 50, time: 600, hurts: 3, players: 1, wave: 2, difficulty: 2, vows: 0 });
  S.toggleVow('dugo');
  S.setDifficulty(2);
  const s = S.getSave();
  assert.deepEqual(S.cleanSave(JSON.parse(JSON.stringify(s))), s);
});

test('the tindahan: buying spends barya, and being short buys nothing', () => {
  S.resetProgress();
  assert.equal(S.buyWeapon('sibat'), false, 'bought with no barya');
  assert.equal(S.ownsWeapon('sibat'), false);
  rich(WEAPONS.sibat.price, 0);
  assert.equal(S.buyWeapon('sibat'), true);
  assert.equal(S.getSave().coins, 0);
  assert.equal(S.buyWeapon('sibat'), false, 'bought twice');
  rich();
  for (let i = 0; i < PERKS.buhay.prices.length; i++) assert.ok(S.buyPerk('buhay'), `rank ${i + 1}`);
  assert.equal(S.perkPrice('buhay'), null, 'a full perk still has a price');
  assert.equal(S.buyPerk('buhay'), false);
  assert.ok(S.buyCharm('mutya'));
  assert.equal(S.getSave().charm, 'mutya', 'the first charm bought is worn');
  assert.ok(S.buyCharm('asin'));
  assert.equal(S.getSave().charm, 'mutya', 'a second charm does not replace the one worn');
  S.wearCharm('bawang');
  assert.equal(S.getSave().charm, 'mutya', 'wore a charm not owned');
});

test('heroes cost barya or ginto, and ginto buys pouches of barya', () => {
  rich(0, 0);
  assert.equal(S.buyHero('lamang'), false);
  assert.equal(S.buyHero('kidlat'), false, 'bought a starter');
  S.grantProduct('r1', { ginto: 450 });
  assert.ok(S.buyHero('lamang'));
  assert.equal(S.getSave().ginto, 50);
  assert.ok(S.ownsWeapon(HEROES.find((h) => h.id === 'lamang').weapon));
  assert.ok(S.buyPouch('supot'));
  assert.equal(S.getSave().ginto, 0);
  assert.equal(S.getSave().coins, 800);
  assert.equal(S.buyPouch('supot'), false);
});

test('a store purchase pays once, however often the store reports it', () => {
  S.resetProgress();
  assert.ok(S.grantProduct('order-1', { ginto: 100 }));
  assert.equal(S.grantProduct('order-1', { ginto: 100 }), false);
  assert.equal(S.getSave().ginto, 100);
  // the legends pack, bought, then restored on a new phone under a new receipt
  assert.ok(S.grantProduct('order-2', { ginto: 300, heroes: ['lamang', 'urduja'], pack: 'alamat' }));
  assert.equal(S.grantProduct('restore-2', { ginto: 300, heroes: ['lamang', 'urduja'], pack: 'alamat' }), false);
  assert.equal(S.getSave().ginto, 400);
  assert.ok(S.ownsHero('lamang') && S.ownsHero('urduja'));
});

test('Mahirap and the vows stay shut until a voyage is won', () => {
  S.resetProgress();
  S.setDifficulty(2);
  S.toggleVow('dugo');
  assert.equal(S.getSave().hirap, 1);
  assert.deepEqual(S.getSave().vows, []);
  const r = S.recordRun({ mode: 'voyage' }, { victory: true, coins: 0, time: 1, hurts: 0, players: 1, wave: 0, difficulty: 1, vows: 0 });
  assert.equal(r.mahirap, true);
  S.setDifficulty(2);
  S.toggleVow('lamon');
  S.toggleVow('dugo');
  assert.equal(S.getSave().hirap, 2);
  assert.deepEqual([...S.getSave().vows].sort(), ['dugo', 'lamon']);
  S.toggleVow('dugo');
  assert.deepEqual(S.getSave().vows, ['lamon']);
});

test('a phone that cannot write its save still plays on', async () => {
  rich();
  storage.failWrites = true;
  try {
    assert.ok(S.buyWeapon('itak'));
    assert.ok(S.ownsWeapon('itak'));
    await settle();
  } finally {
    storage.failWrites = false;
  }
});

test('starting over keeps the settings', () => {
  rich();
  S.setMusicVolume(0.1);
  S.setMutedSave(true);
  S.setRelay('  wss://relay.example  ');
  S.setShake(0);
  S.setFlashing(0);
  S.resetProgress();
  const s = S.getSave();
  assert.equal(s.coins, 0);
  assert.equal(s.music, 0.1);
  assert.equal(s.muted, true);
  assert.equal(s.relay, 'wss://relay.example');
  assert.equal(s.shake, 0, 'screen shake is a setting, kept');
  assert.equal(s.flashing, 0, 'the flashing setting is kept: someone who needs it low must not lose it');
});

run('save').then((failed) => (process.exitCode = failed ? 1 : 0));
