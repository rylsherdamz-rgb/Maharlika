// Maharlika online co-op relay.
//
// Forwards text between the host of a room and the players who join it by its four-letter
// code. It knows nothing about the game: the host phone still runs everything.
//
//   cd server && npm install && npm start          # listens on $PORT (default 8080)
//
// Deploy it anywhere that runs Node and allows WebSockets (Render, Fly.io, Railway, a VPS),
// then build the app with EXPO_PUBLIC_RELAY_URL=wss://your-relay-host, or type the address
// into the ONLINE tab of the co-op screen.
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT ?? 8080);
const MAX_PEERS = 3; // the host plus three joiners
const MAX_MESSAGE = 64 * 1024;

/** room code -> { host, peers: Map<id, socket>, next } */
const rooms = new Map();

const http = createServer((req, res) => {
  // a plain GET is a health check for hosting providers
  res.writeHead(200, { 'content-type': 'text/plain' });
  res.end(`maharlika relay: ${rooms.size} room(s) open\n`);
});
const wss = new WebSocketServer({ server: http, maxPayload: MAX_MESSAGE });

const send = (ws, msg) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(msg));
const fail = (ws, msg) => {
  send(ws, { t: 'error', msg });
  ws.close();
};

wss.on('connection', (ws, req) => {
  const url = new URL(req.url ?? '/', 'http://relay');
  const role = url.searchParams.get('role');
  const code = (url.searchParams.get('room') ?? '').toUpperCase();
  if (!/^[A-Z]{4}$/.test(code)) return fail(ws, 'Room codes are four letters.');

  if (role === 'host') {
    if (rooms.has(code)) return fail(ws, 'That room code is taken. Try again.');
    const room = { host: ws, peers: new Map(), next: 1 };
    rooms.set(code, room);
    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }
      if (msg.t === 'data') {
        const peer = room.peers.get(msg.id);
        if (peer) send(peer, { t: 'data', d: msg.d });
      } else if (msg.t === 'kick') {
        room.peers.get(msg.id)?.close();
      }
    });
    ws.on('close', () => {
      rooms.delete(code);
      for (const peer of room.peers.values()) peer.close();
    });
    return;
  }

  if (role === 'join') {
    const room = rooms.get(code);
    if (!room) return fail(ws, 'No game with that code. Check the letters on the host phone.');
    if (room.peers.size >= MAX_PEERS) return fail(ws, 'That game is full.');
    const id = String(room.next++);
    room.peers.set(id, ws);
    send(room.host, { t: 'open', id });
    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }
      if (msg.t === 'data') send(room.host, { t: 'data', id, d: msg.d });
    });
    ws.on('close', () => {
      room.peers.delete(id);
      send(room.host, { t: 'close', id });
    });
    return;
  }

  fail(ws, 'Unknown role.');
});

http.listen(PORT, () => console.log(`maharlika relay listening on :${PORT}`));
