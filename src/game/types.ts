export type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover';

export type PowerUpType = 'jetpack' | 'magnet' | 'sneakers' | 'multiplier';

export type HairStyleType = 'zayn-spiky' | 'blaze-spiky' | 'volt-spiky';

export type EmblemType = 'crown' | 'flame' | 'bolt';

export type BoardStyle = 'classic' | 'bolt' | 'gold' | 'turbine' | 'solar';

export type BiomeId = 'metro' | 'sunset' | 'harbor' | 'dusk';

export type PreviewAngle = 'front' | 'back' | 'side';

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  price: number;
  skin: string;
  hair: string;
  hairHighlight: string;
  eyeColor: string;
  hoodieBase: string;      // Main dark hoodie color
  hoodieAccent: string;    // Hood, cuffs, sleeve stripes, inner trim
  shirt: string;           // Inner tee color
  emblemColor: string;     // Front chest emblem color
  backEmblemColor: string; // Large back hoodie emblem color
  pants: string;           // Cargo joggers base
  strapColor: string;      // Dangling cargo pocket straps
  initialLetter: string;   // Crisp thigh letter ("Z", "A", "K")
  gloveColor: string;
  gloveAccent: string;
  shoePrimary: string;     // Main upper color
  shoeSecondary: string;   // Heel/collar accent color
  shoeSole: string;        // Rubber sole color
  emblem: EmblemType;
  hairStyle: HairStyleType;
  perkLabel: string;
}

export interface HoverboardDef {
  id: string;
  name: string;
  tagline: string;
  price: number;
  primary: string;
  secondary: string;
  trim: string;
  glow: string;
  style: BoardStyle;
  perkLabel: string;
}

export interface UpgradeDef {
  id: PowerUpType;
  name: string;
  description: string;
  color: string;
  baseDuration: number;
  perLevelBonus: number;
  costs: number[];
}

export type MissionMetric =
  | 'coins'
  | 'distance'
  | 'jumps'
  | 'slides'
  | 'powerups'
  | 'boxes'
  | 'trainsDodged'
  | 'score';

export interface MissionDef {
  id: string;
  label: string;
  metric: MissionMetric;
  target: number;
  progress: number;
  rewardCoins: number;
  claimed: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  metric: 'highScore' | 'totalCoins' | 'totalDistance' | 'totalBoxes' | 'charactersOwned' | 'boardsOwned' | 'totalRuns';
  target: number;
  rewardCoins: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  characterId: string;
  isPlayer?: boolean;
}

export interface MysteryReward {
  kind: 'coins' | 'boards' | 'jackpot' | 'boxBonus';
  amount: number;
  label: string;
  rarity: 'common' | 'rare' | 'epic';
}

export interface SettingsState {
  music: boolean;
  sfx: boolean;
  shake: boolean;
}

export interface SaveData {
  coins: number;
  highScore: number;
  totalCoins: number;
  totalDistance: number;
  totalRuns: number;
  totalBoxesOpened: number;
  hoverboardsCount: number;
  mysteryBoxesCount: number;
  ownedCharacters: string[];
  equippedCharacter: string;
  ownedBoards: string[];
  equippedBoard: string;
  upgradeLevels: Record<PowerUpType, number>;
  missionsDay: string;
  missions: MissionDef[];
  claimedAchievements: string[];
  leaderboard: LeaderboardEntry[];
  settings: SettingsState;
}

export interface ActivePowerUpHud {
  type: PowerUpType;
  remaining: number;
  duration: number;
}

export interface LiveHudState {
  score: number;
  distance: number;
  runCoins: number;
  multiplier: number;
  speedKmh: number;
  biome: BiomeId;
  biomeName: string;
  hoverboardActive: boolean;
  hoverboardRemaining: number;
  hoverboardDuration: number;
  powerUps: ActivePowerUpHud[];
  boxesCollectedThisRun: number;
  runJumps: number;
  runSlides: number;
  runPowerUps: number;
  runTrainsDodged: number;
}

export interface RunSummary {
  score: number;
  distance: number;
  coins: number;
  boxes: number;
  newHighScore: boolean;
  previousHighScore: number;
  powerUpsUsed: number;
  jumps: number;
  slides: number;
  trainsDodged: number;
}

export type ActiveModal =
  | null
  | 'shop'
  | 'characters'
  | 'missions'
  | 'settings'
  | 'mystery';
