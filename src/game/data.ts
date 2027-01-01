import {
  AchievementDef,
  BiomeId,
  CharacterDef,
  HoverboardDef,
  LeaderboardEntry,
  MissionDef,
  UpgradeDef,
} from './types';

export const LANE_WIDTH = 2.6;
export const LANE_POSITIONS = [-LANE_WIDTH, 0, LANE_WIDTH] as const;

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'zayn',
    name: 'Zayn Storm',
    title: 'Crown Sprinter',
    price: 0,
    skin: '#f4c29c',
    hair: '#2b1e16',
    hairHighlight: '#4b3527',
    eyeColor: '#0284c7',
    hoodieBase: '#111827',
    hoodieAccent: '#0ea5e9',
    shirt: '#f8fafc',
    emblemColor: '#111827',
    backEmblemColor: '#f8fafc',
    pants: '#131720',
    strapColor: '#0ea5e9',
    initialLetter: 'Z',
    gloveColor: '#18181b',
    gloveAccent: '#0ea5e9',
    shoePrimary: '#0369a1',
    shoeSecondary: '#f97316',
    shoeSole: '#f8fafc',
    emblem: 'crown',
    hairStyle: 'zayn-spiky',
    perkLabel: 'Signature Crown Hoodie',
  },
  {
    id: 'aryan',
    name: 'Aryan Blaze',
    title: 'Ember Dasher',
    price: 1800,
    skin: '#eab58e',
    hair: '#141419',
    hairHighlight: '#3f2828',
    eyeColor: '#d97706',
    hoodieBase: '#18181b',
    hoodieAccent: '#ef4444',
    shirt: '#f8fafc',
    emblemColor: '#b91c1c',
    backEmblemColor: '#fef08a',
    pants: '#17171d',
    strapColor: '#ef4444',
    initialLetter: 'A',
    gloveColor: '#18181b',
    gloveAccent: '#ef4444',
    shoePrimary: '#dc2626',
    shoeSecondary: '#f59e0b',
    shoeSole: '#f8fafc',
    emblem: 'flame',
    hairStyle: 'blaze-spiky',
    perkLabel: 'Crimson Flame Hoodie',
  },
  {
    id: 'kairo',
    name: 'Kairo Volt',
    title: 'Apex Runner',
    price: 3800,
    skin: '#e8b996',
    hair: '#1f2937',
    hairHighlight: '#64748b',
    eyeColor: '#0891b2',
    hoodieBase: '#0f172a',
    hoodieAccent: '#10b981',
    shirt: '#f1f5f9',
    emblemColor: '#047857',
    backEmblemColor: '#a7f3d0',
    pants: '#111827',
    strapColor: '#10b981',
    initialLetter: 'K',
    gloveColor: '#0f172a',
    gloveAccent: '#10b981',
    shoePrimary: '#059669',
    shoeSecondary: '#38bdf8',
    shoeSole: '#f8fafc',
    emblem: 'bolt',
    hairStyle: 'volt-spiky',
    perkLabel: 'Emerald Volt Hoodie',
  },
];

export const HOVERBOARDS: HoverboardDef[] = [
  {
    id: 'street-wing',
    name: 'Storm Deck',
    tagline: 'Blue-crown street board',
    price: 0,
    primary: '#0284c7',
    secondary: '#f97316',
    trim: '#0f172a',
    glow: '#38bdf8',
    style: 'classic',
    perkLabel: 'Signature Ride',
  },
  {
    id: 'bolt-cruiser',
    name: 'Bolt Cruiser',
    tagline: 'Zippy electric contour',
    price: 1500,
    primary: '#0369a1',
    secondary: '#38bdf8',
    trim: '#f8fafc',
    glow: '#22d3ee',
    style: 'bolt',
    perkLabel: 'Sharp Carving',
  },
  {
    id: 'gold-glide',
    name: 'Royal Glide',
    tagline: 'Brushed gold alloy deck',
    price: 3000,
    primary: '#d97706',
    secondary: '#fde047',
    trim: '#1e293b',
    glow: '#facc15',
    style: 'gold',
    perkLabel: 'Crown Finish',
  },
  {
    id: 'mint-hover',
    name: 'Volt Hover',
    tagline: 'Twin-turbine stabilizer',
    price: 4500,
    primary: '#059669',
    secondary: '#6ee7b7',
    trim: '#064e3b',
    glow: '#34d399',
    style: 'turbine',
    perkLabel: 'Twin Turbines',
  },
  {
    id: 'solar-flare',
    name: 'Blaze Flare',
    tagline: 'Triple-fin jet deck',
    price: 7500,
    primary: '#dc2626',
    secondary: '#fbbf24',
    trim: '#18181b',
    glow: '#f97316',
    style: 'solar',
    perkLabel: 'Express Aero',
  },
];

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'jetpack',
    name: 'Jetpack',
    description: 'Soar above trains and collect aerial coin ribbons.',
    color: '#ef4444',
    baseDuration: 7,
    perLevelBonus: 2.2,
    costs: [500, 1200, 2400, 4200],
  },
  {
    id: 'magnet',
    name: 'Coin Magnet',
    description: 'Pull nearby coins from every lane right to you.',
    color: '#0284c7',
    baseDuration: 9,
    perLevelBonus: 2.5,
    costs: [450, 1000, 2000, 3600],
  },
  {
    id: 'sneakers',
    name: 'Super Sneakers',
    description: 'Leap straight onto train roofs with boosted jump height.',
    color: '#10b981',
    baseDuration: 9,
    perLevelBonus: 2.5,
    costs: [400, 950, 1900, 3500],
  },
  {
    id: 'multiplier',
    name: '2X Multiplier',
    description: 'Double every point you earn while active.',
    color: '#f59e0b',
    baseDuration: 10,
    perLevelBonus: 2.8,
    costs: [550, 1300, 2600, 4500],
  },
];

export const HOVERBOARD_PACK_COST = 300;
export const MYSTERY_BOX_COST = 500;

export function getUpgradeDuration(id: UpgradeDef['id'], level: number): number {
  const def = UPGRADES.find((u) => u.id === id)!;
  return Number((def.baseDuration + (Math.max(1, level) - 1) * def.perLevelBonus).toFixed(1));
}

export interface BiomeTheme {
  id: BiomeId;
  name: string;
  skyTop: number;
  skyBottom: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  groundColor: number;
  wallColors: number[];
}

export const BIOMES: BiomeTheme[] = [
  {
    id: 'metro',
    name: 'Sunny Metro',
    skyTop: 0x1a73e8,
    skyBottom: 0xb6e0fe,
    fogColor: 0xa2d2f5,
    fogNear: 58,
    fogFar: 185,
    sunColor: 0xfff1d0,
    sunIntensity: 1.95,
    hemiSky: 0x9bd0ff,
    hemiGround: 0x7a6d5a,
    hemiIntensity: 1.0,
    groundColor: 0x5c635c,
    wallColors: [0xd9c5a8, 0xb7cadb, 0xc77d63, 0x8ea99f, 0x9ea8b8, 0xe2c799],
  },
  {
    id: 'sunset',
    name: 'Golden Sunset',
    skyTop: 0x45306b,
    skyBottom: 0xf7a463,
    fogColor: 0xe69f6f,
    fogNear: 52,
    fogFar: 180,
    sunColor: 0xffc278,
    sunIntensity: 2.05,
    hemiSky: 0xffbc91,
    hemiGround: 0x593d49,
    hemiIntensity: 0.95,
    groundColor: 0x574c52,
    wallColors: [0xc98b78, 0xd4a46a, 0x8a7099, 0xb06c64, 0x6f738a, 0xd19474],
  },
  {
    id: 'harbor',
    name: 'Harbor District',
    skyTop: 0x0e7490,
    skyBottom: 0xb4ebe8,
    fogColor: 0x8fd6d6,
    fogNear: 56,
    fogFar: 185,
    sunColor: 0xfff6e0,
    sunIntensity: 1.9,
    hemiSky: 0xa7f0ec,
    hemiGround: 0x5f6b78,
    hemiIntensity: 1.05,
    groundColor: 0x596570,
    wallColors: [0xd7e3e8, 0x8fb8c9, 0xe6d5b8, 0x7da6a1, 0xc49a80, 0x9db4c4],
  },
  {
    id: 'dusk',
    name: 'Evening Express',
    skyTop: 0x0f172a,
    skyBottom: 0x2c3b6e,
    fogColor: 0x243059,
    fogNear: 50,
    fogFar: 175,
    sunColor: 0xbfd7ff,
    sunIntensity: 1.5,
    hemiSky: 0x607bc2,
    hemiGround: 0x1f2937,
    hemiIntensity: 0.95,
    groundColor: 0x303947,
    wallColors: [0x3b4d6e, 0x475569, 0x524861, 0x374c5c, 0x4b5563, 0x3e5273],
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-run',
    title: 'First Departure',
    description: 'Complete your very first run on the rails.',
    metric: 'totalRuns',
    target: 1,
    rewardCoins: 150,
  },
  {
    id: 'coin-collector',
    title: 'Golden Haul',
    description: 'Collect 500 coins in total.',
    metric: 'totalCoins',
    target: 500,
    rewardCoins: 300,
  },
  {
    id: 'distance-1k',
    title: 'Station Hopper',
    description: 'Run 1,000 meters across all runs.',
    metric: 'totalDistance',
    target: 1000,
    rewardCoins: 350,
  },
  {
    id: 'score-5k',
    title: 'Rush Prodigy',
    description: 'Reach a single-run score of 5,000.',
    metric: 'highScore',
    target: 5000,
    rewardCoins: 500,
  },
  {
    id: 'box-opener',
    title: 'Mystery Hunter',
    description: 'Open 3 Mystery Boxes.',
    metric: 'totalBoxes',
    target: 3,
    rewardCoins: 400,
  },
  {
    id: 'crew-builder',
    title: 'Storm Squad',
    description: 'Unlock all 3 runners in the crew.',
    metric: 'charactersOwned',
    target: 3,
    rewardCoins: 800,
  },
  {
    id: 'board-pro',
    title: 'Hover Collector',
    description: 'Own 3 different hoverboards.',
    metric: 'boardsOwned',
    target: 3,
    rewardCoins: 600,
  },
  {
    id: 'score-15k',
    title: 'Express Legend',
    description: 'Reach a single-run score of 15,000.',
    metric: 'highScore',
    target: 15000,
    rewardCoins: 1200,
  },
];

export const SEED_LEADERBOARD: LeaderboardEntry[] = [
  { id: 'rival-1', name: 'StormKing', score: 24500, characterId: 'kairo' },
  { id: 'rival-2', name: 'BlazeRun', score: 18200, characterId: 'aryan' },
  { id: 'rival-3', name: 'RailNova', score: 12400, characterId: 'zayn' },
  { id: 'rival-4', name: 'TrackAce', score: 7800, characterId: 'aryan' },
  { id: 'rival-5', name: 'TurboPip', score: 3900, characterId: 'zayn' },
];

export function generateDailyMissions(dayKey: string): MissionDef[] {
  const pool: Array<Omit<MissionDef, 'progress' | 'claimed'>> = [
    { id: `${dayKey}-coins`, label: 'Collect 120 coins', metric: 'coins', target: 120, rewardCoins: 250 },
    { id: `${dayKey}-dist`, label: 'Run 600 meters', metric: 'distance', target: 600, rewardCoins: 300 },
    { id: `${dayKey}-jumps`, label: 'Jump 18 times', metric: 'jumps', target: 18, rewardCoins: 200 },
    { id: `${dayKey}-slides`, label: 'Slide 12 times', metric: 'slides', target: 12, rewardCoins: 200 },
    { id: `${dayKey}-pow`, label: 'Grab 4 power-ups', metric: 'powerups', target: 4, rewardCoins: 320 },
    { id: `${dayKey}-trains`, label: 'Dodge 10 trains', metric: 'trainsDodged', target: 10, rewardCoins: 280 },
    { id: `${dayKey}-score`, label: 'Score 2,500 in runs', metric: 'score', target: 2500, rewardCoins: 350 },
  ];
  const seed = dayKey.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const picked: MissionDef[] = [];
  for (let i = 0; i < 4; i++) {
    const item = pool[(seed + i * 2) % pool.length];
    if (!picked.some((m) => m.id === item.id)) {
      picked.push({ ...item, progress: 0, claimed: false });
    }
  }
  if (picked.length < 4) {
    for (const item of pool) {
      if (picked.length >= 4) break;
      if (!picked.some((m) => m.id === item.id)) {
        picked.push({ ...item, progress: 0, claimed: false });
      }
    }
  }
  return picked;
}

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
