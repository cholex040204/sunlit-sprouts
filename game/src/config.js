// Sunlit Sprouts — tuning constants. One place for every number that
// decides how the game feels, so crop schedules and seasons stay readable.
export const CONFIG = {
  width: 960,
  height: 600,
  cols: 4,
  rows: 3,
  bedWidth: 128,
  bedHeight: 96,
  bedGapX: 18,
  bedGapY: 16,
  gardenX: 36,
  gardenY: 118,
  dayLength: 18, // seconds of real time in one in-game day
  totalDays: 15, // 5 days per season: Spring, Summer, Autumn
  daysPerSeason: 5,
  startCoins: 20,
  waterDecay: 0.09, // moisture lost per second
  weedEvery: 14, // seconds between weed-spawn rolls
  pestEvery: 17, // seconds between pest-spawn rolls
  pestWitherAfter: 10, // seconds a pest left alone before the crop withers
};

// Every crop: its own schedule, price and payoff, and the season that
// rewards it. The choice is always "plant now, or wait for the season".
export const CROPS = {
  carrot: {
    id: 'carrot',
    name: 'Carrot',
    emoji: '🥕',
    colour: '#ff8c42',
    leaf: '#3f9e4d',
    seedPrice: 5,
    sellPrice: 12,
    growTime: 8, // seconds, while watered
    season: 'Spring',
    blurb: 'Quick and cheap',
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    emoji: '🍅',
    colour: '#e63946',
    leaf: '#2e7d32',
    seedPrice: 10,
    sellPrice: 25,
    growTime: 14,
    season: 'Summer',
    blurb: 'Steady earner',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Pumpkin',
    emoji: '🎃',
    colour: '#f4841e',
    leaf: '#1b7a3d',
    seedPrice: 18,
    sellPrice: 45,
    growTime: 22,
    season: 'Autumn',
    blurb: 'Slow, big payoff',
  },
};

export const CROP_ORDER = ['carrot', 'tomato', 'pumpkin'];

export const SEASONS = [
  { name: 'Spring', colour: '#7ec850', sky: '#bfe8ff', leaf: '#5da244' },
  { name: 'Summer', colour: '#f2b705', sky: '#ffe9a8', leaf: '#3e8e41' },
  { name: 'Autumn', colour: '#e07b39', sky: '#ffd9b0', leaf: '#b4551f' },
];

export const COLOURS = {
  grass: '#8fce62',
  grassDark: '#79bd4f',
  soil: '#6b4a2f',
  soilWet: '#4e3421',
  bedWood: '#a9743f',
  panel: '#fff8e7',
  panelEdge: '#d9c08a',
  text: '#3a2a18',
  muted: '#7a6a52',
  gold: '#f2b705',
  water: '#3aa7e0',
  weed: '#2f7a33',
  pest: '#7b2fbe',
};
