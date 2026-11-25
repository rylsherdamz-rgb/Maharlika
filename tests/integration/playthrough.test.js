// Whole runs, played start to finish by the bot: every campaign level, voyages with caves, the
// boss rush, the watch, and four-player crews. They catch softlocks (an island that can never be
// finished), crashes deep into a run, and broken hand-offs between the engine and the save file.
const assert = require('node:assert/strict');
const { sim, test, run } = require('./harness');
const { play, sane } = require('./bot');
const E = sim('game/engine.js');
const { defaultLoadout, HEROES, WEAPONS } = sim('game/data.js');
const { LEVELS, CHAPTERS } = sim('game/campaign.js');
const S = sim('save.js');

/**
 * The bot is simple and the game is random, so a run is given three tries before it counts as
 * stuck. A real softlock stops every try; a bot caught on a corner does not.
 */
function finish(make, opts = {}, tries = 3) {
  const fails = [];
  for (let i = 0; i < tries; i++) {
    const g = make();
    const r = play(g, { onFrame: sane, ...opts });
    if (r.result === 'victory') {
      retried += i;
      return g;
    }
    fails.push(r.result === 'dead' ? 'the crew fell' : `stuck at ${r.stuck}`);
  }
  throw new Error(`no victory in ${tries} tries:\n  ${fails.join('\n  ')}`);
}
let retried = 0;

/** What the game screen hands App.finish when a run ends (GameScreen.tsx). */
function outcome(g) {
  return { victory: g.result === 'victory', coins: g.coins, time: g.time, hurts: g.hurts, players: g.heroes.length, wave: g.wave, difficulty: g.diff.id, vows: g.vows.length };
}

test('a fresh save plays the whole campaign in order: each victory opens the next level', () => {
  S.resetProgress();
  assert.equal(S.levelOpen(LEVELS[0].id), true);
  assert.equal(S.levelOpen(LEVELS[1].id), false, 'level 2 should start closed');
  assert.equal(S.modeOpen('bossrush'), false, 'the boss rush should start closed');
  for (const lv of LEVELS) {
    assert.ok(S.levelOpen(lv.id), `${lv.id} is not open after the level before it was won`);
    const g = finish(() => E.newGame([S.loadoutFor('kidlat')], { mode: 'campaign', level: lv.id }, 1));
    const coinsBefore = S.getSave().coins;
    const rewards = S.recordRun(g.run, outcome(g));
    assert.ok(rewards.stars >= 1 && rewards.stars <= 3, `${lv.id}: ${rewards.stars} stars`);
    assert.equal(rewards.firstClear, true, `${lv.id} should be a first clear`);
    assert.equal(S.getSave().coins, coinsBefore + rewards.coins, `${lv.id}: barya not banked`);
    if (lv.kind === 'boss') {
      const reward = CHAPTERS[lv.chapter - 1].reward;
      assert.deepEqual(rewards.unlocked, [reward], `${lv.id}: chapter reward not given`);
      if (reward.kind === 'hero') assert.ok(S.ownsHero(reward.id), `${lv.id}: hero ${reward.id} not granted`);
      if (reward.kind === 'weapon') assert.ok(S.ownsWeapon(reward.id), `${lv.id}: weapon ${reward.id} not granted`);
    }
  }
  assert.ok(S.modeOpen('bossrush'), 'the boss rush did not open after 5-5');
  // replaying a won level never pays the first-clear bonus or the chapter reward again
  const g = finish(() => E.newGame([S.loadoutFor('kidlat')], { mode: 'campaign', level: '1-5' }, 1));
  const again = S.recordRun(g.run, outcome(g));
  assert.equal(again.firstClear, false);
  assert.deepEqual(again.unlocked, []);
});

test('every hero can finish every campaign level', () => {
  const stuck = [];
  for (const h of HEROES)
    for (const lv of LEVELS) {
      try {
        finish(() => E.newGame([defaultLoadout(h.id)], { mode: 'campaign', level: lv.id }, 1));
      } catch (e) {
        stuck.push(`${h.id} on ${lv.id}: ${e.message}`);
      }
    }
  assert.deepEqual(stuck, []);
});

test('every hero finishes a voyage through its caves, on every difficulty', () => {
  for (const h of HEROES)
    for (const diff of [0, 1, 2]) {
      const g = finish(() => E.newGame([defaultLoadout(h.id)], { mode: 'voyage' }, diff), { caves: true });
      assert.equal(g.room, 'shore', `${h.id}: the voyage did not end at Albay`);
      assert.equal(g.stage, g.route.length - 1);
    }
});

test('a voyage won with its caves records the mutya, the caves and the win', () => {
  S.resetProgress();
  let g;
  for (let i = 0; i < 6 && !(g && g.caves > 0); i++) g = finish(() => E.newGame([S.loadoutFor('liksi')], { mode: 'voyage' }, 2, ['lamon']), { caves: true });
  assert.ok(g.caves > 0, 'no cave was cleared in six voyages');
  S.recordMutya([...g.relics]);
  S.rememberVoyage({ victory: true, reached: E.stageLabel(g), heroes: ['liksi'], relics: g.relics.length, caves: g.caves });
  const rewards = S.recordRun(g.run, outcome(g));
  const save = S.getSave();
  assert.equal(rewards.mahirap, true, 'winning a voyage opens Mahirap');
  assert.ok(rewards.ginto >= 20, 'a Mahirap voyage pays ginto');
  assert.equal(save.memory.wins, 1);
  assert.equal(save.memory.cavesCleared, g.caves);
  for (const r of g.relics) assert.ok(save.mutya.includes(r), `mutya ${r} not kept for the Alamat`);
  const hello = S.greetingFor(['liksi']);
  assert.ok(hello.lines.length > 0 && hello.lines.every((l) => l.text), 'Haliya has nothing to say after a voyage');
});

test('every weapon finishes the boss rush, all five great spirits in a row', () => {
  for (const w of Object.keys(WEAPONS)) {
    const g = finish(() => E.newGame([{ ...defaultLoadout('kidlat'), weapon: w }], { mode: 'bossrush' }, 1));
    assert.equal(g.stage, g.route.length - 1, `${w}: the rush ended early`);
  }
});

test('four-player crews finish a voyage and the boss rush on Mahirap with vows', () => {
  for (let i = 0; i + 4 <= HEROES.length; i += 2) {
    const crew = () => HEROES.slice(i, i + 4).map((h) => defaultLoadout(h.id));
    finish(() => E.newGame(crew(), { mode: 'voyage' }, 2, ['lamon']), { caves: true });
    finish(() => E.newGame(crew(), { mode: 'bossrush' }, 2));
  }
});

test('the watch (endless) keeps sending waves, and the record is kept', () => {
  S.resetProgress();
  const g = E.newGame([defaultLoadout('mayumi')], { mode: 'endless' }, 1);
  const r = play(g, { limit: 240, onFrame: sane });
  assert.equal(r.result, null, 'the watch should never be won');
  assert.ok(g.wave >= 5, `only reached wave ${g.wave} in four minutes`);
  const rewards = S.recordRun(g.run, { ...outcome(g), victory: false });
  assert.equal(rewards.best, true);
  assert.equal(S.getSave().endless, g.wave);
});

test('a crew that falls ends the run as dead, and a lost voyage opens nothing', () => {
  S.resetProgress();
  const g = E.newGame([defaultLoadout('kidlat')], { mode: 'voyage' }, 2);
  play(g, { limit: 600, sturdy: false, onFrame: (g) => (g.heroes[0].hp = Math.min(g.heroes[0].hp, 1)) });
  assert.equal(g.result, 'dead');
  const before = S.getSave().coins;
  const rewards = S.recordRun(g.run, outcome(g));
  assert.equal(rewards.mahirap, false);
  assert.equal(S.getSave().coins, before + rewards.coins);
  assert.equal(S.getSave().mahirap, false, 'a lost voyage must not open Mahirap');
});

run('playthrough').then((failed) => {
  if (retried) console.log(`(the bot needed ${retried} retries across all runs)`);
  process.exitCode = failed ? 1 : 0;
});
