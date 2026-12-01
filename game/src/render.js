// VERDANT ACRES — render.js
// Every pixel of the game is drawn here on one canvas: sky, HUD, seed pouch,
// harvest basket, garden beds, season calendar, quests, shop, the gardener
// with her watering can, rain, snow and falling leaves. No images are loaded.

import {
  CANVAS_W, CANVAS_H, BEDS, PLOTS_PER_BED, GRID_ORIGIN_X, GRID_ORIGIN_Y,
  PLOT_W, PLOT_H, BED_GAP_X, BED_GAP_Y, CROPS, CROP_ORDER, SEASONS,
  DAYS_PER_SEASON, WEATHER, TOOLS, TOOL_NAMES,
} from './config.js';
import {
  seasonForDay, dayInSeason, seasonIndexForDay, growthStage, isMature,
  sellPrice, seedTotal, harvestTotal,
} from './world.js';

export const LAYOUT = {
  hudH: 64,
  leftX: 8, leftW: 248,
  rightX: 1072, rightW: 200,
  panelY: 76, panelH: 660,
  gardenX: 268, gardenW: 792,
  bottomY: 612, bottomH: 124,
  helpY: 744,
};

export const END_DAY_RECT = { x: 1130, y: 12, w: 132, h: 40 };
export const MUTE_RECT = { x: 1078, y: 12, w: 40, h: 40 };
export const SHOP_RECT = { x: 1084, y: 620, w: 176, h: 44 };
export const SELL_RECT = { x: 20, y: 560, w: 224, h: 40 };
export const HELP_CLOSE_RECT = { x: 924, y: 96, w: 26, h: 26 };

/** Plot index under a canvas point, or -1. */
export function plotIndexAt(x, y) {
  for (let bed = 0; bed < BEDS; bed += 1) {
    for (let col = 0; col < PLOTS_PER_BED; col += 1) {
      const px = GRID_ORIGIN_X + col * (PLOT_W + BED_GAP_X);
      const py = GRID_ORIGIN_Y + bed * (PLOT_H + BED_GAP_Y);
      if (x >= px && x < px + PLOT_W && y >= py && y < py + PLOT_H) {
        return bed * PLOTS_PER_BED + col;
      }
    }
  }
  return -1;
}

/** Screen rect of a plot index. */
export function plotRect(index) {
  const bed = Math.floor(index / PLOTS_PER_BED);
  const col = index % PLOTS_PER_BED;
  return {
    x: GRID_ORIGIN_X + col * (PLOT_W + BED_GAP_X),
    y: GRID_ORIGIN_Y + bed * (PLOT_H + BED_GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

/** Seed-pouch row rect for a crop index (left panel). */
export function seedRowRect(i) {
  return { x: 16, y: 128 + i * 34, w: 232, h: 32 };
}

/** Tool button rect for a tool index (left panel). */
export function toolRect(i) {
  return { x: 16 + i * 78, y: 640, w: 72, h: 40 };
}

/** Shop modal buy-button rect for a crop index. */
export function shopBuyRect(i) {
  return { x: 770, y: 218 + i * 44, w: 90, h: 30 };
}
export const SHOP_SELL_RECT = { x: 470, y: 590, w: 220, h: 40 };
export const SHOP_CLOSE_RECT = { x: 844, y: 152, w: 30, h: 30 };

// ---- small drawing helpers ----

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60, 40, 20, 0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false, font = 'system-ui, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700 ' : ''}${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function leaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- the garden ----

function drawPlot(ctx, world, index, time) {
  const plot = world.plots[index];
  const r = plotRect(index);
  const wet = plot.water > 0;
  const soil = wet ? '#5d3a1e' : '#8a5a33';
  ctx.fillStyle = soil;
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = wet ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + (r.h / 4) * i);
    ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * i);
    ctx.stroke();
  }
  if (wet) {
    ctx.fillStyle = 'rgba(120, 180, 255, 0.25)';
    roundRect(ctx, r.x + 4, r.y + r.h - 14, r.w - 8, 8, 4);
    ctx.fill();
  }
  if (!plot.crop) {
    text(ctx, '· · ·', r.x + r.w / 2, r.y + r.h / 2, 22, 'rgba(255,255,255,0.35)', 'center');
    return;
  }
  const crop = CROPS[plot.crop];
  const stage = growthStage(plot);
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 16;
  const sway = Math.sin(time / 900 + index * 1.3) * (stage >= 2 ? 2 : 1);
  if (stage === 0) {
    // Seeds just tucked in: two tiny leaves.
    leaf(ctx, cx - 8, baseY - 8, 7, -0.6, crop.colors[0]);
    leaf(ctx, cx + 8, baseY - 8, 7, 0.6, crop.colors[0]);
    ctx.fillStyle = '#fff8dc';
    ctx.beginPath();
    ctx.arc(cx, baseY - 4, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 1) {
    // Sprout.
    ctx.strokeStyle = crop.colors[1];
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx + sway, baseY - 22);
    ctx.stroke();
    leaf(ctx, cx - 9 + sway, baseY - 20, 9, -0.7, crop.colors[0]);
    leaf(ctx, cx + 9 + sway, baseY - 20, 9, 0.7, crop.colors[0]);
    leaf(ctx, cx + sway, baseY - 28, 8, -0.2, crop.colors[1]);
  } else if (stage === 2) {
    // Growing bush.
    ctx.strokeStyle = crop.colors[1];
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx + sway, baseY - 34);
    ctx.stroke();
    for (let i = 0; i < 5; i += 1) {
      const a = -0.9 + i * 0.45;
      leaf(ctx, cx + Math.sin(a) * 16 + sway, baseY - 26 - Math.abs(i - 2) * 3, 11, a, crop.colors[i % 3]);
    }
  } else {
    // Mature: full plant with fruit and a sparkle.
    ctx.strokeStyle = crop.colors[2];
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx + sway, baseY - 42);
    ctx.stroke();
    for (let i = 0; i < 6; i += 1) {
      const a = -1.1 + i * 0.44;
      leaf(ctx, cx + Math.sin(a) * 20 + sway, baseY - 30 - Math.abs(i - 2.5) * 4, 13, a, crop.colors[i % 3]);
    }
    for (let i = 0; i < 3; i += 1) {
      const fx = cx - 16 + i * 16 + sway;
      const fy = baseY - 30 + (i % 2) * 10;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(fx, fy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(fx - 2.5, fy - 2.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const tw = 0.5 + 0.5 * Math.sin(time / 300 + index);
    ctx.fillStyle = `rgba(255, 240, 120, ${0.4 + tw * 0.5})`;
    ctx.font = '16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', cx + 34, r.y + 16);
  }
  if (plot.pest) {
    // An aphid, with an angry bubble.
    const px = r.x + r.w - 24;
    const py = r.y + 22 + Math.sin(time / 200 + index) * 2;
    ctx.fillStyle = '#2b2b2b';
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2b2b2b';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(px - 5 + i * 5, py + 5);
      ctx.lineTo(px - 7 + i * 5, py + 11);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(px + 14, py - 16, 11, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '!', px + 14, py - 15, 14, '#c0392b', 'center', true);
  }
  if (isMature(plot)) {
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
    ctx.stroke();
  }
}

/** The gardener stands by the hovered plot, watering can in hand. */
function drawGardener(ctx, ui, time) {
  const gx = ui.gardenerX;
  const gy = ui.gardenerY;
  const watering = ui.wateringAnim > 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(gx, gy + 34, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: apron dress.
  ctx.fillStyle = '#4a7c59';
  roundRect(ctx, gx - 14, gy - 6, 28, 34, 8);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(gx, gy - 16, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.ellipse(gx, gy - 24, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(gx, gy - 25, 9, Math.PI, 0);
  ctx.fill();
  // Arm + watering can, tilted while watering.
  const tilt = watering ? -0.5 : -0.15;
  ctx.save();
  ctx.translate(gx + 16, gy + 2);
  ctx.rotate(tilt);
  ctx.fillStyle = '#7fb3d5';
  roundRect(ctx, 0, -8, 26, 16, 5);
  ctx.fill();
  ctx.fillStyle = '#5d8fb0';
  ctx.fillRect(22, -4, 14, 4);
  ctx.restore();
  if (watering) {
    // Droplets falling from the spout.
    for (let i = 0; i < 7; i += 1) {
      const t = ((time / 90 + i * 0.35) % 1);
      const dx = gx + 34 + t * 26 + Math.sin(i * 2.1) * 3;
      const dy = gy + 4 + t * t * 46;
      ctx.fillStyle = 'rgba(140, 200, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(dx, dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Tool label under the gardener.
  text(ctx, TOOL_NAMES[ui.tool] || 'Plant', gx, gy + 50, 12, '#3c2a14', 'center', true);
}

// ---- panels ----

function drawHud(ctx, world, ui) {
  const season = seasonForDay(world.day);
  ctx.fillStyle = '#2f5233';
  ctx.fillRect(0, 0, CANVAS_W, LAYOUT.hudH);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, LAYOUT.hudH - 4, CANVAS_W, 4);
  text(ctx, '🌻 VERDANT ACRES', 20, 34, 26, '#ffe9a8', 'left', true, 'Georgia, serif');
  text(ctx, `Day ${world.day}`, 330, 34, 20, '#fff', 'left', true);
  text(ctx, `${season.name} · Day ${dayInSeason(world.day)} of ${DAYS_PER_SEASON}`, 430, 34, 18, '#ffe9a8');
  text(ctx, `${WEATHER[world.weather].icon} ${WEATHER[world.weather].name}`, 680, 34, 18, '#fff');
  text(ctx, `🪙 ${world.coins} coins`, 830, 34, 20, '#ffd23e', 'left', true);
  text(ctx, `🌱 ${seedTotal(world)} · 🧺 ${harvestTotal(world)}`, 975, 34, 14, '#d7e9d0');
  // Mute button.
  panel(ctx, MUTE_RECT.x, MUTE_RECT.y, MUTE_RECT.w, MUTE_RECT.h, world.muted ? '#6b7c6b' : '#4a7c59');
  text(ctx, world.muted ? '🔇' : '🔊', MUTE_RECT.x + 20, MUTE_RECT.y + 21, 18, '#fff', 'center');
  // End Day button.
  panel(ctx, END_DAY_RECT.x, END_DAY_RECT.y, END_DAY_RECT.w, END_DAY_RECT.h, '#e07b39');
  text(ctx, '🌙 End Day', END_DAY_RECT.x + 66, END_DAY_RECT.y + 21, 17, '#fff', 'center', true);
}

function drawLeftPanel(ctx, world) {
  const { leftX, leftW, panelY, panelH } = LAYOUT;
  panel(ctx, leftX, panelY, leftW, panelH, 'rgba(255, 250, 235, 0.94)');
  text(ctx, '🌱 Seed Pouch', leftX + 14, panelY + 22, 18, '#3c5a2e', 'left', true);
  text(ctx, 'click a seed, then a plot', leftX + 14, panelY + 44, 12, '#7a6a55');
  const season = seasonForDay(world.day);
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const r = seedRowRect(i);
    const selected = world.selectedCrop === id;
    const inSeason = crop.season === season.id;
    ctx.fillStyle = selected ? '#dcefc3' : inSeason ? '#f2f7e6' : 'rgba(0,0,0,0.03)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#4a7c59';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, crop.emoji, r.x + 16, r.y + 17, 18, '#333', 'center');
    text(ctx, crop.name + (inSeason ? ' ★' : ''), r.x + 30, r.y + 12, 13, '#333', 'left', true);
    text(ctx, `${crop.growDays}d · sells ${sellPrice(id, world.day)}c`, r.x + 30, r.y + 26, 11, '#7a6a55');
    text(ctx, `×${world.seeds[id] ?? 0}`, r.x + r.w - 10, r.y + 17, 14, '#3c5a2e', 'right', true);
  });
  // Harvest basket.
  const basketY = 128 + CROP_ORDER.length * 34 + 8;
  text(ctx, '🧺 Harvest Basket', leftX + 14, basketY + 12, 18, '#3c5a2e', 'left', true);
  const held = CROP_ORDER.filter((id) => (world.harvest[id] ?? 0) > 0);
  if (held.length === 0) {
    text(ctx, 'Empty — harvest a ripe crop!', leftX + 14, basketY + 40, 13, '#7a6a55');
  } else {
    held.slice(0, 4).forEach((id, i) => {
      const y = basketY + 34 + i * 24;
      text(ctx, `${CROPS[id].emoji} ${CROPS[id].name}`, leftX + 14, y, 13, '#333');
      text(ctx, `×${world.harvest[id]} · ${sellPrice(id, world.day)}c each`, leftX + leftW - 14, y, 13, '#3c5a2e', 'right', true);
    });
    if (held.length > 4) text(ctx, `…and ${held.length - 4} more`, leftX + 14, basketY + 34 + 4 * 24, 12, '#7a6a55');
  }
  panel(ctx, SELL_RECT.x, SELL_RECT.y, SELL_RECT.w, SELL_RECT.h, '#c78d00');
  text(ctx, '💰 Sell All Harvest', SELL_RECT.x + 112, SELL_RECT.y + 21, 15, '#fff', 'center', true);
  // Tools.
  text(ctx, '🧰 Tools', leftX + 14, 622, 16, '#3c5a2e', 'left', true);
  TOOLS.forEach((tool, i) => {
    const r = toolRect(i);
    const active = world.tool === tool;
    panel(ctx, r.x, r.y, r.w, r.h, active ? '#4a7c59' : '#e8e0cc');
    const icon = tool === 'plant' ? '🌱' : tool === 'water' ? '💧' : '🧺';
    text(ctx, `${icon} ${TOOL_NAMES[tool]}`, r.x + r.w / 2, r.y + r.h / 2, 13, active ? '#fff' : '#4a3a28', 'center', active);
  });
}

function drawRightPanel(ctx, world) {
  const { rightX, rightW, panelY, panelH } = LAYOUT;
  panel(ctx, rightX, panelY, rightW, panelH, 'rgba(255, 250, 235, 0.94)');
  const season = seasonForDay(world.day);
  text(ctx, '📅 Season Calendar', rightX + 12, panelY + 22, 16, '#3c5a2e', 'left', true);
  text(ctx, `${season.name} — Day ${dayInSeason(world.day)} of ${DAYS_PER_SEASON}`, rightX + 12, panelY + 46, 13, '#7a6a55');
  // 7 day cells.
  for (let d = 1; d <= DAYS_PER_SEASON; d += 1) {
    const x = rightX + 12 + (d - 1) * 26;
    const y = panelY + 62;
    const isToday = d === dayInSeason(world.day);
    const isPast = d < dayInSeason(world.day);
    ctx.fillStyle = isToday ? season.color : isPast ? '#d8d0bd' : '#f2ecd8';
    roundRect(ctx, x, y, 22, 26, 6);
    ctx.fill();
    if (isToday) {
      ctx.strokeStyle = '#2f5233';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, String(d), x + 11, y + 14, 12, isToday ? '#fff' : '#4a3a28', 'center', isToday);
  }
  // Season dots.
  SEASONS.forEach((s, i) => {
    const x = rightX + 22 + i * 46;
    const y = panelY + 112;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(x, y, i === seasonIndexForDay(world.day) ? 10 : 7, 0, Math.PI * 2);
    ctx.fill();
    if (i === seasonIndexForDay(world.day)) {
      ctx.strokeStyle = '#2f5233';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, s.name.slice(0, 3), x, y + 22, 10, '#7a6a55', 'center');
  });
  // Forecast.
  text(ctx, '🌤️ Forecast', rightX + 12, panelY + 164, 15, '#3c5a2e', 'left', true);
  text(ctx, `Today: ${WEATHER[world.weather].icon} ${WEATHER[world.weather].name}`, rightX + 12, panelY + 188, 13, '#333');
  world.forecast.forEach((w, i) => {
    text(ctx, `Day ${world.day + i + 1}: ${WEATHER[w].icon} ${WEATHER[w].name}`, rightX + 12, panelY + 210 + i * 20, 13, '#7a6a55');
  });
  // Quests.
  const qY = panelY + 282;
  text(ctx, '🎯 Garden Goals', rightX + 12, qY, 15, '#3c5a2e', 'left', true);
  world.quests.forEach((q, i) => {
    const y = qY + 22 + i * 44;
    text(ctx, q.done ? '✅' : '⬜', rightX + 12, y, 14, '#333');
    text(ctx, q.text, rightX + 34, y - 6, 11, q.done ? '#8a8a7a' : '#333');
    const frac = q.progress / q.target;
    ctx.fillStyle = '#e0d8c0';
    roundRect(ctx, rightX + 34, y + 4, 140, 8, 4);
    ctx.fill();
    ctx.fillStyle = q.done ? '#7ec850' : '#4a7c59';
    if (frac > 0) {
      roundRect(ctx, rightX + 34, y + 4, 140 * frac, 8, 4);
      ctx.fill();
    }
    text(ctx, `${Math.min(q.progress, q.target)}/${q.target} · +${q.reward}c`, rightX + 178, y - 6, 11, '#7a6a55', 'right');
  });
  // Shop button.
  panel(ctx, SHOP_RECT.x, SHOP_RECT.y, SHOP_RECT.w, SHOP_RECT.h, '#2f5233');
  text(ctx, '🏪 Seed Shop  (S)', SHOP_RECT.x + 88, SHOP_RECT.y + 23, 16, '#fff', 'center', true);
  text(ctx, 'In-season sells 1.5×!', rightX + 100, SHOP_RECT.y + 62, 12, '#c78d00', 'center');
}

function drawBottomBar(ctx, world) {
  const { gardenX, gardenW, bottomY, bottomH } = LAYOUT;
  panel(ctx, gardenX, bottomY, gardenW, bottomH, 'rgba(255, 250, 235, 0.94)');
  text(ctx, '📜 Garden Log', gardenX + 14, bottomY + 20, 15, '#3c5a2e', 'left', true);
  world.log.forEach((line, i) => {
    text(ctx, line, gardenX + 14, bottomY + 44 + i * 20, 13, i === 0 ? '#333' : '#8a7a63');
  });
  // Season progress bar.
  const season = seasonForDay(world.day);
  const frac = dayInSeason(world.day) / DAYS_PER_SEASON;
  text(ctx, `${season.name} progress`, gardenX + 560, bottomY + 20, 13, '#7a6a55');
  ctx.fillStyle = '#e0d8c0';
  roundRect(ctx, gardenX + 560, bottomY + 34, 200, 12, 6);
  ctx.fill();
  ctx.fillStyle = season.color;
  roundRect(ctx, gardenX + 560, bottomY + 34, 200 * frac, 12, 6);
  ctx.fill();
  text(ctx, `Next: ${SEASONS[(seasonIndexForDay(world.day) + 1) % 4].name} in ${DAYS_PER_SEASON - dayInSeason(world.day) + 1} days`, gardenX + 560, bottomY + 62, 12, '#7a6a55');
  text(ctx, 'Tip: rain waters all plots for free.', gardenX + 560, bottomY + 84, 12, '#7a6a55');
}

function drawHelpCard(ctx, world) {
  if (!world.helpOpen) return;
  panel(ctx, 340, 96, 600, 150, 'rgba(47, 82, 51, 0.96)');
  text(ctx, '🌻 Welcome to Verdant Acres!', 640, 122, 22, '#ffe9a8', 'center', true, 'Georgia, serif');
  text(ctx, 'Pick a seed from your pouch, click a plot to plant it, water it,', 640, 152, 15, '#fff', 'center');
  text(ctx, 'and harvest when it glows gold. Sell the harvest in the shop!', 640, 174, 15, '#fff', 'center');
  text(ctx, 'Mouse: plant / water / harvest · Keys 1–8 seeds · W water · H harvest · S shop · Space end day', 640, 202, 13, '#d7e9d0', 'center');
  text(ctx, 'Click anywhere to start playing', 640, 226, 13, '#ffe9a8', 'center', true);
  panel(ctx, HELP_CLOSE_RECT.x, HELP_CLOSE_RECT.y, HELP_CLOSE_RECT.w, HELP_CLOSE_RECT.h, '#e07b39');
  text(ctx, '✕', HELP_CLOSE_RECT.x + 13, HELP_CLOSE_RECT.y + 14, 14, '#fff', 'center', true);
}

function drawShop(ctx, world) {
  if (!world.shopOpen) return;
  ctx.fillStyle = 'rgba(30, 40, 25, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, 380, 140, 520, 500, '#fff8e6');
  text(ctx, '🏪 Seed Shop', 640, 172, 26, '#3c5a2e', 'center', true, 'Georgia, serif');
  text(ctx, `Your coins: 🪙 ${world.coins}`, 640, 200, 16, '#c78d00', 'center', true);
  const season = seasonForDay(world.day);
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const y = 218 + i * 44;
    const inSeason = crop.season === season.id;
    text(ctx, crop.emoji, 410, y + 16, 20, '#333', 'center');
    text(ctx, crop.name, 436, y + 10, 15, '#333', 'left', true);
    text(ctx, `${crop.growDays} days · sells ${sellPrice(id, world.day)}c${inSeason ? ' ★ in season' : ''}`, 436, y + 28, 12, '#7a6a55');
    text(ctx, `owned ×${world.seeds[id] ?? 0}`, 700, y + 16, 13, '#3c5a2e', 'right', true);
    const r = shopBuyRect(i);
    const afford = world.coins >= crop.seedPrice;
    panel(ctx, r.x, r.y, r.w, r.h, afford ? '#4a7c59' : '#b0a894');
    text(ctx, `Buy ${crop.seedPrice}c`, r.x + r.w / 2, r.y + 16, 13, '#fff', 'center', true);
  });
  panel(ctx, SHOP_SELL_RECT.x, SHOP_SELL_RECT.y, SHOP_SELL_RECT.w, SHOP_SELL_RECT.h, '#c78d00');
  text(ctx, '💰 Sell All Harvest', SHOP_SELL_RECT.x + 110, SHOP_SELL_RECT.y + 21, 15, '#fff', 'center', true);
  panel(ctx, SHOP_CLOSE_RECT.x, SHOP_CLOSE_RECT.y, SHOP_CLOSE_RECT.w, SHOP_CLOSE_RECT.h, '#e07b39');
  text(ctx, '✕', SHOP_CLOSE_RECT.x + 15, SHOP_CLOSE_RECT.y + 16, 15, '#fff', 'center', true);
}

function drawWeatherFx(ctx, world, time) {
  const season = seasonForDay(world.day);
  if (WEATHER[world.weather].rain) {
    ctx.strokeStyle = 'rgba(120, 170, 255, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 60; i += 1) {
      const x = ((i * 97 + time / 12) % 1300) - 10;
      const y = ((i * 53 + time / 6) % 820) - 10;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 14);
      ctx.stroke();
    }
  }
  if (season.id === 'autumn') {
    for (let i = 0; i < 14; i += 1) {
      const x = ((i * 173 + time / 40) % 1300) - 10;
      const y = ((i * 89 + time / 25) % 820) - 10;
      leaf(ctx, x, y, 6, time / 800 + i, i % 2 ? '#e07b39' : '#f2b705');
    }
  }
  if (season.id === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 40; i += 1) {
      const x = ((i * 131 + time / 60) % 1300) - 10;
      const y = ((i * 71 + time / 30) % 820) - 10;
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Draw the whole game for this frame. `ui` carries hover and animation state. */
export function drawGame(ctx, world, ui, time) {
  const season = seasonForDay(world.day);
  // Sky and grass.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#8fc97a';
  ctx.fillRect(0, LAYOUT.hudH, CANVAS_W, CANVAS_H - LAYOUT.hudH);
  // Garden frame.
  panel(ctx, LAYOUT.gardenX - 10, 84, LAYOUT.gardenW + 20, 516, 'rgba(122, 160, 90, 0.55)');
  text(ctx, `🌿 Your Garden — ${season.name}`, LAYOUT.gardenX + 6, 116, 20, '#2f5233', 'left', true, 'Georgia, serif');
  text(ctx, 'Click a plot to use your tool · ripe crops glow gold', LAYOUT.gardenX + 330, 116, 13, '#3c5a2e');
  for (let bed = 0; bed < BEDS; bed += 1) {
    for (let col = 0; col < PLOTS_PER_BED; col += 1) {
      drawPlot(ctx, world, bed * PLOTS_PER_BED + col, time);
    }
  }
  // Hover highlight.
  if (ui.hoverPlot >= 0 && !world.shopOpen) {
    const r = plotRect(ui.hoverPlot);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
    ctx.stroke();
  }
  drawGardener(ctx, ui, time);
  drawWeatherFx(ctx, world, time);
  drawHud(ctx, world, ui);
  drawLeftPanel(ctx, world);
  drawRightPanel(ctx, world);
  drawBottomBar(ctx, world);
  drawHelpCard(ctx, world);
  drawShop(ctx, world);
  // Day-change flash.
  if (ui.flashUntil > time && world.dayFlash) {
    ctx.fillStyle = 'rgba(47, 82, 51, 0.9)';
    roundRect(ctx, 340, 300, 600, 54, 12);
    ctx.fill();
    text(ctx, world.dayFlash, 640, 328, 17, '#ffe9a8', 'center', true);
  }
}
