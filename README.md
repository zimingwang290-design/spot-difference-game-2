# Snowglobe Market — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/zimingwang290-design/spot-difference-game-2/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/zimingwang290-design/spot-difference-game-2/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

A snowy night market inside a snowglobe, pictured twice. **Snowglobe
Market** is a complete spot-the-difference game that runs offline in a
desktop browser from static files — no build step, no network requests,
no external assets. Every picture is drawn procedurally on canvas and
every sound is synthesized with WebAudio.

## Play

Open `game/index.html` in Chrome (or serve the folder with any static
HTTP server). The **ORIGINAL** and its **TWIN** sit side by side; click
each difference in either picture before the scene timer runs out. The
header always shows how many you have found and how many are still
hiding.

- **6 scenes, 49 differences** — Lantern Alley (9), Hotpot Stall (8),
  Ice Rink (8), Bookshop Window (8), Train Platform (8) and Rooftop
  Greenhouse (8).
- **Score and combo** — 100 points per find, multiplied by a combo that
  grows with every clean click and resets on a mistake. Finishing a
  scene converts leftover time into bonus points.
- **Mistakes cost time** — a wrong click shakes the picture, flashes
  red and melts 5 seconds off the clock.
- **Hints** — three per scene; a dashed ring pulses around a hiding
  difference for 50 points.
- **Keyboard** — `1`–`6` jump between scenes, `H` for a hint, `R` to
  restart the scene.
- **Sound** — synthesized chimes for finds, mistakes, hints and wins,
  with a mute toggle.

Found differences are ringed in red on both pictures with a green check
badge, and each find tells you in words what changed ("The snowman lost
its carrot nose").

## How it works

Each scene is a painter function in `game/src/scenes.js`. The ORIGINAL
is painted with every difference flag off and the TWIN with them on, so
the two pictures differ exactly where the difference list says — a moon
turns crescent, a cat leaves its wall, a signal turns green. Seeded
random snow and stars land identically in both pictures.
`game/src/main.js` holds the game state, timer, scoring and click
handling; `game/src/audio.js` is a tiny WebAudio chime box.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` — or `$MAKEFUN_OUTPUT_DIR` locally — and
writes `dossier.json` with the vendored make.fun library:

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game staged with `?shot=cover`,
`?shot=rink`, `?shot=greenhouse` and `?shot=win`.
