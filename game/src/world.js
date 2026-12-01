// VERDANT ACRES — world.js
// The garden's state and rules: plots, crops, water, weather, seasons, pests,
// the shop, quests and coins. No drawing and no DOM here — render.js reads
// this state, input.js calls these verbs.

import {
  BEDS, PLOTS_PER_BED, CROPS, CROP_ORDER, DAYS_PER_SEASON, SEASONS,
  WEATHER, WEATHER_ORDER, WATER_MAX, WATER_DECAY_PER_DAY, GROWTH_DRY_FACTOR,
  PEST_CHANCE_PER_DAY, QUESTS, START_COINS, START_SEEDS,
} from './config.js';
import { makeRng, pick } from './rng.js';

/** A fresh plot: empty soil, dry. */
export function emptyPlot() {
  return { crop: null, growth: 0, water: 0, pest: false };
}

/** A fresh garden state. `seed` drives weather and pests. */
export function createWorld(seed = 7) {
  const rng = makeRng(seed);
  const plots = [];
  for (let i = 0; i < BEDS * PLOTS_PER_BED; i += 1) plots.push(emptyPlot());
  return {
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: {},
    plots,
    weather: 'sunny',
    forecast: ['sunny', 'cloudy', 'rain'],
    selectedCrop: 'pea',
    tool: 'plant',
    shopOpen: false,
    helpOpen: true,
    muted: false,
    quests: QUESTS.map((q) => ({ ...q, progress: 0, done: false })),
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, shooed: 0, sunberries: 0 },
    log: ['Welcome to Verdant Acres! Plant a seed to begin.'],
    over: false,
    dayFlash: '',
  };
}

/** Season index (0..3) for a day number. */
export function seasonIndexForDay(day) {
  return Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
}

/** Day within the current season (1..7). */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** The season object for a day number. */
export function seasonForDay(day) {
  return SEASONS[seasonIndexForDay(day)];
}

/** Sell price of one crop, with the in-season bonus applied. */
export function sellPrice(cropId, day) {
  const crop = CROPS[cropId];
  const bonus = crop.season === seasonForDay(day).id ? 1.5 : 1;
  return Math.round(crop.price * bonus);
}

/** Growth stage of a plot: 0 seed, 1 sprout, 2 growing, 3 mature. */
export function growthStage(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop];
  const frac = Math.min(1, plot.growth / crop.growDays);
  if (frac >= 1) return 3;
  if (frac >= 0.66) return 2;
  if (frac >= 0.33) return 1;
  return 0;
}

/** True when the plot's crop is ready to pick. */
export function isMature(plot) {
  return plot.crop !== null && growthStage(plot) === 3;
}

/** Push a line to the garden log (newest first, capped). */
export function say(world, line) {
  world.log.unshift(line);
  if (world.log.length > 4) world.log.length = 4;
}

/** Plant the selected seed on a plot. Returns true when something grew. */
export function plantSeed(world, index) {
  const plot = world.plots[index];
  if (!plot || plot.crop) return false;
  const cropId = world.selectedCrop;
  if ((world.seeds[cropId] ?? 0) <= 0) {
    say(world, `No ${CROPS[cropId].name} seeds left — buy more in the shop!`);
    return false;
  }
  world.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.water = Math.max(plot.water, 20);
  world.stats.planted += 1;
  bumpQuest(world, 'plant', 1);
  say(world, `Planted a ${CROPS[cropId].name} seed.`);
  return true;
}

/** Water a plot: soil soaks to full. */
export function waterPlot(world, index) {
  const plot = world.plots[index];
  if (!plot) return false;
  plot.water = WATER_MAX;
  world.stats.watered += 1;
  bumpQuest(world, 'water', 1);
  say(world, 'Splish! Soil watered.');
  return true;
}

/** Harvest a mature crop into the harvest basket. */
export function harvestPlot(world, index) {
  const plot = world.plots[index];
  if (!plot || !isMature(plot)) return false;
  const cropId = plot.crop;
  world.harvest[cropId] = (world.harvest[cropId] ?? 0) + 1;
  world.stats.harvested += 1;
  bumpQuest(world, 'harvest', 1);
  if (cropId === 'sunberry') bumpQuest(world, 'sunberry', 1);
  say(world, `Harvested a ${CROPS[cropId].name}!`);
  plot.crop = null;
  plot.growth = 0;
  plot.water = Math.max(0, plot.water - 30);
  return true;
}

/** Shoo a pest off a plot before it eats a growth stage. */
export function shooPest(world, index) {
  const plot = world.plots[index];
  if (!plot || !plot.pest) return false;
  plot.pest = false;
  world.stats.shooed += 1;
  bumpQuest(world, 'shoo', 1);
  say(world, 'Shoo! The aphid hops away.');
  return true;
}

/** Buy one seed packet from the shop. */
export function buySeed(world, cropId) {
  const crop = CROPS[cropId];
  if (world.coins < crop.seedPrice) {
    say(world, `Not enough coins for ${crop.name} seeds.`);
    return false;
  }
  world.coins -= crop.seedPrice;
  world.seeds[cropId] = (world.seeds[cropId] ?? 0) + 1;
  say(world, `Bought 1 ${crop.name} seed for ${crop.seedPrice} coins.`);
  return true;
}

/** Sell every harvested crop at today's prices. Returns coins earned. */
export function sellAll(world) {
  let earned = 0;
  for (const cropId of Object.keys(world.harvest)) {
    const count = world.harvest[cropId];
    if (count > 0) earned += count * sellPrice(cropId, world.day);
  }
  if (earned === 0) {
    say(world, 'Nothing to sell yet — harvest something first!');
    return 0;
  }
  world.harvest = {};
  world.coins += earned;
  world.stats.earned += earned;
  bumpQuest(world, 'earn', earned);
  say(world, `Sold the harvest for ${earned} coins!`);
  return earned;
}

/** Advance quest progress; pay the reward the moment a quest completes. */
export function bumpQuest(world, kind, amount) {
  for (const quest of world.quests) {
    if (quest.done || quest.kind !== kind) continue;
    quest.progress = Math.min(quest.target, quest.progress + amount);
    if (quest.progress >= quest.target) {
      quest.done = true;
      world.coins += quest.reward;
      say(world, `Quest done: "${quest.text}" — +${quest.reward} coins!`);
    }
  }
}

/** Roll tomorrow's weather from the seed stream. */
export function rollWeather(world) {
  world.weather = pick(world.rng, WEATHER_ORDER);
  world.forecast = [
    pick(world.rng, WEATHER_ORDER),
    pick(world.rng, WEATHER_ORDER),
    pick(world.rng, WEATHER_ORDER),
  ];
}

/** Grow every crop one day: watered plots grow a full day, dry ones half. */
export function growOneDay(world) {
  for (const plot of world.plots) {
    if (!plot.crop) {
      plot.water = Math.max(0, plot.water - WATER_DECAY_PER_DAY);
      continue;
    }
    const wet = plot.water > 0;
    plot.growth += wet ? 1 : GROWTH_DRY_FACTOR;
    if (WEATHER[world.weather].rain) plot.water = WATER_MAX;
    else plot.water = Math.max(0, plot.water - WATER_DECAY_PER_DAY);
    if (plot.pest) {
      // A pest left overnight eats one growth stage.
      plot.growth = Math.max(0, plot.growth - 1);
      say(world, `An aphid nibbled a ${CROPS[plot.crop].name}!`);
      plot.pest = false;
    }
  }
  // A new pest may land in the morning.
  if (world.rng() < PEST_CHANCE_PER_DAY) {
    const growing = world.plots
      .map((plot, i) => ({ plot, i }))
      .filter(({ plot }) => plot.crop && !plot.pest);
    if (growing.length > 0) {
      const target = growing[Math.floor(world.rng() * growing.length)];
      target.plot.pest = true;
      say(world, 'An aphid landed on a crop — click it to shoo!');
    }
  }
}

/** End the day: grow crops, roll weather, move the calendar. */
export function endDay(world) {
  growOneDay(world);
  world.day += 1;
  rollWeather(world);
  const season = seasonForDay(world.day);
  const changed = seasonIndexForDay(world.day) !== seasonIndexForDay(world.day - 1);
  world.dayFlash = changed
    ? `A new season begins: ${season.name}! ${CROPS[CROP_ORDER.find((id) => CROPS[id].season === season.id)].name} is in season.`
    : `${WEATHER[world.weather].name} day ${world.day} — ${season.name}, day ${dayInSeason(world.day)}.`;
  say(world, world.dayFlash);
}

/** Count of seeds in the pouch. */
export function seedTotal(world) {
  return CROP_ORDER.reduce((sum, id) => sum + (world.seeds[id] ?? 0), 0);
}

/** Count of crops in the harvest basket. */
export function harvestTotal(world) {
  return Object.values(world.harvest).reduce((sum, n) => sum + n, 0);
}
