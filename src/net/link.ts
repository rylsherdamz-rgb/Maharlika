import * as Network from 'expo-network';
import type { BoonId, HeroId, Loadout } from '../game/data';
import type { Input } from '../game/engine';
import { ClientMsg, HostMsg, lineReader, MAX_PLAYERS, PORT, PROTOCOL_VERSION } from './protocol';
import { getTcp, TcpLib, TcpServer, TcpSocket } from './tcp';

/** Co-op needs the TCP module, which ships in installed builds (EAS / dev build) but not Expo Go or web. */
export function coopAvailable() {
  return getTcp() !== null;
}

/** This phone's address on the home Wi-Fi, e.g. "192.168.1.23". */
export async function localAddress(): Promise<string | null> {
  try {
    const ip = await Network.getIpAddressAsync();
    return ip && ip !== '0.0.0.0' ? ip : null;
  } catch {
    return null;
  }
}

function send(sock: TcpSocket, msg: ClientMsg | HostMsg) {
  try {
    sock.write(JSON.stringify(msg) + '\n');
  } catch {
    // a dead socket is noticed by its 'close' event
  }
}

export interface FoundGame {
  address: string;
  hero: HeroId; // the host's hero
  players: number;
  open: boolean;
}

/** Every other address on this phone's home network ("192.168.1.x"). */
export function neighbours(ip: string): string[] {
  const prefix = ip.slice(0, ip.lastIndexOf('.') + 1);
  const out: string[] = [];
  for (let i = 1; i < 255; i++) if (prefix + i !== ip) out.push(prefix + i);
  return out;
}

/**
 * Look for hosts by knocking on the game's port at each address, a batch at a time.
 * Most addresses are empty and simply time out. Returns a function that stops the search.
 */
export function findGames(addresses: string[], onFound: (g: FoundGame) => void, onDone: () => void, batch = 32, waitMs = 900) {
  const tcp = getTcp();
  let stopped = false;
  const open = new Set<TcpSocket>();
  if (!tcp) {
    onDone();
    return () => {};
  }
  const knock = (address: string) =>
    new Promise<void>((resolve) => {
      let done = false;
      let sock: TcpSocket | null = null;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (sock) {
          open.delete(sock);
          sock.destroy();
        }
        resolve();
      };
      const timer = setTimeout(finish, waitMs);
      try {
        sock = tcp.createConnection({ host: address, port: PORT, connectTimeout: waitMs }, () => sock && send(sock, { t: 'probe' }));
      } catch {
        finish();
        return;
      }
      open.add(sock);
      sock.setEncoding('utf8');
      sock.on(
        'data',
        lineReader((line) => {
          try {
            const msg = JSON.parse(line) as HostMsg;
            if (msg.t === 'here' && msg.v === PROTOCOL_VERSION && !stopped) onFound({ address, hero: msg.hero, players: msg.players, open: msg.open });
          } catch {
            // not a Maharlika host
          }
          finish();
        }),
      );
      sock.on('error', finish);
      sock.on('close', finish);
    });
  (async () => {
    for (let i = 0; i < addresses.length && !stopped; i += batch) await Promise.all(addresses.slice(i, i + batch).map(knock));
    if (!stopped) onDone();
  })();
  return () => {
    stopped = true;
    for (const s of open) s.destroy();
    open.clear();
  };
}

const idle = (): Input => ({ mx: 0, my: 0, attack: false, skill: false, dodge: false });

/**
 * The host phone: runs the game and owns the truth. Joiners send their controls;
 * the host sends back the whole world every tick.
 */
export class HostLink {
  readonly role = 'host';
  /** What each lobby seat brings; seat 0 is the host. */
  seats: (Loadout | null)[];
  /** Seat -> game slot, fixed when the game starts. */
  private slotOf = new Map<number, number>();
  private socks = new Map<number, TcpSocket>();
  private server: TcpServer | null = null;
  /** Latest controls per game slot. */
  inputs: Input[] = [];
  onLobby?: (seats: (HeroId | null)[]) => void;
  onChoose?: (slot: number, id: BoonId) => void;
  onAdvance?: () => void;
  onLeft?: (slot: number) => void;
  onError?: (msg: string) => void;
  started = false;

  constructor(host: Loadout) {
    this.seats = [host];
  }

  /** Listen on the home Wi-Fi, or (with the relay transport) in the online room `room`. */
  open(tcp: TcpLib | null = getTcp(), room = '0.0.0.0') {
    if (!tcp) {
      this.onError?.('Co-op needs the installed app (not Expo Go or web).');
      return;
    }
    this.server = tcp.createServer((sock) => this.accept(sock));
    this.server.on('error', (e) => this.onError?.(`Could not host: ${e.message}`));
    this.server.listen({ port: PORT, host: room });
  }

  private accept(sock: TcpSocket) {
    sock.setEncoding('utf8');
    sock.setNoDelay(true);
    let seat = -1;
    sock.on(
      'data',
      lineReader((line) => {
        let msg: ClientMsg;
        try {
          msg = JSON.parse(line);
        } catch {
          return;
        }
        if (msg.t === 'probe') {
          send(sock, { t: 'here', hero: this.seats[0]!.hero, players: this.players(), open: !this.started && this.seats.length < MAX_PLAYERS, v: PROTOCOL_VERSION });
          return;
        }
        if (msg.t === 'hello') {
          if (seat >= 0) return; // already seated: a repeated hello must not take a second seat
          if (msg.v !== PROTOCOL_VERSION) {
            send(sock, { t: 'version' });
            sock.destroy();
            return;
          }
          const free = this.seats.findIndex((s, i) => i > 0 && s === null);
          seat = free > 0 ? free : this.seats.length;
          if (this.started || seat >= MAX_PLAYERS) {
            send(sock, { t: 'full' });
            sock.destroy();
            return;
          }
          this.seats[seat] = msg.loadout;
          this.socks.set(seat, sock);
          send(sock, { t: 'welcome', slot: seat });
          this.lobbyChanged();
          return;
        }
        if (seat < 0) return;
        const slot = this.slotOf.get(seat);
        if (slot === undefined) return;
        if (msg.t === 'input') {
          const cur = this.inputs[slot] ?? idle();
          // skill and dodge are presses: keep them set until the engine uses them
          this.inputs[slot] = { mx: msg.mx, my: msg.my, attack: msg.a, skill: cur.skill || msg.s, dodge: cur.dodge || msg.d, ult: cur.ult || msg.u };
        } else if (msg.t === 'choose') this.onChoose?.(slot, msg.id);
        else if (msg.t === 'advance') this.onAdvance?.();
      }),
    );
    const drop = () => {
      if (seat < 0 || this.socks.get(seat) !== sock) return;
      this.socks.delete(seat);
      const slot = this.slotOf.get(seat);
      if (this.started && slot !== undefined) {
        this.inputs[slot] = idle();
        this.onLeft?.(slot);
        this.broadcast({ t: 'left', slot });
      } else {
        this.seats[seat] = null;
        this.lobbyChanged();
      }
    };
    sock.on('close', drop);
    sock.on('error', drop);
  }

  private lobbyChanged() {
    // trim empty seats at the end so the list stays tidy
    while (this.seats.length > 1 && this.seats[this.seats.length - 1] === null) this.seats.pop();
    const heroes = this.seats.map((s) => s?.hero ?? null);
    this.broadcast({ t: 'lobby', heroes });
    this.onLobby?.(heroes);
  }

  /** The game screen takes over the in-game events once play starts. */
  bind(handlers: Pick<HostLink, 'onChoose' | 'onAdvance' | 'onLeft' | 'onError'>) {
    Object.assign(this, handlers);
  }

  players() {
    return this.seats.filter((s) => s !== null).length;
  }

  /** Close the lobby: pack the seated players into game slots and tell everyone their slot. */
  start(): Loadout[] {
    this.started = true;
    const loadouts: Loadout[] = [];
    this.seats.forEach((lo, seat) => {
      if (!lo) return;
      this.slotOf.set(seat, loadouts.length);
      loadouts.push(lo);
    });
    this.inputs = loadouts.map(idle);
    const heroes = loadouts.map((l) => l.hero);
    for (const [seat, sock] of this.socks) send(sock, { t: 'start', slot: this.slotOf.get(seat)!, heroes });
    return loadouts;
  }

  broadcast(msg: HostMsg) {
    const line = JSON.stringify(msg) + '\n';
    for (const sock of this.socks.values()) {
      try {
        sock.write(line);
      } catch {
        // dropped on 'close'
      }
    }
  }

  /**
   * Send the world (encodeGame's JSON) to every joiner. It is spliced into the message as JSON,
   * not wrapped as a string, so its quotes are not escaped again on the way: busy frames were
   * nearly doubling in size, past what the online relay accepts.
   */
  sendState(json: string) {
    const line = `{"t":"state","g":${json}}\n`;
    for (const sock of this.socks.values()) {
      try {
        sock.write(line);
      } catch {
        // dropped on 'close'
      }
    }
  }

  /** Hand over the controls the engine should use this frame. */
  takeInputs(): Input[] {
    const out = this.inputs.map((i) => ({ ...i }));
    for (const i of this.inputs) i.skill = i.dodge = i.ult = false;
    return out;
  }

  close() {
    for (const sock of this.socks.values()) sock.destroy();
    this.socks.clear();
    try {
      this.server?.close();
    } catch {
      // already closed
    }
    this.server = null;
  }
}

/** A joining phone: sends its controls, draws whatever the host says the world looks like. */
export class ClientLink {
  readonly role = 'client';
  private sock: TcpSocket | null = null;
  slot = -1;
  seats: (HeroId | null)[] = [];
  onLobby?: (seats: (HeroId | null)[], slot: number) => void;
  onStart?: (slot: number, heroes: HeroId[]) => void;
  onState?: (state: object) => void;
  onLeft?: (slot: number) => void;
  onClose?: (reason: string) => void;
  private closed = false;
  private pending = { skill: false, dodge: false, ult: false };

  /** `host` is an address on the Wi-Fi, or an online room code when `tcp` is the relay. */
  join(host: string, loadout: Loadout, tcp: TcpLib | null = getTcp()) {
    if (!tcp) {
      this.onClose?.('Co-op needs the installed app (not Expo Go or web).');
      return;
    }
    const sock = tcp.createConnection({ host, port: PORT, connectTimeout: 5000 }, () => {
      sock.setNoDelay(true);
      send(sock, { t: 'hello', loadout, v: PROTOCOL_VERSION });
    });
    this.sock = sock;
    sock.setEncoding('utf8');
    let reason = 'The host closed the game.';
    sock.on(
      'data',
      lineReader((line) => {
        let msg: HostMsg;
        try {
          msg = JSON.parse(line);
        } catch {
          return;
        }
        switch (msg.t) {
          case 'welcome':
            this.slot = msg.slot;
            break;
          case 'lobby':
            this.seats = msg.heroes;
            this.onLobby?.(msg.heroes, this.slot);
            break;
          case 'start':
            this.slot = msg.slot;
            this.onStart?.(msg.slot, msg.heroes);
            break;
          case 'state':
            this.onState?.(msg.g);
            break;
          case 'left':
            this.onLeft?.(msg.slot);
            break;
          case 'full':
            reason = 'That game is full or already sailing.';
            break;
          case 'version':
            reason = 'The host has a different version of Maharlika.';
            break;
        }
      }),
    );
    const end = (why?: string) => {
      if (this.closed) return;
      this.closed = true;
      this.onClose?.(why ?? reason);
    };
    sock.on('close', () => end());
    sock.on('error', (e) => end(this.slot < 0 ? `Could not reach ${host}: ${e.message}` : undefined));
  }

  /** The game screen takes over the in-game events once play starts. */
  bind(handlers: Pick<ClientLink, 'onState' | 'onClose'>) {
    Object.assign(this, handlers);
  }

  /** Called every frame; presses are remembered until the next send. */
  input(i: Input) {
    if (i.skill) this.pending.skill = true;
    if (i.dodge) this.pending.dodge = true;
    if (i.ult) this.pending.ult = true;
    this.last = i;
  }
  private last: Input = idle();

  /** Send the controls (call on the network tick). */
  flush() {
    if (!this.sock) return;
    const i = this.last;
    send(this.sock, { t: 'input', mx: Math.round(i.mx * 100) / 100, my: Math.round(i.my * 100) / 100, a: i.attack, s: this.pending.skill, d: this.pending.dodge, u: this.pending.ult });
    this.pending = { skill: false, dodge: false, ult: false };
  }

  choose(id: BoonId) {
    if (this.sock) send(this.sock, { t: 'choose', id });
  }

  advance() {
    if (this.sock) send(this.sock, { t: 'advance' });
  }

  close() {
    this.closed = true;
    this.sock?.destroy();
    this.sock = null;
  }
}

export type Link = HostLink | ClientLink;
