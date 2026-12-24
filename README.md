# Embervale — The Lantern Road

[![Open world](https://img.shields.io/badge/genre-open%20world-brightgreen)](https://github.com/Kodoku05/best-open-world-game-20261224-0000)
[![Play offline](https://img.shields.io/badge/plays-offline%20in%20Chrome-blue)](https://github.com/Kodoku05/best-open-world-game-20261224-0000)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow)](./LICENSE)

An original open-world game in one valley. The six route lanterns have gone dark:
cross Embervale **on foot or by sun-cart**, light every beacon on the Lantern Road,
and bring the roads home.

![Embervale cover](screenshots/1-cover.jpg)

## The world

- **10 landmarks** — Lantern Village, Amber Market, Windmill Hill, Whispering Pines,
  Ember Castle, Stonebridge, Gull Dock, Gull Lighthouse, Sky Shrine and the Sunken Ruins —
  joined by dirt roads over meadows, a winding river, a lake and a sandy coast,
  ringed by snowy peaks.
- **A map that matches the world** — circular minimap always on screen, full parchment
  map on `M` with the dashed Lantern Road, landmark pins and click-to-set waypoints.
- **A character with a task** — Wren the route-keeper, hand lantern in fist, guided by
  golden motes toward the next dark beacon.
- **Systems that reward the route** — parcel runs from Amber Market to named villagers,
  24 fallen star shards to gather, place discovery, XP and levels, stamina, swimming,
  and a living day/night cycle with fireflies after dusk.
- **People and wildlife** — eight villagers who wander and talk, deer that flee,
  gulls over the coast, butterflies and drifting clouds.
- **Sound, all synthesized** — WebAudio wind, birdsong, a plucked wander melody,
  footsteps, cart creaks, lantern chimes and fireworks. `N` or the ♪ button mutes.

## Play

Open `game/index.html` in desktop Chrome (no network, no build step), or serve it:

```sh
node serve.ts          # then open http://localhost:8080
```

| Control | Action |
| --- | --- |
| `WASD` / arrows | Walk (camera-relative) |
| Mouse drag / wheel | Orbit camera / zoom |
| `Shift` | Sprint (stamina) |
| `Space` | Jump |
| `E` | Talk · light lantern · take/deliver parcel · drive the sun-cart |
| `M` | Map (click to set a waypoint) |
| `N` | Sound on/off |
| `P` / `Esc` | Pause |

## Layout

- `game/` — the static game: `index.html`, `style.css`, and one-job modules under
  `game/src/` (`world`, `landmarks`, `character`, `vehicle`, `quests`, `hud`,
  `input`, `audio`, `main`). Three.js is vendored minified under `game/vendor/`.
- `screenshots/` — four real renders of the game (cover, map, sun-cart, night shrine).
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and
  writes `dossier.json` with the kit's `vendor/makefun-game.ts`.
- `shots.json` — the screenshot poses (`?shot=cover|map|cart|night`).

Built for the make.fun bounty *Make the best open world game*
(`best-open-world-game-20261224-0000`). MIT licensed; all names, art and music original.
