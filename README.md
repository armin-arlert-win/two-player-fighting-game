[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/armin-arlert-win/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/armin-arlert-win/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# EMBER CLASH — Duel of the Twin Flames

A complete two-player fighting game for the [make.fun best two-player fighting game bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200). Two original fighters share one screen and one keyboard in the Ember Temple at dusk: **PYRA**, the Ember Brawler (heavy, hard-hitting), against **AZURA**, the Frost Duelist (fast, long-legged). First to 2 rounds takes the match.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No network, no build step.

| | P1 — PYRA | P2 — AZURA |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Crouch | S | ↓ |
| Punch (fast, short) | F | K |
| Kick (slow, long) | G | L |
| Special (50 meter) | H | ; |
| Block | hold away from opponent | hold away from opponent |

Press Enter to start, Enter again for a rematch.

## The fight

- **Distinct moves, distinct ranges:** punch is fast and short (6–7 dmg), kick is slower with long reach and knockback (10–11 dmg), special fires a projectile — Pyra's Inferno Bolt, Azura's Glacier Shard (14 dmg, costs 50 meter).
- **A match-up to learn:** Pyra hits harder up close; Azura walks faster, jumps higher and her kick out-ranges his. Meter builds on landing hits, so aggression pays.
- **Feel:** hitstop freezes the action on every connect, hits flash white, sparks burst, the screen shakes, and blocks read with a blue shimmer plus chip damage.
- **Rounds:** 60-second clock, best of 3, round pips and super meters on the HUD, K.O. / TIME UP / DRAW banners and a winner screen.

## Structure

- `game/index.html` — the page, a single canvas
- `game/src/config.js` — fighters, moves, controls, tuning
- `game/src/input.js` — two-player keyboard state
- `game/src/fighter.js` — fighter states, physics, attacks
- `game/src/combat.js` — hit resolution, projectiles, hitstop, screen shake
- `game/src/particles.js` — hit sparks, embers, floating text
- `game/src/render.js` — the Ember Temple stage, fighters, HUD, banners
- `game/src/audio.js` — synthesized WebAudio sound effects, no audio files
- `game/src/shots.js` — deterministic screenshot staging (`?shot=fight|clash|ko`)
- `game/src/main.js` — game loop and match state machine
- `main.ts` — the make.fun entry program (copies `game/` + `screenshots/` to `/output`, writes `dossier.json`)

Screenshots in `screenshots/` are real renders of the game's own code: `1-fight` (mid-round brawl), `2-clash` (both specials crossing), `3-ko` (K.O. winner), `4-title` (title screen).

## License

MIT — see [LICENSE](LICENSE).

---
Built for make.fun — [join with referral code `r8j1sy7t`](https://make.fun/?ref=r8j1sy7t).
