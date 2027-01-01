import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import {
  CharactersDrawer,
  GameOverModal,
  MainMenuOverlay,
  MissionsModal,
  MysteryBoxModal,
  PauseModal,
  SettingsModal,
  ShopModal,
} from './components/Menus';
import { GameAudio } from './game/audio';
import {
  ACHIEVEMENTS,
  CHARACTERS,
  HOVERBOARD_PACK_COST,
  HOVERBOARDS,
  MYSTERY_BOX_COST,
  UPGRADES,
} from './game/data';
import { RailRushEngine } from './game/engine';
import {
  applyRunToSave,
  countUnclaimedRewards,
  createDefaultSave,
  loadSaveData,
  persistSaveData,
  rollMysteryReward,
} from './game/storage';
import {
  ActiveModal,
  GamePhase,
  LiveHudState,
  MysteryReward,
  PowerUpType,
  PreviewAngle,
  RunSummary,
  SaveData,
} from './game/types';

const INITIAL_HUD: LiveHudState = {
  score: 0,
  distance: 0,
  runCoins: 0,
  multiplier: 1,
  speedKmh: 40,
  biome: 'metro',
  biomeName: 'Sunny Metro',
  hoverboardActive: false,
  hoverboardRemaining: 0,
  hoverboardDuration: 22,
  powerUps: [],
  boxesCollectedThisRun: 0,
  runJumps: 0,
  runSlides: 0,
  runPowerUps: 0,
  runTrainsDodged: 0,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RailRushEngine | null>(null);
  const audioRef = useRef<GameAudio | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const [phase, setPhase] = useState<GamePhase>('menu');
  const phaseRef = useRef<GamePhase>(phase);
  phaseRef.current = phase;

  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [previewCharId, setPreviewCharId] = useState<string>(save.equippedCharacter);
  const [previewAngle, setPreviewAngle] = useState<PreviewAngle>('front');
  const [hud, setHud] = useState<LiveHudState>(INITIAL_HUD);
  const [lastSummary, setLastSummary] = useState<RunSummary | null>(null);
  const [lastReward, setLastReward] = useState<MysteryReward | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2200);
  }, []);

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSaveData(next);
      return next;
    });
  }, []);

  // Mount isolated Three.js engine once
  useEffect(() => {
    if (!canvasMountRef.current) return;
    const audio = new GameAudio();
    audio.setSettings(saveRef.current.settings.sfx, saveRef.current.settings.music);
    audioRef.current = audio;

    const engine = new RailRushEngine(
      canvasMountRef.current,
      {
        onHudUpdate: (nextHud) => setHud(nextHud),
        onGameOver: (rawSummary) => {
          const prevBest = saveRef.current.highScore;
          const summary: RunSummary = {
            ...rawSummary,
            previousHighScore: prevBest,
            newHighScore: rawSummary.score > prevBest,
          };
          setLastSummary(summary);
          setPhase('gameover');
          setSave((prev) => applyRunToSave(prev, summary));
        },
        onConsumeHoverboard: () => {
          if (saveRef.current.hoverboardsCount <= 0) return false;
          setSave((prev) => {
            if (prev.hoverboardsCount <= 0) return prev;
            const next = { ...prev, hoverboardsCount: prev.hoverboardsCount - 1 };
            persistSaveData(next);
            return next;
          });
          return true;
        },
        onToast: (msg) => showToast(msg),
        onAutoPause: () => setPhase('paused'),
        getUpgradeLevels: () => saveRef.current.upgradeLevels,
        getShakeEnabled: () => saveRef.current.settings.shake,
      },
      audio,
    );

    engine.setEquippedLook(saveRef.current.equippedCharacter, saveRef.current.equippedBoard);
    engineRef.current = engine;

    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      engine.dispose();
      engineRef.current = null;
      audio.dispose();
      audioRef.current = null;
    };
  }, [showToast]);

  // Sync audio settings when toggled
  useEffect(() => {
    audioRef.current?.setSettings(save.settings.sfx, save.settings.music);
  }, [save.settings.sfx, save.settings.music]);

  // Sync equipped 3D character/hoverboard and turnaround preview angle on menu stage
  useEffect(() => {
    const inChars = phase === 'menu' && activeModal === 'characters';
    const shownChar = inChars ? previewCharId : save.equippedCharacter;
    engineRef.current?.setPreviewMode(inChars, previewAngle);
    engineRef.current?.setEquippedLook(shownChar, save.equippedBoard);
  }, [phase, activeModal, previewCharId, previewAngle, save.equippedCharacter, save.equippedBoard]);

  // Global keyboard shortcuts for Start / Pause / Resume
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (activeModal) {
          setActiveModal(null);
          return;
        }
        if (phaseRef.current === 'playing') {
          engineRef.current?.pauseGame();
          setPhase('paused');
        } else if (phaseRef.current === 'paused') {
          engineRef.current?.resumeGame();
          setPhase('playing');
        }
      } else if ((e.code === 'Enter' || e.code === 'Space') && phaseRef.current === 'menu' && !activeModal) {
        e.preventDefault();
        audioRef.current?.button();
        setPhase('playing');
        engineRef.current?.startGame();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeModal]);

  const handlePlay = () => {
    audioRef.current?.unlock();
    audioRef.current?.button();
    setActiveModal(null);
    setPhase('playing');
    engineRef.current?.startGame();
  };

  const handlePause = () => {
    engineRef.current?.pauseGame();
    setPhase('paused');
  };

  const handleResume = () => {
    engineRef.current?.resumeGame();
    setPhase('playing');
  };

  const handleHome = () => {
    audioRef.current?.button();
    setActiveModal(null);
    setPhase('menu');
    engineRef.current?.returnToMenu();
  };

  const handleToggleSetting = (key: 'music' | 'sfx' | 'shake') => {
    audioRef.current?.unlock();
    audioRef.current?.button();
    updateSave((prev) => ({
      ...prev,
      settings: { ...prev.settings, [key]: !prev.settings[key] },
    }));
  };

  const handleOpenModal = (modal: ActiveModal) => {
    audioRef.current?.unlock();
    audioRef.current?.button();
    if (modal === 'characters') {
      setPreviewCharId(save.equippedCharacter);
    }
    if (modal === 'mystery') {
      setLastReward(null);
    }
    setActiveModal(modal);
  };

  // Shop handlers
  const handleBuyBoard = (boardId: string) => {
    const def = HOVERBOARDS.find((b) => b.id === boardId);
    if (!def || save.coins < def.price || save.ownedBoards.includes(boardId)) return;
    audioRef.current?.purchase();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - def.price,
      ownedBoards: [...prev.ownedBoards, boardId],
      equippedBoard: boardId,
    }));
    showToast(`Unlocked ${def.name}!`);
  };

  const handleEquipBoard = (boardId: string) => {
    if (!save.ownedBoards.includes(boardId)) return;
    audioRef.current?.button();
    updateSave((prev) => ({ ...prev, equippedBoard: boardId }));
  };

  const handleUpgrade = (id: PowerUpType) => {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def) return;
    const lv = save.upgradeLevels[id] || 1;
    if (lv >= 5) return;
    const cost = def.costs[lv - 1];
    if (save.coins < cost) return;
    audioRef.current?.purchase();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      upgradeLevels: { ...prev.upgradeLevels, [id]: lv + 1 },
    }));
    showToast(`${def.name} upgraded to Lv ${lv + 1}!`);
  };

  const handleBuyBoardPack = () => {
    if (save.coins < HOVERBOARD_PACK_COST) return;
    audioRef.current?.purchase();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - HOVERBOARD_PACK_COST,
      hoverboardsCount: prev.hoverboardsCount + 3,
    }));
    showToast('+3 Hoverboards added!');
  };

  const handleBuyMysteryBox = () => {
    if (save.coins < MYSTERY_BOX_COST) return;
    audioRef.current?.purchase();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - MYSTERY_BOX_COST,
      mysteryBoxesCount: prev.mysteryBoxesCount + 1,
    }));
    showToast('+1 Mystery Box ready to open!');
  };

  const handleOpenOneBox = () => {
    if (save.mysteryBoxesCount <= 0) return;
    const reward = rollMysteryReward();
    audioRef.current?.boxOpen();
    setLastReward(reward);
    updateSave((prev) => {
      const base = {
        ...prev,
        mysteryBoxesCount: Math.max(0, prev.mysteryBoxesCount - 1),
        totalBoxesOpened: prev.totalBoxesOpened + 1,
      };
      if (reward.kind === 'coins' || reward.kind === 'jackpot') {
        return { ...base, coins: base.coins + reward.amount, totalCoins: base.totalCoins + reward.amount };
      }
      if (reward.kind === 'boards') {
        return { ...base, hoverboardsCount: base.hoverboardsCount + reward.amount };
      }
      return { ...base, mysteryBoxesCount: base.mysteryBoxesCount + reward.amount };
    });
  };

  // Character handlers
  const handleBuyCharacter = (charId: string) => {
    const def = CHARACTERS.find((c) => c.id === charId);
    if (!def || save.coins < def.price || save.ownedCharacters.includes(charId)) return;
    audioRef.current?.purchase();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins - def.price,
      ownedCharacters: [...prev.ownedCharacters, charId],
      equippedCharacter: charId,
    }));
    showToast(`Unlocked ${def.name}!`);
  };

  const handleEquipCharacter = (charId: string) => {
    if (!save.ownedCharacters.includes(charId)) return;
    audioRef.current?.button();
    updateSave((prev) => ({ ...prev, equippedCharacter: charId }));
    showToast(`Equipped ${CHARACTERS.find((c) => c.id === charId)?.name || 'Runner'}`);
  };

  // Missions & Achievements handlers
  const handleClaimMission = (missionId: string) => {
    const m = save.missions.find((item) => item.id === missionId);
    if (!m || m.claimed || m.progress < m.target) return;
    audioRef.current?.purchase();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins + m.rewardCoins,
      totalCoins: prev.totalCoins + m.rewardCoins,
      missions: prev.missions.map((item) =>
        item.id === missionId ? { ...item, claimed: true } : item,
      ),
    }));
    showToast(`Mission reward: +${m.rewardCoins} coins!`);
  };

  const handleClaimAchievement = (achId: string) => {
    const ach = ACHIEVEMENTS.find((a) => a.id === achId);
    if (!ach || save.claimedAchievements.includes(achId)) return;
    audioRef.current?.purchase();
    updateSave((prev) => ({
      ...prev,
      coins: prev.coins + ach.rewardCoins,
      totalCoins: prev.totalCoins + ach.rewardCoins,
      claimedAchievements: [...prev.claimedAchievements, achId],
    }));
    showToast(`Achievement reward: +${ach.rewardCoins} coins!`);
  };

  const handleResetProgress = () => {
    audioRef.current?.button();
    const fresh = createDefaultSave();
    persistSaveData(fresh);
    setSave(fresh);
    setPreviewCharId(fresh.equippedCharacter);
    setActiveModal(null);
    showToast('Progress reset.');
  };

  const unclaimedCount = countUnclaimedRewards(save);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-sky-600">
      {/* Isolated full-viewport WebGL canvas mount */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {/* Crisp floating game toast */}
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-none animate-toast fixed left-1/2 top-20 z-40 rounded-xl border border-amber-300/60 px-4 py-2 text-sm font-extrabold text-white shadow-xl whitespace-nowrap"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
        >
          {toast.text}
        </div>
      )}

      {/* Main Menu Overlay */}
      {phase === 'menu' && !activeModal && (
        <MainMenuOverlay
          save={save}
          unclaimedCount={unclaimedCount}
          onPlay={handlePlay}
          onOpenModal={handleOpenModal}
        />
      )}

      {/* Active Gameplay HUD */}
      {phase === 'playing' && (
        <GameHUD
          hud={hud}
          hoverboardsOwned={save.hoverboardsCount}
          sfxMuted={!save.settings.sfx && !save.settings.music}
          onPause={handlePause}
          onToggleMute={() => {
            const anyOn = save.settings.sfx || save.settings.music;
            audioRef.current?.unlock();
            updateSave((prev) => ({
              ...prev,
              settings: { ...prev.settings, sfx: !anyOn, music: !anyOn },
            }));
          }}
          onActivateBoard={() => engineRef.current?.triggerHoverboard()}
        />
      )}

      {/* Characters live 3D drawer */}
      {phase === 'menu' && activeModal === 'characters' && (
        <CharactersDrawer
          save={save}
          previewCharId={previewCharId}
          previewAngle={previewAngle}
          onChangeAngle={(angle) => {
            audioRef.current?.button();
            setPreviewAngle(angle);
          }}
          onSelectPreview={(id) => {
            audioRef.current?.button();
            setPreviewCharId(id);
          }}
          onBuyCharacter={handleBuyCharacter}
          onEquipCharacter={handleEquipCharacter}
          onClose={() => {
            setPreviewAngle('front');
            setActiveModal(null);
          }}
        />
      )}

      {/* Shop & Upgrades */}
      {activeModal === 'shop' && (
        <ShopModal
          save={save}
          onClose={() => setActiveModal(null)}
          onBuyBoard={handleBuyBoard}
          onEquipBoard={handleEquipBoard}
          onUpgrade={handleUpgrade}
          onBuyBoardPack={handleBuyBoardPack}
          onBuyMysteryBox={handleBuyMysteryBox}
          onOpenMysteryNow={() => {
            setLastReward(null);
            setActiveModal('mystery');
          }}
        />
      )}

      {/* Missions, Achievements & Leaderboard */}
      {activeModal === 'missions' && (
        <MissionsModal
          save={save}
          onClose={() => setActiveModal(null)}
          onClaimMission={handleClaimMission}
          onClaimAchievement={handleClaimAchievement}
        />
      )}

      {/* Mystery Box Opener */}
      {activeModal === 'mystery' && (
        <MysteryBoxModal
          count={save.mysteryBoxesCount}
          lastReward={lastReward}
          onOpenOne={handleOpenOneBox}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Settings */}
      {activeModal === 'settings' && (
        <SettingsModal
          save={save}
          onClose={() => setActiveModal(null)}
          onToggleSetting={handleToggleSetting}
          onResetProgress={handleResetProgress}
        />
      )}

      {/* Pause Modal */}
      {phase === 'paused' && (
        <PauseModal
          onResume={handleResume}
          onRestart={handlePlay}
          onHome={handleHome}
          musicOn={save.settings.music}
          sfxOn={save.settings.sfx}
          onToggleMusic={() => handleToggleSetting('music')}
          onToggleSfx={() => handleToggleSetting('sfx')}
        />
      )}

      {/* Game Over Modal */}
      {phase === 'gameover' && lastSummary && !activeModal && (
        <GameOverModal
          summary={lastSummary}
          highScore={save.highScore}
          unopenedBoxes={save.mysteryBoxesCount}
          onRestart={handlePlay}
          onHome={handleHome}
          onOpenBoxes={() => {
            setLastReward(null);
            setActiveModal('mystery');
          }}
        />
      )}
    </div>
  );
}
