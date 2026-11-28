# Gobble's Great Escape

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/kai0x3/turkey-run-game/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/kai0x3/turkey-run-game/reward.svg)](https://make.fun/c/turkey-run-game-01)

A turkey escape game for the [turkey-run-game-01](https://make.fun/c/turkey-run-game-01) bounty on make.fun.

## The game

Thanksgiving is coming, and Gobble the turkey is not on the menu — not if he
can help it. Outrun the farmer across the farmyard, through the barn and
past the kitchen, and reach the forest gate 1500 metres away.

- **Run, jump, slide, dash** — Space / click to jump (press again mid-air
  for a double jump), ↓ to slide under the swinging carving knives,
  Shift / X to dash (a dash smashes hay bales and pumpkins).
- **The farmer is always behind you.** Every stumble costs a heart and lets
  him gain ground; grab corn to push him back. Lose all 3 hearts — or let
  him catch up — and you are caught.
- **Three stages, one harder than the last:** the Farmyard (fences, hay,
  puddles, rolling pumpkins), the Barn (swinging knives, rolling pins hurled
  by the farmer), the Kitchen (a glowing hot oven, falling carving knives).
- **Score** from distance and corn, with a best score kept on your machine.
- **Sound** is all synthesised with WebAudio — gobbles, flaps, thuds, a
  plucked melody — with M to mute. No audio files, no network requests.

## Play it

Serve `game/` with any static server and open `index.html` in desktop
Chrome, for example:

```sh
python3 -m http.server 8080 --directory game
```

then open http://localhost:8080. Keyboard and mouse (or touch) both work.

## Screenshots

The four shots under `screenshots/` are real renders of the game, staged
deterministically with `?shot=start|play|kitchen|end|escaped&seed=N`
(see `shots.json`): the title screen, a run through the farmyard, a run
through the kitchen, and the escaped end screen.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` (Node 22, standard library only).
- `game/index.html` — the page; `game/src/` holds the game, one file per job:
  `config.js` (tuning, stages, palette), `random.js` (seeded RNG),
  `audio.js` (synthesised sound), `input.js` (keyboard, mouse, touch),
  `world.js` (state, hazards, the farmer), `render.js` (all canvas art, HUD
  and screens), `shots.js` (deterministic screenshot scenes), `main.js`
  (boot and the game loop).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see [LICENSE](LICENSE).
