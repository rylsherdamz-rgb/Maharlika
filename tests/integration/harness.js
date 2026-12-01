// Shared pieces for the integration tests: a tiny async test runner, and stand-ins for the two
// native modules the save file and co-op import, so they run under plain Node.
const Module = require('node:module');
const path = require('node:path');

/** AsyncStorage kept in memory; `storage.items` is the phone's disk. */
const storage = {
  items: new Map(),
  failWrites: false,
  async getItem(k) {
    return storage.items.has(k) ? storage.items.get(k) : null;
  },
  async setItem(k, v) {
    if (storage.failWrites) throw new Error('disk full');
    storage.items.set(k, String(v));
  },
  async removeItem(k) {
    storage.items.delete(k);
  },
};

const STUBS = {
  '@react-native-async-storage/async-storage': { __esModule: true, default: storage },
  'expo-network': { __esModule: true, getIpAddressAsync: async () => '192.168.1.20' },
};
const load = Module._load;
Module._load = function (request, ...rest) {
  if (request in STUBS) return STUBS[request];
  return load.call(this, request, ...rest);
};

const SIM = path.join(__dirname, '../../.sim');
const sim = (p) => require(path.join(SIM, p));

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

/** Run the queued tests in order; returns how many failed. */
async function run(title) {
  console.log(title);
  let failed = 0;
  for (const t of tests) {
    const start = Date.now();
    try {
      await t.fn();
      console.log(`  ok  ${t.name}  (${((Date.now() - start) / 1000).toFixed(1)}s)`);
    } catch (e) {
      failed++;
      console.log(`  FAIL  ${t.name}\n${String(e?.stack ?? e).replace(/^/gm, '        ')}`);
    }
  }
  console.log(`${tests.length - failed} passed${failed ? `, ${failed} failed` : ''}\n`);
  tests.length = 0;
  return failed;
}

/** Resolve once `check()` is true, or fail after `ms`. */
async function until(check, ms = 3000, what = 'condition') {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await new Promise((r) => setTimeout(r, 10));
  }
}

module.exports = { storage, sim, test, run, until };
