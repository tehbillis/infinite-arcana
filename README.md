# Infinite Arcana

A spooky, cosy, witchy match-3 puzzle game: the sister game to Infinite Bubble. Plain HTML, CSS and JavaScript, with no runtime dependencies and no build step.

**Where it is now:** Milestone 1, the toy. One endless board with matching, cascades, special pieces and the moon dial. No goals, levels or saved progress yet. The full brief is in `PROMPT.md`.

## Run it

```sh
npm start              # http://localhost:8080
npm run start:phone    # also prints an address for phones on the same Wi-Fi
```

`?seed=7` in the address deals a particular board. This needs Node.js 22 or newer, and nothing installed.

## Play it

Swipe a piece, or tap it and then its neighbour. With a keyboard: arrows move, Enter picks up, an arrow swaps.

- Four in a line makes a **Comet**, an L or T a **Moon Bomb**, five in a line a **Prism**. Swap two of them together for something bigger.
- Every eighth move is a **Full Moon**: your match leaves at least a Comet behind.

## Checks

```sh
npm install
npx playwright install chromium   # once
npm run check                     # lint, unit tests, then the game in a phone-sized browser
npm run cascades                  # how lively boards are with 4, 5 and 6 kinds
```

## Code map

| Where | What it does |
| --- | --- |
| `js/config.js` | Every tunable number |
| `js/core/play.js` | The rules: `play(state, action)` returns the new state and what happened |
| `js/core/` (the rest) | Board, matching, specials and pairings, moon dial, dealing, legal moves, seeded chance |
| `js/view/playback.js` | Turns those events into animation, sound and vibration |
| `js/view/boardView.js` | Draws the board on its canvas |
| `js/view/pieceArt.js` | All piece art. Replace this one file to change it |
| `js/view/` (the rest) | Input, particles and beams, tweens, blast timing, the dial, layout |
| `js/screens/` | The play screen and the toy's options |
| `js/services/` | Synthesised sound, vibration |
| `css/theme.css` | Every colour and font |
| `tools/`, `tests/` | Local server and cascade measurements; unit and browser tests |

Fonts are IM Fell English SC and Nunito, under the Open Font License (`fonts/`).
