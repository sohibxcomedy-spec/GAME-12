import {
  ACHIEVEMENTS,
  CHARACTERS,
  generateDailyMissions,
  getTodayKey,
  SEED_LEADERBOARD,
} from './data';
import {
  AchievementDef,
  LeaderboardEntry,
  MysteryReward,
  RunSummary,
  SaveData,
} from './types';

const STORAGE_KEY = 'rail_rush_adventure_save_v1';
const VALID_CHAR_IDS = new Set(CHARACTERS.map((c) => c.id));

function migrateCharacterId(id: string | undefined): string {
  if (id && VALID_CHAR_IDS.has(id)) return id;
  if (id === 'mina' || id === 'zane') return 'aryan';
  if (id === 'priya' || id === 'atlas') return 'kairo';
  return 'zayn';
}

export function createDefaultSave(): SaveData {
  const today = getTodayKey();
  return {
    coins: 600,
    highScore: 0,
    totalCoins: 0,
    totalDistance: 0,
    totalRuns: 0,
    totalBoxesOpened: 0,
    hoverboardsCount: 5,
    mysteryBoxesCount: 1,
    ownedCharacters: ['zayn'],
    equippedCharacter: 'zayn',
    ownedBoards: ['street-wing'],
    equippedBoard: 'street-wing',
    upgradeLevels: {
      jetpack: 1,
      magnet: 1,
      sneakers: 1,
      multiplier: 1,
    },
    missionsDay: today,
    missions: generateDailyMissions(today),
    claimedAchievements: [],
    leaderboard: [...SEED_LEADERBOARD],
    settings: {
      music: true,
      sfx: true,
      shake: true,
    },
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = createDefaultSave();
    const today = getTodayKey();
    const missions =
      parsed.missionsDay === today && Array.isArray(parsed.missions) && parsed.missions.length > 0
        ? parsed.missions
        : generateDailyMissions(today);

    // Cleanly migrate any legacy character IDs so existing saves never glitch
    const rawOwned = Array.isArray(parsed.ownedCharacters) ? parsed.ownedCharacters : [];
    const migratedOwned = Array.from(new Set(['zayn', ...rawOwned.map((id) => migrateCharacterId(id))]));
    const equippedCharacter = migrateCharacterId(parsed.equippedCharacter);
    const finalOwned = migratedOwned.includes(equippedCharacter)
      ? migratedOwned
      : [...migratedOwned, equippedCharacter];

    const rawBoard = Array.isArray(parsed.leaderboard) && parsed.leaderboard.length > 0
      ? parsed.leaderboard
      : defaults.leaderboard;
    const migratedLeaderboard: LeaderboardEntry[] = rawBoard.map((entry) => ({
      ...entry,
      characterId: migrateCharacterId(entry.characterId),
    }));

    return {
      ...defaults,
      ...parsed,
      upgradeLevels: {
        ...defaults.upgradeLevels,
        ...(parsed.upgradeLevels || {}),
      },
      settings: {
        ...defaults.settings,
        ...(parsed.settings || {}),
      },
      ownedCharacters: finalOwned,
      equippedCharacter,
      ownedBoards:
        Array.isArray(parsed.ownedBoards) && parsed.ownedBoards.length > 0
          ? parsed.ownedBoards
          : defaults.ownedBoards,
      missionsDay: today,
      missions,
      leaderboard: migratedLeaderboard,
      claimedAchievements: Array.isArray(parsed.claimedAchievements)
        ? parsed.claimedAchievements
        : [],
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getAchievementProgress(data: SaveData, ach: AchievementDef): number {
  switch (ach.metric) {
    case 'highScore':
      return data.highScore;
    case 'totalCoins':
      return data.totalCoins;
    case 'totalDistance':
      return Math.floor(data.totalDistance);
    case 'totalBoxes':
      return data.totalBoxesOpened;
    case 'charactersOwned':
      return data.ownedCharacters.length;
    case 'boardsOwned':
      return data.ownedBoards.length;
    case 'totalRuns':
      return data.totalRuns;
  }
}

export function isAchievementReady(data: SaveData, ach: AchievementDef): boolean {
  return (
    !data.claimedAchievements.includes(ach.id) &&
    getAchievementProgress(data, ach) >= ach.target
  );
}

export function countUnclaimedRewards(data: SaveData): number {
  const readyMissions = data.missions.filter((m) => !m.claimed && m.progress >= m.target).length;
  const readyAchs = ACHIEVEMENTS.filter((a) => isAchievementReady(data, a)).length;
  return readyMissions + readyAchs;
}

export function applyRunToSave(data: SaveData, summary: RunSummary): SaveData {
  const nextLeaderboard: LeaderboardEntry[] = data.leaderboard.filter((e) => !e.isPlayer);
  const playerBest = Math.max(data.highScore, summary.score);
  if (playerBest > 0) {
    nextLeaderboard.push({
      id: 'player',
      name: 'You',
      score: playerBest,
      characterId: data.equippedCharacter,
      isPlayer: true,
    });
  }
  nextLeaderboard.sort((a, b) => b.score - a.score);

  const updatedMissions = data.missions.map((m) => {
    if (m.claimed) return m;
    let add = 0;
    switch (m.metric) {
      case 'coins':
        add = summary.coins;
        break;
      case 'distance':
        add = Math.floor(summary.distance);
        break;
      case 'jumps':
        add = summary.jumps;
        break;
      case 'slides':
        add = summary.slides;
        break;
      case 'powerups':
        add = summary.powerUpsUsed;
        break;
      case 'boxes':
        add = summary.boxes;
        break;
      case 'trainsDodged':
        add = summary.trainsDodged;
        break;
      case 'score':
        add = summary.score;
        break;
    }
    return { ...m, progress: Math.min(m.target, m.progress + add) };
  });

  const next: SaveData = {
    ...data,
    coins: data.coins + summary.coins,
    totalCoins: data.totalCoins + summary.coins,
    totalDistance: data.totalDistance + Math.floor(summary.distance),
    totalRuns: data.totalRuns + 1,
    highScore: playerBest,
    mysteryBoxesCount: data.mysteryBoxesCount + summary.boxes,
    missions: updatedMissions,
    leaderboard: nextLeaderboard.slice(0, 8),
  };
  persistSaveData(next);
  return next;
}

export function rollMysteryReward(): MysteryReward {
  const r = Math.random();
  if (r < 0.34) {
    const amount = [250, 350, 450][Math.floor(Math.random() * 3)];
    return { kind: 'coins', amount, label: `+${amount} Gold Coins`, rarity: 'common' };
  }
  if (r < 0.62) {
    const amount = [2, 3, 4][Math.floor(Math.random() * 3)];
    return { kind: 'boards', amount, label: `+${amount} Hoverboards`, rarity: 'common' };
  }
  if (r < 0.85) {
    const amount = [750, 1000][Math.floor(Math.random() * 2)];
    return { kind: 'coins', amount, label: `+${amount} Gold Coins`, rarity: 'rare' };
  }
  if (r < 0.94) {
    return { kind: 'boxBonus', amount: 2, label: '+2 Bonus Mystery Boxes!', rarity: 'rare' };
  }
  return { kind: 'jackpot', amount: 2500, label: 'JACKPOT! +2,500 Coins', rarity: 'epic' };
}
