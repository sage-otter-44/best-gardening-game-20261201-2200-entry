// VERDANT ACRES — config.js
// Every tunable number of the game lives here: canvas size, crops, seasons,
// weather, quests and the shop. Nothing in this file touches the DOM.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// The garden: 4 beds, 6 plots each.
export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const GRID_ORIGIN_X = 268;
export const GRID_ORIGIN_Y = 150;
export const PLOT_W = 112;
export const PLOT_H = 96;
export const BED_GAP_X = 24;
export const BED_GAP_Y = 18;

// A season lasts 7 days; a year is 4 seasons.
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', sky: '#bfe8a8', soil: '#8a5a33', bonus: 1.5 },
  { id: 'summer', name: 'Summer', color: '#f2b705', sky: '#ffe9a8', soil: '#7a4a28', bonus: 1.5 },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', sky: '#f7c98f', soil: '#6b4423', bonus: 1.5 },
  { id: 'winter', name: 'Winter', color: '#7fb3d5', sky: '#d7e9f5', soil: '#5d4030', bonus: 1.5 },
];

// Crops: growDays is days from seed to mature when watered daily.
// price is the base sell price; in-season crops sell for price * season bonus.
export const CROPS = {
  pea: {
    id: 'pea', name: 'Sprout Pea', season: 'spring', growDays: 2, price: 6, seedPrice: 2,
    colors: ['#7ec850', '#5da83a', '#4c8a2e'], fruit: '#8fd14f', emoji: '🫛',
  },
  radish: {
    id: 'radish', name: 'Radish', season: 'spring', growDays: 3, price: 9, seedPrice: 3,
    colors: ['#e84a5f', '#d63a4e', '#b82e40'], fruit: '#ff6b81', emoji: '🥕',
  },
  sunberry: {
    id: 'sunberry', name: 'Sunberry', season: 'summer', growDays: 3, price: 12, seedPrice: 4,
    colors: ['#f2b705', '#e09e00', '#c78d00'], fruit: '#ffd23e', emoji: '🍅',
  },
  melon: {
    id: 'melon', name: 'Melon', season: 'summer', growDays: 4, price: 18, seedPrice: 6,
    colors: ['#3fae5a', '#2f9448', '#237a38'], fruit: '#7ed957', emoji: '🍈',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', season: 'autumn', growDays: 4, price: 20, seedPrice: 7,
    colors: ['#e07b39', '#d2691e', '#b85c1a'], fruit: '#ff9f43', emoji: '🎃',
  },
  shroom: {
    id: 'shroom', name: 'Mooncap', season: 'autumn', growDays: 2, price: 10, seedPrice: 3,
    colors: ['#b388eb', '#9b6dd6', '#7f55b8'], fruit: '#d6b4fe', emoji: '🍄',
  },
  kale: {
    id: 'kale', name: 'Frost Kale', season: 'winter', growDays: 3, price: 11, seedPrice: 4,
    colors: ['#4da6a6', '#3d8f8f', '#2f7373'], fruit: '#7fd1c0', emoji: '🥬',
  },
  snowberry: {
    id: 'snowberry', name: 'Snowberry', season: 'winter', growDays: 4, price: 22, seedPrice: 8,
    colors: ['#a8d8ea', '#8ec9e0', '#6fb3cc'], fruit: '#e8f6ff', emoji: '🫐',
  },
};
export const CROP_ORDER = ['pea', 'radish', 'sunberry', 'melon', 'pumpkin', 'shroom', 'kale', 'snowberry'];

// Weather for a day: rain waters every plot for free.
export const WEATHER = {
  sunny: { name: 'Sunny', icon: '☀️', rain: false },
  cloudy: { name: 'Cloudy', icon: '⛅', rain: false },
  rain: { name: 'Rainy', icon: '🌧️', rain: true },
  breeze: { name: 'Breezy', icon: '🍃', rain: false },
};
export const WEATHER_ORDER = ['sunny', 'cloudy', 'rain', 'breeze'];

// A plot stays wet one day after watering; a dry plot grows at half speed.
export const WATER_MAX = 100;
export const WATER_DECAY_PER_DAY = 100;
export const GROWTH_DRY_FACTOR = 0.5;

// Pests: an aphid lands on a random growing plot most mornings; shoo it
// within the day or it eats one growth stage.
export const PEST_CHANCE_PER_DAY = 0.65;

// Quests: small goals that pay coins when finished.
export const QUESTS = [
  { id: 'q1', text: 'Plant 4 seeds', target: 4, reward: 10, kind: 'plant' },
  { id: 'q2', text: 'Harvest 5 crops', target: 5, reward: 15, kind: 'harvest' },
  { id: 'q3', text: 'Earn 60 coins', target: 60, reward: 20, kind: 'earn' },
  { id: 'q4', text: 'Water 8 plots', target: 8, reward: 12, kind: 'water' },
  { id: 'q5', text: 'Shoo 2 pests', target: 2, reward: 14, kind: 'shoo' },
  { id: 'q6', text: 'Grow a Sunberry', target: 1, reward: 18, kind: 'sunberry' },
];

// Starting purse and seed stock: enough to plant a full bed on day one.
export const START_COINS = 30;
export const START_SEEDS = { pea: 4, radish: 3, sunberry: 2, melon: 1, pumpkin: 0, shroom: 2, kale: 0, snowberry: 0 };

// Tools the gardener can hold.
export const TOOLS = ['plant', 'water', 'harvest'];
export const TOOL_NAMES = { plant: 'Plant', water: 'Water', harvest: 'Harvest' };
