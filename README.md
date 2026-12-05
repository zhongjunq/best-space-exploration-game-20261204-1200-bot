# Starlight Salvage

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/zhongjunq/best-space-exploration-game-20261204-1200-bot/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/zhongjunq/best-space-exploration-game-20261204-1200-bot/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Pilot the salvage skiff **Kestrel** across the procedurally generated Veyra Reach. Every burn costs fuel, every planet hides a decision: scan it first and spend the fuel to reach it, or save the burn for a wreck that pays better? Crack asteroids, strip derelict freighters, dock at Kestrel Anchorage for free fuel, and haggle with Tollgate Outpost when you are short. Scan all seven planets and recover three pre-Collapse relics to complete the Grand Survey — before your fuel and your nerve run out. A discovery log records everything you find, and some finds change the map itself: scan the gas giant Bruma and a hidden moon surfaces in its shadow.

## How to play

Serve `game/` with any static server and open `game/index.html` in desktop Chrome. No network, no build step — plain canvas JavaScript with synthesized WebAudio sound.

- **W / ↑** — thrust (burns fuel, watch the gauge)
- **A / D / ← / →** — turn
- **S / ↓** — retro brake
- **Click** — set a course; the autopilot steers and burns toward it (any manual key cancels it)
- **E** — scan the nearest body in range (reveals ore, salvage, relic signals)
- **F** — hold to mine a scanned planet, salvage a wreck, or crack a nearby asteroid
- **M** — star map (whole system at a glance)
- **R** — buy 50 fuel for 25 salvage at Tollgate Outpost · restart after the run ends

Fuel is the whole game: thrust is the only way to move, Anchorage refuels free when you dock slow, and running dry far from home leaves you stranded in the dark.

## Hand in locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

<sub>Entered on [make.fun](https://make.fun/?ref=yean4thj&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
