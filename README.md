# lantern-lake-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/narida11/lantern-lake-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/narida11/lantern-lake-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Lantern Lake — cast into the dusk, mind the line.** A complete fishing game
that plays offline in a desktop browser from static files: no build step, no
libraries, no network requests, every sound synthesised with WebAudio.

You fish from a lantern-lit dock over a cross-section lake, so the fish are
always visible under the surface. Hold to charge a cast and release to throw;
watch the bobber through nibbles to the plunge; set the hook; then fight the
fish on a line-tension meter — reel while it rests, ease off when it surges,
or the line snaps.

- **12 species** with their own hours, depths, patterns and prices — dawn
  Cherry Trout, dusk Lantern Koi, night Moon Eel, and the legendary Golden
  Sturgeon in the deep.
- **A living day**: dawn melts to noon to the long amber evening to a
  firefly night, and the species on the feed change with the light.
- **Catch log** with a collection grid, personal bests, and a daily ledger
  showing exactly what the day was worth, fish by fish.
- **Dock shop**: five baits, four rods, and gear (wide lantern, lucky charm,
  big basket) bought with the coins your catches earn.
- **Daily targets** with coin bonuses, day summaries, and progress saved in
  the browser between sessions.
- **Procedural sound**: casts, splashes, plips, reel clicks, line creaks,
  catch jingles, birds by day and crickets by night. `M` mutes.

Controls: hold mouse or `Space` to cast and reel, click/`Space` to hook,
`B` shop, `L` log, `H` help, `Q`/`1–5` bait, `R` reel in, `P` pause,
arrow keys nudge aim.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser. The entry program
(`main.ts`, Node 22) copies `game/` and `screenshots/` to the output
directory and writes `dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game in its deterministic showcase
scenes (`game/index.html?shot=fight`, `?shot=catch`, `?shot=log`,
`?shot=shop`).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
