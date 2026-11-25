import type { TcpLib, TcpServer, TcpSocket } from './tcp';

/**
 * Online co-op through a relay server (server/relay.mjs). The relay forwards text between the
 * host of a room and the players who join it by its code. This file dresses those WebSocket
 * connections up as the TCP sockets the Wi-Fi co-op already uses, so HostLink and ClientLink
 * work unchanged. WebSockets are built into React Native and browsers: online co-op runs in
 * Expo Go and on the web too.
 *
 * Relay messages (JSON):
 *   host <- relay  { t: 'open', id } | { t: 'data', id, d } | { t: 'close', id } | { t: 'error', msg }
 *   host -> relay  { t: 'data', id, d } | { t: 'kick', id }
 *   join <- relay  { t: 'data', d } | { t: 'error', msg }
 *   join -> relay  { t: 'data', d }
 */

type Handler = (...args: never[]) => void;

/** The tiny event emitter the socket interface needs. */
class Emitter {
  private handlers = new Map<string, Handler[]>();
  on(event: string, cb: Handler) {
    this.handlers.set(event, [...(this.handlers.get(event) ?? []), cb]);
    return this;
  }
  emit(event: string, ...args: unknown[]) {
    for (const cb of this.handlers.get(event) ?? []) (cb as (...a: unknown[]) => void)(...args);
  }
}

class RelaySocket extends Emitter implements TcpSocket {
  closed = false;
  constructor(
    private sendFn: (d: string) => void,
    private destroyFn: () => void,
  ) {
    super();
  }
  setEncoding() {
    return this;
  }
  setNoDelay() {
    return this;
  }
  write(d: string) {
    if (!this.closed) this.sendFn(d);
    return true;
  }
  destroy() {
    if (this.closed) return;
    this.closed = true;
    this.destroyFn();
    this.emit('close');
  }
  /** The far end went away. */
  ended() {
    if (this.closed) return;
    this.closed = true;
    this.emit('close');
  }
}

function roomUrl(server: string, role: 'host' | 'join', room: string) {
  const base = server.replace(/\/+$/, '');
  return `${base}/?role=${role}&room=${encodeURIComponent(room.toUpperCase())}`;
}

/** A transport for one online room on the relay at `server` (e.g. "wss://maharlika-relay.example.com"). */
export function relayTransport(server: string): TcpLib {
  return {
    createServer(onConnection: (socket: TcpSocket) => void): TcpServer {
      let ws: WebSocket | null = null;
      const peers = new Map<string, RelaySocket>();
      const errors: ((e: Error) => void)[] = [];
      let failed = false;
      // one error per room: a refused or dropped connection also closes, and that is the same failure
      const fail = (msg: string) => {
        if (failed) return;
        failed = true;
        errors.forEach((cb) => cb(new Error(msg)));
      };
      return {
        listen(opts: { port: number; host: string }) {
          // for the relay, the "host" is the room code
          ws = new WebSocket(roomUrl(server, 'host', opts.host));
          ws.onmessage = (ev) => {
            let msg: { t: string; id?: string; d?: string; msg?: string };
            try {
              msg = JSON.parse(String(ev.data));
            } catch {
              return;
            }
            if (msg.t === 'open' && msg.id) {
              const id = msg.id;
              const sock = new RelaySocket(
                (d) => ws?.send(JSON.stringify({ t: 'data', id, d })),
                () => ws?.send(JSON.stringify({ t: 'kick', id })),
              );
              peers.set(id, sock);
              onConnection(sock);
            } else if (msg.t === 'data' && msg.id) {
              peers.get(msg.id)?.emit('data', msg.d ?? '');
            } else if (msg.t === 'close' && msg.id) {
              peers.get(msg.id)?.ended();
              peers.delete(msg.id);
            } else if (msg.t === 'error') {
              fail(msg.msg ?? 'The relay refused the room.');
            }
          };
          ws.onerror = () => fail(`Could not reach the online server at ${server}.`);
          const mine = ws;
          ws.onclose = () => {
            for (const p of peers.values()) p.ended();
            peers.clear();
            // the host closed the room itself, or the relay went away under it
            if (ws === mine) fail('Lost the online server. The room is closed.');
          };
          return this;
        },
        on(event: 'error', cb: (err: Error) => void) {
          if (event === 'error') errors.push(cb);
          return this;
        },
        close() {
          const closing = ws;
          ws = null;
          closing?.close();
        },
      };
    },
    createConnection(opts: { host: string; port: number }, onConnect: () => void): TcpSocket {
      const ws = new WebSocket(roomUrl(server, 'join', opts.host));
      const sock = new RelaySocket(
        (d) => ws.readyState === 1 && ws.send(JSON.stringify({ t: 'data', d })),
        () => ws.close(),
      );
      ws.onopen = () => onConnect();
      ws.onmessage = (ev) => {
        let msg: { t: string; d?: string; msg?: string };
        try {
          msg = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        if (msg.t === 'data') sock.emit('data', msg.d ?? '');
        else if (msg.t === 'error') sock.emit('error', new Error(msg.msg ?? 'No game with that code.'));
      };
      ws.onerror = () => sock.emit('error', new Error(`Could not reach the online server at ${server}.`));
      ws.onclose = () => sock.ended();
      return sock;
    },
  };
}

/** Four letters that are hard to misread aloud or on screen. */
export function newRoomCode() {
  const letters = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  return Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
}

/** The relay to use: the one saved in settings, or the one this build was made with. */
export const DEFAULT_RELAY = process.env.EXPO_PUBLIC_RELAY_URL ?? '';
