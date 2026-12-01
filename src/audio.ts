import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Platform } from 'react-native';
import type { SoundId } from './game/engine';
import { SOUNDS } from './sounds';

export type Track = 'title' | 'islands' | 'apayao' | 'cave' | 'boss' | 'bakunawa' | 'omen';

/** Loops for each track: the islands and the serpent from generate_sounds.py, the rest from generate_audio.py. */
const TRACKS: Record<Track, number> = {
  title: require('../assets/audio/music_title.mp3'),
  islands: SOUNDS.music_islands,
  apayao: SOUNDS.music_apayao,
  omen: SOUNDS.music_omen,
  cave: require('../assets/audio/music_cave.mp3'),
  boss: require('../assets/audio/music_boss.mp3'),
  bakunawa: SOUNDS.music_bakunawa,
};

/** Mix levels: rapid-fire sounds sit lower so they don't bury the boss. */
const VOLUME: Partial<Record<SoundId, number>> = {
  hit: 0.45,
  shot: 0.3,
  gun: 0.5,
  tap: 0.22,
  page: 0.35,
  shatter: 0.55,
  zap: 0.4,
  cry: 0.45,
  title: 0.55,
  rare: 0.6,
  bow: 0.5,
  dart: 0.45,
  orb: 0.45,
  slash: 0.55,
  coin: 0.35,
  light: 0.35,
  dodge: 0.6,
};
/** Sounds that can fire many times a second get a few players so they overlap instead of cutting off. */
const POOLED: SoundId[] = ['hit', 'shot', 'gun', 'bow', 'dart', 'orb', 'slash', 'coin', 'light'];
const MIN_GAP_MS = 45;
/** Effects from generate_audio.py that the older set lacks. */
const EXTRA: Partial<Record<SoundId, number>> = {
  click: require('../assets/audio/sfx_click.mp3'),
  relic: require('../assets/audio/sfx_relic.mp3'),
  chest: require('../assets/audio/sfx_chest.mp3'),
  levelup: require('../assets/audio/sfx_levelup.mp3'),
  crit: require('../assets/audio/sfx_cannon.mp3'),
};
let musicVolume = 0.4;

const pools = new Map<SoundId, { players: AudioPlayer[]; next: number; last: number }>();
const music = new Map<Track, AudioPlayer>();
let current: Track | null = null;
let muted = false;
let ready = false;
// Browsers refuse to start audio before the player has touched the page.
let unlocked = Platform.OS !== 'web';

/** Create every player once. Audio must never take the game down, so a failure just leaves it silent. */
export function initAudio() {
  if (ready) return;
  ready = true;
  if (!unlocked && typeof window !== 'undefined') {
    const unlock = () => {
      unlocked = true;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      const p = current ? music.get(current) : undefined;
      if (p && !muted) restart(p);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }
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
    for (const id of Object.keys(EXTRA) as SoundId[]) {
      const p = createAudioPlayer(EXTRA[id]!);
      p.volume = id === 'click' ? 0.4 : id === 'crit' ? 0.35 : 0.7;
      pools.set(id, { players: [p], next: 0, last: 0 });
    }
    for (const t of Object.keys(TRACKS) as Track[]) {
      const p = createAudioPlayer(TRACKS[t]);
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
    if (p && !muted && unlocked) restart(p);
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
