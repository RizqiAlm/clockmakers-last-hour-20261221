# THE CLOCKMAKER'S LAST HOUR — escape the tower before the bell

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/RizqiAlm/clockmakers-last-hour-20261221/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/RizqiAlm/clockmakers-last-hour-20261221/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

Entry for the make.fun bounty [Make the best escape room game](https://make.fun/bounty/best-escape-room-game-20261221-1600).

Sunset inside a giant clock tower, in deep teal, brass and orange: one
round room in a single frame, a gear-rimmed sunset window, and a clock
stopped at 7:42 in plain sight. That stopped time is the key to three
locks in a chain — a keypad safe, a brass-key cabinet, and a great gear
dial on the round vault door — while the bell counts down ten minutes
and every found thing (screwdriver, torn note, candle, brass key, small
gear, oil can) waits in the inventory bar below. Search the bookshelf
and workbench, read the note, fit and oil the missing gear, and turn
the dial back to the hour the tower stopped before the sun touches the
spire.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network, no build step, no assets — every pixel is
canvas vector art and every sound is synthesized with WebAudio.

- Mouse — search the room, open panels, press the keypad, turn the dial
- Digits / ENTER — type the keypad code · ← → — turn the gear dial
- H — hint (costs 30 seconds) · M — mute · R — restart · ESC — close panel

## Layout

- `game/index.html` — page shell
- `game/src/state.js` — room state, item catalogue, locks, bell timer
- `game/src/puzzles.js` — the three-lock chain: clock clue, keypad, key, gear dial
- `game/src/render.js` — sunset tower room, cover, close-up panels, win/lose
- `game/src/audio.js` — procedural clicks, locks, ratchets and the bell
- `game/src/main.js` — input routing, timer, frame loop
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes the dossier)
- `screenshots/` — four real renders: cover, the one-frame room, keypad close-up, escape
