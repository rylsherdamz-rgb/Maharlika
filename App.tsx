import { NotoSansTagalog_400Regular } from '@expo-google-fonts/noto-sans-tagalog';
import { PixelifySans_500Medium, PixelifySans_700Bold, useFonts } from '@expo-google-fonts/pixelify-sans';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { setMuted } from './src/audio';
import { ModeId, nextLevel, Run } from './src/game/campaign';
import { Loadout } from './src/game/data';
import { ENDING, EPILOGUE, INTRO } from './src/game/story';
import type { Link } from './src/net/link';
import { getSave, levelOpen, loadSave, loadoutFor, recordRun, RunRewards } from './src/save';
import CampaignScreen from './src/screens/CampaignScreen';
import CodexScreen from './src/screens/CodexScreen';
import CoopScreen, { CoopStart } from './src/screens/CoopScreen';
import GameScreen from './src/screens/GameScreen';
import ResultScreen, { RunStats } from './src/screens/ResultScreen';
import SelectScreen from './src/screens/SelectScreen';
import ShopScreen from './src/screens/ShopScreen';
import StoryScreen from './src/screens/StoryScreen';
import TitleScreen from './src/screens/TitleScreen';

type Screen =
  | { name: 'title' }
  | { name: 'intro'; then: 'title' | 'campaign' }
  | { name: 'campaign' }
  | { name: 'select'; run: Run | null } // null: picking a hero to join someone else's crew
  | { name: 'coop'; loadout: Loadout; run: Run | null }
  | { name: 'game'; loadouts: Loadout[]; run: Run; slot: number; link?: Link; key: number }
  | { name: 'result'; stats: RunStats; rewards: RunRewards; loadout: Loadout }
  | { name: 'ending'; stats: RunStats; rewards: RunRewards; loadout: Loadout }
  | { name: 'shop' }
  | { name: 'codex'; entry?: string; back: Screen };

export default function App() {
  const [fontsLoaded] = useFonts({ PixelifySans_500Medium, PixelifySans_700Bold, NotoSansTagalog_400Regular });
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<Screen>({ name: 'title' });
  const [runs, setRuns] = useState(0);

  useEffect(() => {
    loadSave().then(() => {
      setMuted(getSave().muted);
      setReady(true);
    });
  }, []);

  const play = (loadouts: Loadout[], run: Run, slot = 0, link?: Link) => {
    setRuns((r) => r + 1);
    setScreen({ name: 'game', loadouts, run, slot, link, key: runs + 1 });
  };

  const openMode = (id: ModeId) => {
    if (id === 'campaign') setScreen(getSave().levels['1-1'] ? { name: 'campaign' } : { name: 'intro', then: 'campaign' });
    else setScreen({ name: 'select', run: id === 'voyage' ? { mode: 'voyage' } : id === 'endless' ? { mode: 'endless' } : { mode: 'bossrush' } });
  };

  const finish = (stats: RunStats, loadout: Loadout) => {
    const rewards = recordRun(stats.run, { victory: stats.victory, coins: stats.coins, time: stats.time, hurts: stats.hurts, players: stats.players, wave: stats.wave });
    // the story's ending plays after the Bakunawa falls: the voyage, or the last campaign island
    const finale = stats.victory && (stats.run.mode === 'voyage' || (stats.run.mode === 'campaign' && stats.run.level === '5-5'));
    setScreen(finale ? { name: 'ending', stats, rewards, loadout } : { name: 'result', stats, rewards, loadout });
  };

  let content: React.ReactNode = null;
  if (fontsLoaded && ready) {
    switch (screen.name) {
      case 'title':
        content = (
          <TitleScreen
            onMode={openMode}
            onJoin={() => setScreen({ name: 'select', run: null })}
            onShop={() => setScreen({ name: 'shop' })}
            onLore={() => setScreen({ name: 'codex', back: { name: 'title' } })}
            onPrologue={() => setScreen({ name: 'intro', then: 'title' })}
          />
        );
        break;
      case 'intro':
        content = (
          <StoryScreen
            panels={INTRO}
            doneLabel={screen.then === 'campaign' ? 'TO THE ISLANDS' : 'RETURN'}
            onDone={() => setScreen(screen.then === 'campaign' ? { name: 'campaign' } : { name: 'title' })}
          />
        );
        break;
      case 'campaign':
        content = <CampaignScreen onPlay={(level) => setScreen({ name: 'select', run: { mode: 'campaign', level } })} onBack={() => setScreen({ name: 'title' })} />;
        break;
      case 'select': {
        const run = screen.run;
        content = (
          <SelectScreen
            join={!run}
            onBack={() => setScreen(run?.mode === 'campaign' ? { name: 'campaign' } : { name: 'title' })}
            onPick={(lo) => run && play([lo], run)}
            onCoop={(lo) => setScreen({ name: 'coop', loadout: lo, run })}
            onStory={(id) => setScreen({ name: 'codex', entry: id, back: screen })}
          />
        );
        break;
      }
      case 'coop': {
        const { loadout, run } = screen;
        content = (
          <CoopScreen
            loadout={loadout}
            run={run ?? undefined}
            // a joiner learns the run from the host's world; the placeholder is never simulated
            onStart={({ loadouts, slot, link }: CoopStart) => play(loadouts.length ? loadouts : [loadout], run ?? { mode: 'voyage' }, slot, link)}
            onBack={() => setScreen({ name: 'select', run })}
          />
        );
        break;
      }
      case 'game': {
        const me = screen.loadouts[screen.slot] ?? screen.loadouts[0];
        content = (
          <GameScreen
            key={screen.key}
            loadouts={screen.loadouts}
            run={screen.run}
            slot={screen.slot}
            link={screen.link}
            onEnd={(stats) => finish(stats, loadoutFor(stats.hero) ?? me)}
            onQuit={() => setScreen({ name: 'title' })}
          />
        );
        break;
      }
      case 'ending': {
        const { stats, rewards, loadout } = screen;
        const panels = [...ENDING, { art: ENDING[ENDING.length - 1].art, title: 'Epilogue', text: EPILOGUE[stats.hero] }];
        content = <StoryScreen panels={panels} doneLabel="SEE THE WATCH" onDone={() => setScreen({ name: 'result', stats, rewards, loadout })} />;
        break;
      }
      case 'result': {
        const { stats, rewards, loadout } = screen;
        const run = stats.run;
        const next = run.mode === 'campaign' && stats.victory ? nextLevel(run.level) : null;
        content = (
          <ResultScreen
            stats={stats}
            rewards={rewards}
            onRetry={() => (stats.coop ? setScreen({ name: 'coop', loadout, run }) : play([loadout], run))}
            onMenu={() => setScreen(run.mode === 'campaign' ? { name: 'campaign' } : { name: 'title' })}
            onNext={next && levelOpen(next.id) && !stats.coop ? () => play([loadoutFor(loadout.hero)], { mode: 'campaign', level: next.id }) : undefined}
          />
        );
        break;
      }
      case 'shop':
        content = <ShopScreen onBack={() => setScreen({ name: 'title' })} />;
        break;
      case 'codex':
        content = <CodexScreen initial={screen.entry} onBack={() => setScreen(screen.back)} />;
        break;
    }
  }

  return (
    <View style={styles.root}>
      <StatusBar hidden />
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0e0c1c' },
});
