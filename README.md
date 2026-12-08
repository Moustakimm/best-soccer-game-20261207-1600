# Neon Kickoff

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Moustakimm/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Moustakimm/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Neon Kickoff** is an original 2D top-down arcade soccer game: 5v5, Neon Red vs
Blue Bolt, under the floodlights. One 90-second match, keyboard + mouse,
no libraries, no network requests — just open `game/index.html` in a desktop
browser and play.

## How to play

You are the red striker, **#9**.

| Input | Action |
|---|---|
| WASD / arrow keys | Move |
| Shift | Sprint (drains stamina, regens when you stop) |
| Space | Pass to the nearest teammate in your facing direction — or shoot when you are close to goal |
| Mouse click | Pass or shoot toward the click point (click near the enemy goal to shoot) |
| R | Restart the match |

## The game

- **Full pitch** — centre circle, halfway line, penalty and six-yard boxes, penalty spots, corner arcs, two goals with nets.
- **Ball physics** — friction, bouncing off the touchlines, a motion trail and a shadow that shrinks as the ball rises, so fast balls stay readable. Shots rise; passes travel.
- **Team AI** — teammates make support runs, opponents press the carrier and drop back to defend, keepers track the ball along their line and rush out on close chances.
- **Match flow** — a 90-second clock and scoreboard top-centre, a big **GOAL!** banner and a roaring crowd whenever the ball crosses the line, kickoff resets, and a full-time screen with the winner and a Play Again button.
- **Sound** — synthesized WebAudio beeps: kicks, passes, whistles and a goal cheer. No audio files.

## Files

```
game/
  index.html        page + canvas
  style.css         page styling
  src/
    config.js       pitch geometry, teams, constants
    input.js        keyboard + mouse
    audio.js        WebAudio sound effects
    pitch.js        pitch, goals, crowd strip, scoreboard
    ball.js         ball physics, trail, shadow, height
    players.js      teams, movement, stamina, AI
    match.js        clock, score, GOAL! banner, full time
    game.js         the loop: kickoff, passing, shooting, tackles
screenshots/        4 real renders (1280x720 JPEG)
main.ts             builds the entry: copies game/ + screenshots/ to the
                    output dir and writes dossier.json (Node 22, no deps)
vendor/
  makefun-game.ts   make.fun dossier library, copied from the kit unchanged
```

## Build the entry

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes `out/game/`, `out/screenshots/` and `out/dossier.json`.

## License

MIT — see [LICENSE](LICENSE).
