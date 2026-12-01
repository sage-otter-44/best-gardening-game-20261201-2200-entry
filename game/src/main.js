// VERDANT ACRES — main.js
// Wiring: canvas, game loop, mouse and keyboard, staged screenshots
// (?shot=cover|shop|rain|winter) and a scripted play-through (?selftest=1)
// that reports its result on window.__verdantTest for automated checks.

import { CANVAS_W, CANVAS_H } from './config.js';
import { createWorld, plantSeed, waterPlot, harvestPlot, endDay, sellAll, buySeed, shooPest, isMature } from './world.js';
import { drawGame, plotIndexAt } from './render.js';
import { handleClick, handleKey, gardenerPosition } from './input.js';
import { createAudio, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const selftest = params.get('selftest') === '1';

// UI state the renderer reads: hover, watering animation, day-change flash.
const ui = {
  hoverPlot: -1,
  wateringAnim: 0,
  flashUntil: 0,
  tool: 'plant',
  gardenerX: 1010,
  gardenerY: 520,
};

let world;
if (shotName) {
  const staged = stageShot(shotName);
  world = staged.world;
  Object.assign(ui, staged.ui);
  ui.tool = world.tool;
} else {
  world = createWorld(7);
}
const audio = createAudio();

/** Keep the gardener beside the hovered plot and the watering animation fresh. */
function syncUi(now) {
  const pos = gardenerPosition(ui);
  ui.gardenerX = pos.x;
  ui.gardenerY = pos.y;
  ui.tool = world.tool;
  if (ui.wateringAnim > 0) ui.wateringAnim = Math.max(0, ui.wateringAnim - 16);
  if (ui.flashUntil > 0 && now > ui.flashUntil) ui.flashUntil = 0;
}

/** One frame. In shot mode the clock is frozen so the frame never changes. */
function frame(now) {
  const time = shotName ? 5000 : now;
  syncUi(time);
  drawGame(ctx, world, ui, time);
  if (!shotName) window.requestAnimationFrame(frame);
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(event);
  ui.mouseX = p.x;
  ui.mouseY = p.y;
  ui.hoverPlot = plotIndexAt(p.x, p.y);
});
canvas.addEventListener('click', (event) => {
  const p = canvasPoint(event);
  handleClick(world, audio, ui, p.x, p.y);
});
window.addEventListener('keydown', (event) => {
  if (event.key === ' ') event.preventDefault();
  unlockAudio(audio);
  handleKey(world, audio, ui, event.key);
});
window.addEventListener('pointerdown', () => unlockAudio(audio), { once: true });

/**
 * Scripted play-through for automated checks: plant, water, grow, harvest,
 * sell — the whole loop a first-time player does in the first minute.
 * Results land on window.__verdantTest and in the document title.
 */
function runSelftest() {
  const results = [];
  const check = (name, ok) => results.push({ name, ok: !!ok });
  try {
    const w = createWorld(11);
    w.helpOpen = false;
    w.selectedCrop = 'pea';
    check('plant pea', plantSeed(w, 0));
    check('plant radish', (() => { w.selectedCrop = 'radish'; return plantSeed(w, 1); })());
    check('water plot', waterPlot(w, 0));
    check('water plot 2', waterPlot(w, 1));
    // Water every morning: a dry plot grows at half speed. Shoo any pest
    // before it can nibble a growth stage overnight.
    for (let d = 0; d < 6; d += 1) {
      waterPlot(w, 0);
      waterPlot(w, 1);
      if (w.plots[0].pest) shooPest(w, 0);
      if (w.plots[1].pest) shooPest(w, 1);
      endDay(w);
      if (isMature(w.plots[0]) && isMature(w.plots[1])) break;
    }
    check('pea mature after watered days', isMature(w.plots[0]));
    check('radish mature after watered days', isMature(w.plots[1]));
    check('harvest pea', harvestPlot(w, 0));
    check('harvest radish', harvestPlot(w, 1));
    check('basket holds 2', (w.harvest.pea ?? 0) + (w.harvest.radish ?? 0) === 2);
    const before = w.coins;
    const earned = sellAll(w);
    check('sell earns coins', earned > 0 && w.coins === before + earned);
    check('buy seed', buySeed(w, 'sunberry'));
    check('quest progress recorded', w.stats.planted >= 2 && w.stats.harvested >= 2);
    check('day counter advanced', w.day >= 4);
    check('season is spring', w.day <= 7);
  } catch (err) {
    results.push({ name: `threw: ${err.message}`, ok: false });
  }
  const passed = results.every((r) => r.ok);
  window.__verdantTest = { passed, results };
  document.title = passed ? 'SELFTEST PASS' : 'SELFTEST FAIL';
}

if (selftest) runSelftest();
// Debug hook for automated play-testing: read the live garden state.
window.__verdant = { world, ui, audio };
window.requestAnimationFrame(frame);
