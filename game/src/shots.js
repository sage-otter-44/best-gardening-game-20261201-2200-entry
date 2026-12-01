// VERDANT ACRES — shots.js
// Staged scenes for the entry's screenshots. Each one plays the real rules
// forward from a fresh world with a fixed seed, so the frame is what a short
// game really looks like and the same seed always gives the same frame.

import { CROPS, CROP_ORDER } from './config.js';
import {
  createWorld, plantSeed, waterPlot, harvestPlot, endDay, sellAll, buySeed,
} from './world.js';

/** Water every planted plot. */
function waterAll(world) {
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].crop) waterPlot(world, i);
  }
}

/** Plant a list of crops on consecutive plots starting at `from`. */
function plantRow(world, from, cropIds) {
  cropIds.forEach((id, i) => {
    world.selectedCrop = id;
    // Top up seeds so the staging never runs dry.
    world.seeds[id] = Math.max(world.seeds[id] ?? 0, 6);
    plantSeed(world, from + i);
  });
}

/**
 * Stage a scene and return the fresh world plus the UI state to draw with it.
 * `name` is cover, shop, rain or winter; any other name is cover.
 */
export function stageShot(name, seed = 7) {
  const world = createWorld(seed);
  world.helpOpen = false;
  const ui = { hoverPlot: -1, wateringAnim: 0, flashUntil: 0, tool: world.tool, gardenerX: 1010, gardenerY: 520 };

  if (name === 'rain') {
    // Spring morning: fresh sprouts, rain watering everything for free.
    plantRow(world, 0, ['pea', 'radish', 'pea', 'radish', 'pea', 'radish']);
    plantRow(world, 6, ['sunberry', 'melon', 'sunberry', 'melon', 'sunberry', 'melon']);
    waterAll(world);
    endDay(world);
    endDay(world);
    world.weather = 'rain';
    world.forecast = ['rain', 'cloudy', 'sunny'];
    world.tool = 'water';
    ui.hoverPlot = 7;
    ui.wateringAnim = 600;
    return { world, ui };
  }

  if (name === 'winter') {
    // Deep winter: frost kale and snowberries ripe under falling snow.
    plantRow(world, 0, ['kale', 'snowberry', 'kale', 'snowberry', 'kale', 'snowberry']);
    plantRow(world, 6, ['snowberry', 'kale', 'snowberry', 'kale', 'snowberry', 'kale']);
    for (let d = 0; d < 21; d += 1) {
      waterAll(world);
      endDay(world);
    }
    plantRow(world, 12, ['kale', 'kale', 'snowberry', 'snowberry', 'kale', 'snowberry']);
    waterAll(world);
    endDay(world);
    endDay(world);
    harvestPlot(world, 0);
    harvestPlot(world, 7);
    world.tool = 'harvest';
    ui.hoverPlot = 1;
    return { world, ui };
  }

  if (name === 'shop') {
    // Autumn market day: a full basket, coins to spend, shop open.
    plantRow(world, 0, ['pea', 'radish', 'pea', 'radish', 'pea', 'radish']);
    plantRow(world, 6, ['sunberry', 'melon', 'sunberry', 'melon', 'sunberry', 'melon']);
    for (let d = 0; d < 9; d += 1) {
      waterAll(world);
      endDay(world);
    }
    for (let i = 0; i < 12; i += 1) harvestPlot(world, i);
    sellAll(world);
    plantRow(world, 12, ['pumpkin', 'shroom', 'pumpkin', 'shroom', 'pumpkin', 'shroom']);
    plantRow(world, 18, ['kale', 'snowberry', 'kale', 'snowberry', 'kale', 'snowberry']);
    for (let d = 0; d < 5; d += 1) {
      waterAll(world);
      endDay(world);
    }
    for (let i = 12; i < 18; i += 1) harvestPlot(world, i);
    buySeed(world, 'pumpkin');
    buySeed(world, 'sunberry');
    world.shopOpen = true;
    world.tool = 'plant';
    return { world, ui };
  }

  // Cover: high summer, beds at every stage, watering can mid-use.
  plantRow(world, 0, ['pea', 'radish', 'pea', 'radish', 'pea', 'radish']);
  plantRow(world, 6, ['sunberry', 'melon', 'sunberry', 'melon', 'sunberry', 'melon']);
  for (let d = 0; d < 7; d += 1) {
    waterAll(world);
    endDay(world);
  }
  plantRow(world, 12, ['pumpkin', 'shroom', 'pumpkin', 'shroom', 'pumpkin', 'shroom']);
  waterAll(world);
  endDay(world);
  plantRow(world, 18, ['kale', 'snowberry', 'kale', 'snowberry', 'kale', 'snowberry']);
  waterAll(world);
  endDay(world);
  // Harvest two ripe crops so the basket shows produce, keep the rest glowing.
  harvestPlot(world, 0);
  harvestPlot(world, 7);
  world.tool = 'water';
  ui.hoverPlot = 13;
  ui.wateringAnim = 600;
  return { world, ui };
}

/** The crop names staged in a scene, for the screenshot manifest. */
export function sceneCrops() {
  return CROP_ORDER.map((id) => CROPS[id].name);
}
