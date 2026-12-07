[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/giber76/best-point-and-click-game-entry/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/giber76/best-point-and-click-game-entry/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

# The Last Light of Gull Rock

An original point and click adventure for the [make.fun best point and click game bounty](https://make.fun/bounty/best-point-and-click-game-20261206-2000).

You are Wren, keeper of Gull Rock lighthouse. The great lamp is dark, a gale is up, and a supply ship is fighting the swell toward the rocks. Light the lamp before she reaches them.

**The puzzle chain** — every step comes from the story, not from trying everything on everything:

- Read Tomas's journal: *"The lamp key sleeps where the cat naps. The chest holds what the lamp thirsts for."*
- Pet Barnacle the cat — she remembers kindness, and only then gives up the iron lamp key she has been guarding.
- Unlock the sea chest with the key: oil flask and flint inside.
- Unlock the lamp room door, climb the winding stair, oil the great lamp, and strike the flint.

**How to play**

- **Click** a hotspot and Wren walks there and acts — look, take, talk, unlock. **Tab** cycles hotspots, **Enter** uses the highlighted one.
- **Click an inventory item** (or press 1–5) to pick it up, then click where to use it. Right-click puts it away.
- **H** asks Wren for a hint, **M** mutes the rain and chimes, **R** restarts after the win.
- The cat remembers whether you petted her; wrong combinations get their own answers.

Two painted scenes (the keeper's cottage, the lamp room), a title screen that opens on the lighthouse in the storm, a dialogue box with typewriter lines, an inventory strip, hover verbs, walk-to actions, and synthesized WebAudio sound — no audio files, no network, no build step: `node serve.ts`, then open http://localhost:8080.

## Layout

- `game/` — the playable game as static files (`index.html` + `src/` modules, no libraries)
- `screenshots/` — four real renders of the game's own code (cover, chest open, lamp room, win)
- `shots.json` — the `?shot=` states that produce the screenshots
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
