# Tideglass Pier

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/mhmmdluthfi/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/mhmmdluthfi/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

One pier, one day, every fish counted. Cast from a wooden pier into a painted
bay, watch the fish rise to your bobber beneath the surface, strike on the
bite, and fight it home on a singing line. Log all twelve species, sell the
basket at the tackle shop, upgrade your rod, bait and line — and see what
the day was worth when dusk falls.

## How to play

- **Cast** — hold `SPACE` or the mouse to charge power, release to cast.
  `↑`/`↓` or mouse height trims the angle. Farther water, grander fish.
- **Strike** — nibbles telegraph the bite; hit `SPACE`/click the instant the
  red **!** pops. Too early spooks it, too late and it spits the hook.
- **Reel** — hold to reel, but ease off when the fish surges or the line
  snaps in the red. Let it go slack too long and it shakes free.
- **Log** (`L`) — every species, counts, best weights and values.
- **Shop** (`B`) — sell the basket (`S`), buy rod / bait / line upgrades (`1`–`3`).
- `P` pause · `M` mute · `Esc` close panels.

The clock runs 06:00 → 19:30 with the sky melting from dawn gold to dusk
violet; the lighthouse lamp comes on as the light fails. Twelve original
species from Mote Minnow to the legendary Gilded Sunperch, plus the
occasional old boot.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` in any desktop browser — plain static files, no
build step, no network requests, all sound synthesized with WebAudio.
`?seed=N` replays a deterministic day; `?shot=leap|cast|fight|log` stages
the screenshot frames.

## Features

- Hand-painted Canvas 2D bay: layered hills, lighthouse, animated water with
  sun glitter, god-rays, kelp beds, coral and ambient fish under the surface.
- Visible underwater approach, nibble telegraphs, strike window, tension
  fight with surges, stamina, leaps, slack/snap failure states.
- Catch streaks that pay bonus coins (+10% per consecutive catch, capped at
  +50%, broken by a lost fish), and afternoon weather: a brief shower rolls
  over the bay, then a rainbow and golden glints as it clears.
- Catch counter, coin purse, basket value, full catch log and tackle shop
  with three upgrade lines, day-end grade for what the day was worth.
- Synthesized audio: cast whoosh, splashes, bite plips, reel clicks, tension
  creaks, catch jingles, water-and-gull ambience.
- Keyboard and mouse both fully playable; seeded RNG throughout.
