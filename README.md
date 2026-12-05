# EMBERSTAR 3D: Survival Protocol

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/mohamad824/best-space-exploration-game-20261204-1200-v3/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/mohamad824/best-space-exploration-game-20261204-1200-v3/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

An entry for the make.fun bounty [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

Your ship, the Emberstar, is wrecked after a crash landing. A storm wall is eating the galaxy and reaches you in **30 sols**. Explore a catalogued galaxy of **109,228 stars** and **772,971 procedural planets**, harvest what you need, fight the guardian ships that hold the rich worlds, rebuild your ship system by system — and light the **Extraction Beacon** before the wall arrives.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static HTTP server). No network needed.

| Key | Action |
| --- | --- |
| W / A / S / D | Fly the ship (thrust, turn, brake) · walk on the surface |
| Space / mouse click | Fire weapons / blaster |
| F | Scan the nearest planet |
| L | Land on a planet · lift off from the surface |
| E | Harvest a resource crystal (hold) |
| G | Galaxy chart — click a star, Enter to jump |
| B | Shipyard console (repair, build, skills, refine fuel) |
| Mouse drag / wheel | Orbit camera · zoom |
| Shift | Sprint on the surface (drains oxygen faster) |

## The loop

1. **Survey** — fly to planets and scan them. Every first scan is a named discovery in your log, with a resource readout: Fuel Crystal, Alloy, Bio-Matter, Tech Cores.
2. **Land and harvest** — walk multi-octave-noise terrain under an oxygen clock. Glowing crystal clusters yield resources; grazers, venom spitters, horn chargers and the rare spined apex share the ground with you.
3. **Break the guard** — rich worlds are held by bronze-crimson guardian ships with shield and hull pools. Landing stays blocked until the guard is broken; their wreckage drops Tech Cores.
4. **Rebuild** — repair 7 wrecked ship systems (hull, engine, life support, sensors, weapons, shields, cargo), then build tier-II modules and the Star Drive.
5. **Escape** — build the Extraction Beacon before sol 30. Lose if your hull reaches zero or the storm wall arrives first.

## Systems

- **Galaxy**: seeded spiral catalog, 3D chart with orbit/zoom, star name plates, a thick glowing route line with jump fuel and sol costs, and the storm wall closing over the rim.
- **Flight**: thrust-and-drift physics with banking, engine particle trails, pirate drones that chase and shoot.
- **Guardians**: deterministic counts by planet wealth, shield/hull HP bars, named ships, landing blockade, Tech Core drops, GUARD BROKEN banners.
- **Surface**: vertex-color-shaded heightfields (pale highlands, dark lowlands, slope rock, lava pools), detailed fauna with legs, horns and glowing eyes, oxygen and suit integrity.
- **RPG depth**: XP and levels, three skills (Survival, Engineering, Combat), a five-quest chain (Repair → Survey → Arm → Build → Beacon), crafting at the shipyard, a narrated discovery log, procedural WebAudio sound.

## Tech

Static files, no build step. Three.js is vendored under `game/vendor/`; the game's own source is 33 single-job ES modules under `game/js/`. The hand-in program `main.ts` (Node 22) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `buildDossier`.

## License

MIT — see `LICENSE`.
