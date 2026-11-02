import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { SoundId } from './game/engine';
import { SOUNDS } from './sounds';

export type Track = 'islands' | 'bakunawa';

/** Mix levels: rapid-fire sounds sit lower so they don't bury the boss. */
const VOLUME: Partial<Record<SoundId, number>> = {
  hit: 0.45,
  shot: 0.3,
  bow: 0.5,
  dart: 0.45,
  orb: 0.45,
  slash: 0.55,
  coin: 0.35,
  light: 0.35,
  dodge: 0.6,
};
/** Sounds that can fire many times a second get a few players so they overlap instead of cutting off. */
const POOLED: SoundId[] = ['hit', 'shot', 'bow', 'dart', 'orb', 'slash', 'coin', 'light'];
const MIN_GAP_MS = 45;
let musicVolume = 0.4;

const pools = new Map<SoundId, { players: AudioPlayer[]; next: number; last: number }>();
const music = new Map<Track, AudioPlayer>();
let current: Track | null = null;
let muted = false;
let ready = false;

/** Create every player once. Audio must never take the game down, so a failure just leaves it silent. */
export function initAudio() {
  if (ready) return;
  ready = true;
  try {
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => {});
    for (const key of Object.keys(SOUNDS) as (keyof typeof SOUNDS)[]) {
      if (!key.startsWith('sfx_')) continue;
      const id = key.slice(4) as SoundId;
      const n = POOLED.includes(id) ? 3 : 1;
      const players = Array.from({ length: n }, () => {
        const p = createAudioPlayer(SOUNDS[key]);
        p.volume = VOLUME[id] ?? 0.8;
        p.shouldCorrectPitch = false; // a faster rate should also sound higher
        return p;
      });
      pools.set(id, { players, next: 0, last: 0 });
    }
    for (const t of ['islands', 'bakunawa'] as Track[]) {
      const p = createAudioPlayer(SOUNDS[`music_${t}`]);
      p.loop = true;
      p.volume = musicVolume;
      music.set(t, p);
    }
  } catch {
    pools.clear();
    music.clear();
  }
}

function restart(p: AudioPlayer) {
  p.seekTo(0)
    .then(() => p.play())
    .catch(() => {});
}

export function playSound(id: SoundId) {
  if (muted) return;
  const pool = pools.get(id);
  if (!pool) return;
  const now = Date.now();
  if (now - pool.last < MIN_GAP_MS) return;
  pool.last = now;
  const p = pool.players[pool.next];
  pool.next = (pool.next + 1) % pool.players.length;
  try {
    // a small pitch wobble so rapid repeats sound like many blows, not one sample on a loop
    if (POOLED.includes(id)) p.setPlaybackRate(0.92 + Math.random() * 0.16);
    restart(p);
  } catch {
    // a sound that fails to play is skipped
  }
}

/** Switch the music loop; null stops it. */
export function playMusic(track: Track | null) {
  if (track === current) return;
  try {
    if (current) music.get(current)?.pause();
    current = track;
    const p = track ? music.get(track) : undefined;
    if (p && !muted) restart(p);
  } catch {
    // the game goes on without music
  }
}

export function isMuted() {
  return muted;
}

export function setMuted(m: boolean) {
  muted = m;
  try {
    const p = current ? music.get(current) : undefined;
    if (m) p?.pause();
    else p?.play();
  } catch {
    // ignore
  }
}

/** Music loudness, 0..1 (sound effects keep their own mix). */
export function setMusicLevel(v: number) {
  musicVolume = v;
  try {
    for (const p of music.values()) p.volume = v;
  } catch {
    // ignore
  }
}
