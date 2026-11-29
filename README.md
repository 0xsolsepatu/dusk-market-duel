# Dusk Market Duel

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/0xsolsepatu/dusk-market-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/0xsolsepatu/dusk-market-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A complete, original two-player fighting game that plays offline in a desktop
browser from its own files — built for the
[best two-player fighting game bounty](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
on make.fun.

## The game

Two fighters meet at a night market at dusk: **LAYANG the kite seller** (fast,
long reach) against **BARA the satay cook** (slow, heavy, hungry for a win).
Best of three rounds, a 60-second round timer, and a meter that fills as you
land hits — a full meter unlocks your signature special.

- Light and heavy attacks with distinct reach, startup and recovery
- Block (hold away from your opponent), jump, dash, and a full-meter special
- Hit-stop, knockback, spark and dust effects, a crowd that jumps when a big
  hit lands
- A CPU opponent for solo play, a demo/attract mode, and a title screen

## Controls

| | Player 1 (Layang) | Player 2 (Bara) |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold away) | ↓ (hold away) |
| Light | F | , |
| Heavy | G | . |
| Special (meter full) | H | / |
| Dash | Left Shift | Right Shift |

`1` two players, `2` vs CPU, `3` demo · `R` rematch · `Esc` menu.

## Play it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network: `game/` is plain static files and every script it
loads lives under `game/`. Sounds are synthesised in the browser with the Web
Audio API.

## Layout

- `game/src/config.js` — tuning numbers, colours, fighters and moves
- `game/src/random.js` — the seeded random generator
- `game/src/input.js` — keyboard and mouse input for both players
- `game/src/fighter.js` — one fighter's state machine and moves
- `game/src/ai.js` — the CPU opponent and the demo pilot
- `game/src/world.js` — the match: rounds, timer, hits, particles
- `game/src/render.js` — the stage, the fighters, the HUD and the banners
- `game/src/audio.js` — synthesised sound effects
- `game/src/shots.js` — the deterministic screenshot scenes
- `game/src/main.js` — boot, screens and the fixed-step loop

## Screenshots

The four shots in `screenshots/` are real renders of the game's own code,
staged deterministically (`?shot=cover|select|special|ko&seed=1`): a heavy hit
landing, the title screen, a full-meter special connecting, and the knockout.

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=r4c0y56z&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
