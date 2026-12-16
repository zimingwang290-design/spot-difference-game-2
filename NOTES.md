# Snowglobe Market — build notes

Entry for make.fun `best-spot-the-difference-game-20261216-0400`
($100, opened 2026-12-16 12:00 CST, deadline 2026-12-17 12:00 CST,
no entry fee). Built fresh in one session after the contest opened;
theme and artwork are new (yesterday's Double Lantern was structure
reference only).

## Design

- Six winter night-market scenes, 49 differences total:
  Lantern Alley 9, Hotpot Stall 8, Ice Rink 8, Bookshop Window 8,
  Train Platform 8, Rooftop Greenhouse 8.
- Every picture is procedural canvas art (`game/src/scenes.js`).
  A scene painter takes a variant object: ORIGINAL = all flags off,
  TWIN = difference flags on, so pictures differ exactly at the
  listed spots. Seeded RNG keeps stars/snow identical in both.
- Difference kinds are mixed on purpose: colour changes (lantern,
  awning, stripe), missing objects (cat, bird, cone, pot, menu
  board), state changes (lamp dark, signal red→green, lid on the
  hotpot, crescent moon), and text changes （茶→酒， 北站→南站，
  banner wording, poster character).
- Game feel: click either picture, red ring + green check on both,
  ripple animation, combo multiplier (×1–×5), wrong click = shake +
  red flash + −5 s, 3 hints per scene (−50 pts, pulsing dashed
  ring), per-scene countdown (3:00–3:40), time bonus on completion,
  scene chips with ✓ state, progress bar, win overlay, keyboard
  shortcuts (1–6 / H / R), synthesized WebAudio chimes with mute.

## Files

- `game/index.html` + `game/src/{style.css,scenes.js,audio.js,main.js}`
  — the whole game, offline, no external assets.
- `main.ts` — courier: copies `game/` + `screenshots/` to `/output`
  (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via the
  vendored `vendor/makefun-game.ts` (kit copy, unchanged).
- `screenshots/` — 4 real headless-Chrome renders staged with
  `?shot=cover|rink|greenhouse|win`, each ≤1280 px long side,
  ≥480 px short side, ≤256 KiB JPEG.
- `shots.json` — the staging queries used for the screenshots.

## Checks done locally

- `node --check` on all three game scripts.
- Scene catalogue sanity: 6 scenes, 49 differences, unique ids,
  all click targets inside the 640×480 picture.
- Headless Chrome renders of every `?shot=` state inspected
  visually (markers, counter, overlay all present).
- `MAKEFUN_OUTPUT_DIR=out node main.ts` writes game, screenshots
  and dossier.json without error.
