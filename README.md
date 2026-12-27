# Infinite Arcana

A spooky, cosy, witchy match-3 puzzle game: the sister game to Infinite Bubble. Plain HTML, CSS and JavaScript, with no runtime dependencies and no build step.

**Where it is now:** Milestone 3, endless. Ten teaching levels, then as many as you like, in ten-level chapters that each end in a Full Moon. There is a Star Map of every chapter; installing and offline play come next. The full brief is in `PROMPT.md`.

## Run it

```sh
npm start              # http://localhost:8080
npm run start:phone    # also prints an address for phones on the same Wi-Fi
```

This needs Node.js 22 or newer, and nothing installed.

## Play it

Swipe a piece, or tap it and then its neighbour. With a keyboard: arrows move, Enter picks up, an arrow swaps.

- Four in a line makes a **Comet**, an L or T a **Moon Bomb**, five in a line a **Prism**. They have no colour: swap one with any neighbour, or line up two alike with it. Swap two specials together for something bigger.
- Every eighth move is a **Full Moon**: your match leaves at least a Comet behind.
- Meet the goals before the moves run out. Each move left over earns 200 points and becomes a special that goes off in a finale, so quick wins earn more stars.
- From level 25, some boards **flow**: pieces follow the moonbeams round the shape, turning up to four corners on later levels. Every Full Moon from level 30 does. Familiars go home by the lit doorways at the ends.
- From level 11, losing or leaving part way uses a life. Lives come back every five minutes. Closing the game doesn't cost one: the level waits for you.

## Publishing

The repo is on GitHub, and GitHub Pages serves `main` at https://tehbillis.github.io/infinite-arcana/. Pushing `main` publishes it; a phone may keep the old files for about ten minutes. "Add to Home Screen" opens it full screen, but it still needs a connection.

## Checks

```sh
npm install
npx playwright install chromium   # once
npm run check                     # lint, unit tests, then the game in a phone-sized browser
npm run sim -- 11 60              # the bot plays levels 11-60: win rates against their targets
npm run economy                   # stardust earned and spent over 30 days
npm run bake                      # work out levels 11-300 again (a few minutes)
npm run icons                     # paint the app icons from the game's art again
npm run cascades                  # how lively boards are with 4, 5 and 6 kinds
```

## Code map

| Where | What it does |
| --- | --- |
| `js/config.js` | Every tunable number |
| `js/core/play.js` | The rules: `play(state, action)` returns the new state and what happened |
| `js/core/` (the rest) | Board, matching, specials, blockers, goals, flow (which way pieces travel) and falling, nightshade, moon dial, dealing, seeded chance |
| `js/levels/` | The teaching levels, the generator, how hard each level should be, the bot that tunes them, and the baked results |
| `js/economy/` | Lives, wallet, shop, Daily Fortune, Moon Tasks, and what a level pays or costs. Pure, with the time passed in |
| `js/profile.js` | Holds the player's progress and saves every change at once |
| `js/view/playback.js` | Turns events from the rules into animation, sound and vibration |
| `js/view/boardView.js` | Draws the board on its canvas |
| `js/view/lanes.js` | The lanes, moonbeams and doorways of a flowing board |
| `js/view/pieces/` | All the art on the board. Each file in `themes/` draws every piece in one look, and the player picks one in Settings. Reached only through `js/view/pieceArt.js` |
| `js/view/art/` | Drawings for the other screens, as SVG: tarot cards, the shelf, the cauldron, constellations. `js/view/card.js` lays the board’s pieces over a card |
| `js/view/` (the rest) | Input, particles and beams, tweens, the dial, icons, building HTML |
| `js/screens/` | One file each: home, Star Map, the card that opens a level, play (a level or a lesson), victory, losing, How to Play, choosing the pieces, Apothecary, fortune, Moon Tasks, lives, settings |
| `js/services/` | Storage, clock, synthesised sound, vibration, and making later levels in the background |
| `css/theme.css` | Every colour and font |
| `tools/`, `tests/` | Local server, simulators and level bake; unit and browser tests |

Fonts are IM Fell English SC and Nunito, under the Open Font License (`fonts/`).
