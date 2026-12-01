import { NotoSansTagalog_400Regular } from '@expo-google-fonts/noto-sans-tagalog';
import { PixelifySans_500Medium, PixelifySans_700Bold, useFonts } from '@expo-google-fonts/pixelify-sans';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CHAPTERS, levelById, ModeId, nextLevel, Run } from './src/game/campaign';
import { Loadout } from './src/game/data';
import { ENDING, EPILOGUE, INTRO } from './src/game/story';
import type { Link } from './src/net/link';
import { initAudio, playMusic, setMusicLevel, setMuted } from './src/audio';
import { initStore } from './src/iap';
import { Enter } from './src/kit';
import { getSave, levelOpen, loadSave, loadoutFor, markSeen, recordMutya, recordRun, rememberVoyage, RunRewards } from './src/save';
import CampaignScreen from './src/screens/CampaignScreen';
import CodexScreen from './src/screens/CodexScreen';
import CoopScreen, { CoopStart } from './src/screens/CoopScreen';
import CreditsScreen from './src/screens/CreditsScreen';
import HelpScreen from './src/screens/HelpScreen';
import LoadingScreen from './src/screens/LoadingScreen';
import PlayScreen from './src/screens/PlayScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import GameScreen from './src/screens/GameScreen';
import ResultScreen, { RunStats } from './src/screens/ResultScreen';
import SelectScreen from './src/screens/SelectScreen';
import ShopScreen from './src/screens/ShopScreen';
import StoryScreen from './src/screens/StoryScreen';
import TitleScreen from './src/screens/TitleScreen';

type Screen =
  | { name: 'title' }
  | { name: 'play' }
  | { name: 'intro'; then: Screen }
  | { name: 'chapter'; chapter: number; part: 'intro' | 'outro'; then: Screen }
  | { name: 'campaign' }
  | { name: 'settings' }
  | { name: 'help'; back: Screen }
  | { name: 'credits' }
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
      initAudio();
      setMuted(getSave().muted);
      setMusicLevel(getSave().music);
      setReady(true);
      // the store connects after the save loads, so any purchase it settles lands in the save
      void initStore();
    });
  }, []);

  // the menus have their own tune; the game screen picks its music itself
  useEffect(() => {
    if (ready && screen.name !== 'game') playMusic('title');
  }, [ready, screen.name]);

  const play = (loadouts: Loadout[], run: Run, slot = 0, link?: Link) => {
    setRuns((r) => r + 1);
    setScreen({ name: 'game', loadouts, run, slot, link, key: runs + 1 });
  };

  const openMode = (id: ModeId) => {
    if (id === 'campaign') setScreen(getSave().seen.includes('prologue') ? { name: 'campaign' } : { name: 'intro', then: { name: 'campaign' } });
    else setScreen({ name: 'select', run: id === 'voyage' ? { mode: 'voyage' } : id === 'endless' ? { mode: 'endless' } : { mode: 'bossrush' } });
  };

  /** Choosing a campaign island: a chapter's story plays the first time you enter it. */
  const openLevel = (level: string) => {
    const lv = levelById(level);
    const select: Screen = { name: 'select', run: { mode: 'campaign', level } };
    if (lv && !getSave().seen.includes(`intro:${lv.chapter}`)) setScreen({ name: 'chapter', chapter: lv.chapter, part: 'intro', then: select });
    else setScreen(select);
  };

  const finish = (stats: RunStats, loadout: Loadout) => {
    recordMutya(stats.mutya ?? []);
    if (stats.run.mode === 'voyage') rememberVoyage({ victory: stats.victory, reached: stats.stage, heroes: stats.crew ?? [stats.hero], relics: stats.relics ?? 0, caves: stats.caves });
    const rewards = recordRun(stats.run, { victory: stats.victory, coins: stats.coins, time: stats.time, hurts: stats.hurts, players: stats.players, wave: stats.wave, difficulty: stats.difficulty, vows: stats.vows });
    // the story's ending plays after the Bakunawa falls: the voyage, or the last campaign island
    const finale = stats.victory && (stats.run.mode === 'voyage' || (stats.run.mode === 'campaign' && stats.run.level === '5-5'));
    const result: Screen = finale ? { name: 'ending', stats, rewards, loadout } : { name: 'result', stats, rewards, loadout };
    // the first time a chapter's great spirit falls, the chapter's outro plays
    const lv = stats.run.mode === 'campaign' ? levelById(stats.run.level) : undefined;
    if (stats.victory && lv?.kind === 'boss' && !getSave().seen.includes(`outro:${lv.chapter}`)) setScreen({ name: 'chapter', chapter: lv.chapter, part: 'outro', then: result });
    else setScreen(result);
  };

  let content: React.ReactNode = null;
  if (!fontsLoaded || !ready) {
    content = <LoadingScreen fontsReady={fontsLoaded} />;
  } else {
    switch (screen.name) {
      case 'title':
        content = (
          <TitleScreen
            onPlay={() => setScreen({ name: 'play' })}
            onJoin={() => setScreen({ name: 'select', run: null })}
            onShop={() => setScreen({ name: 'shop' })}
            onLore={() => setScreen({ name: 'codex', back: { name: 'title' } })}
            onSettings={() => setScreen({ name: 'settings' })}
            onHelp={() => setScreen({ name: 'help', back: { name: 'title' } })}
          />
        );
        break;
      case 'play':
        content = <PlayScreen onMode={openMode} onBack={() => setScreen({ name: 'title' })} />;
        break;
      case 'intro':
        content = (
          <StoryScreen
            panels={INTRO}
            doneLabel={screen.then.name === 'campaign' ? 'SAIL' : 'RETURN'}
            onDone={() => {
              markSeen('prologue');
              setScreen(screen.then);
            }}
          />
        );
        break;
      case 'chapter': {
        const ch = CHAPTERS[screen.chapter - 1];
        const { part, then } = screen;
        content = (
          <StoryScreen
            panels={
              part === 'intro'
                ? [{ art: ch.art, title: `${ch.n}. ${ch.title}`, text: ch.intro }]
                : // after the outro, the thread under the whole campaign: what the crew glimpses in the dark
                  [{ art: ch.art, title: `${ch.n}. ${ch.title}`, text: ch.outro }, { art: 'story_kasamaan', title: ch.omen.title, text: ch.omen.text, music: 'omen' }]
            }
            doneLabel={part === 'intro' ? 'CHOOSE CREW' : 'CONTINUE'}
            onDone={() => {
              markSeen(`${part}:${ch.n}`);
              setScreen(then);
            }}
          />
        );
        break;
      }
      case 'settings':
        content = <SettingsScreen onBack={() => setScreen({ name: 'title' })} onHelp={() => setScreen({ name: 'help', back: { name: 'settings' } })} onCredits={() => setScreen({ name: 'credits' })} />;
        break;
      case 'help':
        content = <HelpScreen onBack={() => setScreen(screen.back)} />;
        break;
      case 'credits':
        content = <CreditsScreen onBack={() => setScreen({ name: 'settings' })} />;
        break;
      case 'campaign':
        content = <CampaignScreen onPlay={openLevel} onBack={() => setScreen({ name: 'play' })} />;
        break;
      case 'select': {
        const run = screen.run;
        content = (
          <SelectScreen
            join={!run}
            onBack={() => setScreen(run?.mode === 'campaign' ? { name: 'campaign' } : run ? { name: 'play' } : { name: 'title' })}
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
        content = <CodexScreen initial={screen.entry} onBack={() => setScreen(screen.back)} onPrologue={() => setScreen({ name: 'intro', then: screen })} />;
        break;
    }
  }

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <View style={styles.root}>
        <StatusBar hidden />
        {/* the game draws its world edge to edge and keeps its own controls clear of the system bars */}
        {screen.name === 'game' && ready && fontsLoaded ? (
          content
        ) : (
          <Inset>
            <Enter key={ready && fontsLoaded ? screen.name : 'loading'}>{content}</Enter>
          </Inset>
        )}
      </View>
    </SafeAreaProvider>
  );
}

/** Keeps menus clear of notches and the on-screen back / home / recents buttons. */
function Inset({ children }: { children: React.ReactNode }) {
  const i = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: i.top, paddingRight: i.right, paddingBottom: i.bottom, paddingLeft: i.left }]}>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0e0c1c' },
});
