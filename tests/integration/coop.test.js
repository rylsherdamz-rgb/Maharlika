// Online co-op end to end: the real relay server (server/relay.mjs) on a free port, and the app's
// own HostLink and ClientLink talking through it over WebSockets, with the engine running on the
// host and the snapshots drawn on the joiners.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { sim, test, run, until } = require('./harness');
const E = sim('game/engine.js');
const { defaultLoadout } = sim('game/data.js');
const { HostLink, ClientLink } = sim('net/link.js');
const { relayTransport } = sim('net/relay.js');
const { encodeGame, decodeGame, blendGame } = sim('net/snapshot.js');
const { PROTOCOL_VERSION } = sim('net/protocol.js');

const RELAY = path.join(__dirname, '../../server/relay.mjs');
let relay = null;
let url = '';

/** Start the relay on a free port; `HEARTBEAT_MS` is short so dead sockets are found quickly. */
async function startRelay() {
  relay = spawn(process.execPath, [RELAY], { env: { ...process.env, PORT: '0', HEARTBEAT_MS: '150' }, stdio: ['ignore', 'pipe', 'inherit'] });
  const port = await new Promise((resolve, reject) => {
    relay.once('exit', (code) => reject(new Error(`the relay exited (${code})`)));
    relay.stdout.on('data', (b) => {
      const m = /listening on :(\d+)/.exec(String(b));
      if (m) resolve(Number(m[1]));
    });
  });
  url = `ws://127.0.0.1:${port}`;
}
async function stopRelay() {
  if (!relay) return;
  const p = new Promise((r) => relay.once('exit', r));
  relay.kill('SIGTERM');
  await p;
  relay = null;
}

const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';
let codes = 0;
const code = () => {
  const n = codes++;
  return LETTERS[n % 23] + 'QQ' + LETTERS[Math.floor(n / 23) % 23];
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** A host with an open room. */
async function hostRoom(hero = 'kidlat') {
  const room = code();
  const host = new HostLink(defaultLoadout(hero));
  host.errors = [];
  host.onError = (msg) => host.errors.push(msg);
  host.open(relayTransport(url), room);
  // the relay tells the host about joiners only once the host's own socket is open
  await pause(80);
  return { host, room };
}

function joiner(room, hero) {
  const c = new ClientLink();
  c.closed = null;
  c.starts = [];
  c.states = [];
  c.lefts = [];
  c.onLobby = (seats) => (c.seats = seats);
  c.onStart = (slot, heroes) => c.starts.push({ slot, heroes });
  c.onState = (s) => c.states.push(s);
  c.onLeft = (slot) => c.lefts.push(slot);
  c.onClose = (why) => (c.closed = why);
  c.join(room, defaultLoadout(hero), relayTransport(url));
  return c;
}

/** A phone running another build: the same hello, another protocol version. */
function otherBuild(room, v) {
  const out = { got: '', closed: false };
  const sock = relayTransport(url).createConnection({ host: room, port: 0 }, () => sock.write(JSON.stringify({ t: 'hello', loadout: defaultLoadout('liksi'), v }) + '\n'));
  sock.on('data', (d) => (out.got += d));
  sock.on('close', () => (out.closed = true));
  return out;
}

test('a host and three joiners fill a room; the lobby shows everyone, a fifth is turned away', async () => {
  const { host, room } = await hostRoom('kidlat');
  const a = joiner(room, 'liksi');
  await until(() => host.players() === 2, 3000, 'the first joiner');
  const b = joiner(room, 'mayumi');
  await until(() => host.players() === 3, 3000, 'the second joiner');
  const c = joiner(room, 'amihan');
  await until(() => host.players() === 4, 3000, 'all four players');
  await until(() => [a, b, c].every((j) => j.seats?.length === 4), 3000, 'every joiner to see the full lobby');
  assert.deepEqual(a.seats, ['kidlat', 'liksi', 'mayumi', 'amihan']);
  assert.deepEqual([a.slot, b.slot, c.slot], [1, 2, 3]);
  const d = joiner(room, 'banog');
  await until(() => d.closed, 3000, 'the fifth player to be refused');
  assert.equal(host.players(), 4);
  for (const j of [a, b, c]) j.close();
  host.close();
});

test('a full co-op run: joiners steer their heroes on the host and draw the host world', async () => {
  const { host, room } = await hostRoom('kidlat');
  const a = joiner(room, 'liksi');
  await until(() => host.players() === 2, 3000, 'the first joiner');
  const b = joiner(room, 'urduja');
  await until(() => host.players() === 3, 3000, 'two joiners');
  const loadouts = host.start();
  await until(() => a.starts.length && b.starts.length, 3000, 'the start message');
  assert.deepEqual(a.starts[0], { slot: 1, heroes: ['kidlat', 'liksi', 'urduja'] });
  const g = E.newGame(loadouts, { mode: 'voyage' }, 1);
  g.dialog = null;
  const startX = g.heroes[1].x;
  // a second of play at the game screen's own rates: the engine at 60 Hz, the network at 30
  for (let f = 0; f < 60; f++) {
    a.input({ mx: 1, my: 0, attack: true, skill: false, dodge: false, ult: false });
    b.input({ mx: 0, my: 1, attack: false, skill: false, dodge: false, ult: false });
    if (f % 2 === 0) {
      a.flush();
      b.flush();
      host.sendState(encodeGame(g, g.sounds));
    }
    await pause(5);
    E.update(g, host.takeInputs(), 1 / 60);
    g.sounds.length = 0;
  }
  await until(() => a.states.length >= 25 && b.states.length >= 25, 3000, 'snapshots on both joiners');
  assert.ok(g.heroes[1].x > startX + 20, `the joiner's hero did not walk (${startX} -> ${g.heroes[1].x})`);
  const seen = decodeGame(a.states[a.states.length - 1]);
  assert.deepEqual(
    seen.heroes.map((h) => h.def.id),
    ['kidlat', 'liksi', 'urduja'],
  );
  assert.ok(seen.grid.length > 0, 'the map was not rebuilt from the room name');
  assert.ok(Math.abs(seen.heroes[1].x - g.heroes[1].x) < 30, 'the joiner sees its hero far from where the host has it');
  // between two snapshots, things slide rather than jump
  const s1 = decodeGame(a.states[a.states.length - 3]);
  const s2 = decodeGame(a.states[a.states.length - 2]);
  const mid = blendGame(s1, s2, 0.5);
  assert.ok(Math.abs(mid.heroes[1].x - (s1.heroes[1].x + s2.heroes[1].x) / 2) < 0.01);
  // a joiner picks a blessing and moves the dialogue on, through the host
  const picks = [];
  const left = [];
  let advanced = 0;
  host.bind({ onChoose: (slot, id) => picks.push([slot, id]), onAdvance: () => advanced++, onLeft: (slot) => left.push(slot), onError: () => {} });
  a.choose('tibay');
  a.advance();
  await until(() => picks.length && advanced, 3000, 'the blessing and the dialogue tap');
  assert.deepEqual(picks, [[1, 'tibay']]);
  // a joiner who leaves mid-voyage is gone for the host and for the other joiner
  a.close();
  await until(() => left.length && b.lefts.length, 3000, 'news of the joiner leaving');
  assert.deepEqual(left, [1]);
  assert.deepEqual(b.lefts, [1]);
  E.playerLeft(g, 1);
  assert.ok(g.heroes[1].down || g.heroes[1].gone, 'the departed hero still stands');
  // the host closes the game: the last joiner is told
  host.close();
  await until(() => b.closed, 3000, 'the joiner to hear the host closed');
  assert.match(b.closed, /host closed/i);
});

test('a joiner leaving the lobby frees the seat for the next', async () => {
  const { host, room } = await hostRoom();
  const a = joiner(room, 'liksi');
  await until(() => host.players() === 2);
  a.close();
  await until(() => host.players() === 1, 3000, 'the seat to free');
  const b = joiner(room, 'alon');
  await until(() => host.players() === 2 && b.slot === 1, 3000, 'the next joiner to take seat 1');
  b.close();
  host.close();
});

test('wrong codes, taken codes and other versions are refused with a reason', async () => {
  const lost = joiner('ZZZZ', 'liksi');
  await until(() => lost.closed, 3000, 'a refusal for a code nobody hosts');
  assert.match(lost.closed, /No game with that code/);

  const { host, room } = await hostRoom();
  const twin = new HostLink(defaultLoadout('liksi'));
  const errs = [];
  twin.onError = (m) => errs.push(m);
  twin.open(relayTransport(url), room);
  await until(() => errs.length, 3000, 'the second host to be refused');
  await pause(100);
  assert.equal(errs.length, 1, `one refusal, said once: ${errs.join(' | ')}`);
  assert.match(errs[0], /taken/);

  const old = otherBuild(room, PROTOCOL_VERSION - 1);
  await until(() => old.closed, 3000, 'the old build to be sent away');
  assert.match(old.got, /"t":"version"/);
  assert.equal(host.players(), 1);
  host.close();
});

test('the room shuts when the relay goes away, and everyone is told once', async () => {
  const { host, room } = await hostRoom();
  const a = joiner(room, 'liksi');
  await until(() => host.players() === 2);
  host.start();
  await stopRelay();
  await until(() => host.errors.length && a.closed, 3000, 'both ends to notice');
  await pause(100);
  assert.match(host.errors[0], /Lost the online server/);
  assert.equal(host.errors.length, 1);
  host.close();
  await startRelay();
});

test('closing a room on purpose is not reported as an error', async () => {
  const { host } = await hostRoom();
  host.close();
  await pause(150);
  assert.deepEqual(host.errors, []);
});

test('a phone that drops silently loses its room, and the code can be hosted again', async () => {
  const WS = require(require.resolve('ws', { paths: [path.dirname(RELAY)] }));
  const room = code();
  const ghost = new WS(`${url}/?role=host&room=${room}`);
  await new Promise((r) => ghost.once('open', r));
  // the phone is gone: its socket stays open, but nothing it is sent is read, so no ping is answered
  ghost._socket.pause();
  let refused = true;
  for (let i = 0; i < 20 && refused; i++) {
    await pause(100);
    const next = new HostLink(defaultLoadout('kidlat'));
    let err = null;
    next.onError = (m) => (err = m);
    next.open(relayTransport(url), room);
    await pause(80);
    refused = !!err;
    next.close();
  }
  ghost.terminate();
  assert.equal(refused, false, 'the dead host still holds its room code');
});

test('a busy four-player frame stays well under the relay limit', () => {
  const g = E.newGame(['kidlat', 'liksi', 'mayumi', 'amihan'].map((h) => defaultLoadout(h)), { mode: 'endless' }, 2);
  for (let i = 0; i < 300; i++) E.shoot(g, 100 + (i % 50), 100, i, 120, 1, i % 2 === 0, 'shot_spirit', 4, true);
  for (let i = 0; i < 200; i++) E.addText(g, 100, 100, `${i}!`, '#fff', true);
  const line = `{"t":"state","g":${encodeGame(g, [])}}\n`;
  const frame = JSON.stringify({ t: 'data', id: '1', d: line });
  assert.ok(frame.length < 128 * 1024, `a frame of ${frame.length} bytes`);
  const back = decodeGame(JSON.parse(line).g);
  assert.equal(back.bullets.length, g.bullets.length);
  assert.deepEqual(Object.keys(back.bullets[0]).sort(), ['id', 'r', 'sprite', 'vx', 'vy', 'x', 'y']);
});

(async () => {
  await startRelay();
  let failed = 1;
  try {
    failed = await run('co-op over the relay');
  } finally {
    await stopRelay();
  }
  process.exit(failed ? 1 : 0);
})();
