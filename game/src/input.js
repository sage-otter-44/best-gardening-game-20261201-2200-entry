// VERDANT ACRES — input.js
// Mouse and keyboard: every click and key press turns into a world verb.
// Hit-testing reuses the rects render.js draws, so buttons never drift.

import { CROP_ORDER, TOOLS } from './config.js';
import {
  plantSeed, waterPlot, harvestPlot, shooPest, buySeed, sellAll, endDay,
  isMature,
} from './world.js';
import { playSfx, setMuted, unlockAudio } from './audio.js';
import {
  plotIndexAt, plotRect, seedRowRect, toolRect, shopBuyRect,
  END_DAY_RECT, MUTE_RECT, SHOP_RECT, SELL_RECT, HELP_CLOSE_RECT,
  SHOP_SELL_RECT, SHOP_CLOSE_RECT,
} from './render.js';

function inside(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

/** Use the current tool on a plot: pest first, then plant / water / harvest. */
export function useToolOnPlot(world, audio, index) {
  const plot = world.plots[index];
  if (!plot) return;
  if (plot.pest) {
    if (shooPest(world, index)) playSfx(audio, 'shoo');
    return;
  }
  if (world.tool === 'plant') {
    if (plantSeed(world, index)) playSfx(audio, 'plant');
  } else if (world.tool === 'water') {
    if (waterPlot(world, index)) playSfx(audio, 'water');
  } else if (world.tool === 'harvest') {
    if (harvestPlot(world, index)) playSfx(audio, 'harvest');
    else if (plot.crop && !isMature(plot)) {
      // Helpful nudge: not ripe yet.
      world.log.unshift('Not ripe yet — water it and wait a day or two.');
      if (world.log.length > 4) world.log.length = 4;
    }
  }
}

/** Handle a click at canvas coordinates. Returns true when it did something. */
export function handleClick(world, audio, ui, x, y) {
  unlockAudio(audio);
  if (world.helpOpen) {
    world.helpOpen = false;
    if (inside(x, y, HELP_CLOSE_RECT)) return true;
  }
  if (world.shopOpen) {
    if (inside(x, y, SHOP_CLOSE_RECT)) {
      world.shopOpen = false;
      playSfx(audio, 'click');
      return true;
    }
    if (inside(x, y, SHOP_SELL_RECT)) {
      if (sellAll(world) > 0) playSfx(audio, 'coin');
      return true;
    }
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      if (inside(x, y, shopBuyRect(i))) {
        if (buySeed(world, CROP_ORDER[i])) playSfx(audio, 'coin');
        return true;
      }
    }
    return true; // Clicks outside the shop panel are swallowed while it is open.
  }
  if (inside(x, y, MUTE_RECT)) {
    world.muted = !world.muted;
    setMuted(audio, world.muted);
    return true;
  }
  if (inside(x, y, END_DAY_RECT)) {
    endDay(world);
    ui.flashUntil = performance.now() + 2500;
    playSfx(audio, 'day');
    return true;
  }
  if (inside(x, y, SHOP_RECT)) {
    world.shopOpen = true;
    playSfx(audio, 'click');
    return true;
  }
  if (inside(x, y, SELL_RECT)) {
    if (sellAll(world) > 0) playSfx(audio, 'coin');
    return true;
  }
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (inside(x, y, seedRowRect(i))) {
      world.selectedCrop = CROP_ORDER[i];
      world.tool = 'plant';
      playSfx(audio, 'click');
      return true;
    }
  }
  for (let i = 0; i < TOOLS.length; i += 1) {
    if (inside(x, y, toolRect(i))) {
      world.tool = TOOLS[i];
      playSfx(audio, 'click');
      return true;
    }
  }
  const plot = plotIndexAt(x, y);
  if (plot >= 0) {
    if (world.tool === 'water') ui.wateringAnim = 600;
    useToolOnPlot(world, audio, plot);
    return true;
  }
  return false;
}

/** Handle a key press. Returns true when it did something. */
export function handleKey(world, audio, ui, key) {
  const k = key.toLowerCase();
  if (k === 'm') {
    world.muted = !world.muted;
    setMuted(audio, world.muted);
    return true;
  }
  if (world.helpOpen) {
    world.helpOpen = false;
    unlockAudio(audio);
    return true;
  }
  if (k === 's') {
    world.shopOpen = !world.shopOpen;
    playSfx(audio, 'click');
    return true;
  }
  if (k === 'escape') {
    world.shopOpen = false;
    return true;
  }
  if (k === ' ') {
    endDay(world);
    ui.flashUntil = performance.now() + 2500;
    playSfx(audio, 'day');
    return true;
  }
  if (k === 'w') {
    world.tool = 'water';
    playSfx(audio, 'click');
    return true;
  }
  if (k === 'h') {
    world.tool = 'harvest';
    playSfx(audio, 'click');
    return true;
  }
  if (k === 'p') {
    world.tool = 'plant';
    playSfx(audio, 'click');
    return true;
  }
  const digit = parseInt(k, 10);
  if (digit >= 1 && digit <= CROP_ORDER.length) {
    world.selectedCrop = CROP_ORDER[digit - 1];
    world.tool = 'plant';
    playSfx(audio, 'click');
    return true;
  }
  return false;
}

/** Where the gardener stands: by the hovered plot, else at the garden's edge. */
export function gardenerPosition(ui) {
  if (ui.hoverPlot >= 0) {
    const r = plotRect(ui.hoverPlot);
    return { x: Math.min(r.x + r.w - 6, 1010), y: r.y + r.h - 44 };
  }
  return { x: 1010, y: 520 };
}
