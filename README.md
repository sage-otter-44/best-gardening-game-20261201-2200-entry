# Verdant Acres — a cozy gardening game

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200/?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/sage-otter-44/best-gardening-game-20261201-2200-entry/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200/?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/sage-otter-44/best-gardening-game-20261201-2200-entry/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200/?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Verdant Acres** is a cozy 2D garden you tend through four seasons. Plant seeds,
water the soil, shoo aphids, harvest ripe crops and sell them in the seed shop —
all offline, in a desktop browser, with keyboard and mouse.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step, no account.

- **Plant:** pick a seed from the Seed Pouch (keys `1`–`8` or click), then click
  an empty plot.
- **Water:** press `W` (or the Water tool) and click a plot. Wet soil grows a
  full day; dry soil grows half as fast. Rain waters everything for free.
- **Harvest:** press `H` (or the Harvest tool) and click a crop that glows gold.
- **Sell:** the Harvest Basket's *Sell All* button, or the Seed Shop (`S`).
- **End the day:** `Space` or the *End Day* button. Crops grow overnight and a
  new day — sometimes a new season — begins.
- **Pests:** an aphid may land on a crop; click it to shoo it before it nibbles
  a growth stage overnight.
- **Seasons:** each season lasts 7 days. Crops in season sell for 1.5×, so
  planting for the season that is coming pays off.
- **Goals:** six garden goals pay coins when finished. Gentle music and sound
  effects are synthesized live (WebAudio) — `M` mutes.

A first-time player can plant, water, harvest and sell within a minute; the
on-screen help card explains the controls.

## The garden

- 8 original crops across the four seasons: Sprout Pea, Radish, Sunberry,
  Melon, Pumpkin, Mooncap, Frost Kale and Snowberry — each with four visible
  growth stages (seed, sprout, growing, mature).
- 24 plots in 4 beds, soil moisture that carries between days, weather
  (sun, cloud, rain, breeze) with a 3-day forecast, a season calendar, pests,
  a shop, coins, a day counter and garden goals.
- All art, sounds, music and names are original, drawn and synthesized in code.

## Layout

- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` (Node 22, standard library only).
- `game/index.html` — the page; `game/css/style.css` — page chrome.
- `game/src/config.js` — crops, seasons, weather, quests, tuning.
- `game/src/rng.js` — seeded random generator.
- `game/src/world.js` — garden state and rules.
- `game/src/audio.js` — WebAudio music and sound effects.
- `game/src/render.js` — all canvas drawing.
- `game/src/input.js` — mouse and keyboard.
- `game/src/shots.js` — deterministic staged scenes for the screenshots.
- `game/src/main.js` — game loop and wiring.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — four real browser renders of the game:
  `1-cover.jpg` (summer play, watering can mid-use),
  `2-shop.jpg` (autumn, seed shop open),
  `3-rain.jpg` (spring rain), `4-winter.jpg` (winter harvest).

## Verify

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Run it twice and compare the two outputs — they are byte-identical.
Play-test in a browser: `?selftest=1` runs a scripted plant → water →
grow → harvest → sell loop and reports on `window.__verdantTest`;
`?shot=cover|shop|rain|winter` stages a deterministic screenshot scene.

## License

MIT — see `LICENSE`.
