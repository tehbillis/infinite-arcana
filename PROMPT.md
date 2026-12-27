# Build the base game: Infinite Arcana (working title)

Build a spooky, cosy, witchy match-3 puzzle game with endless levels. It is the sister game to Infinite Bubble, my bubble shooter, and the two should feel like they come from the same world. I want it to be really fun: easy to pick up, satisfying in the hands, and hard to put down because the next level always looks inviting.

This first build is about the gameplay. The final art comes later, when we art board the designs together, and multiplayer comes after that. So put your effort into how the game plays and feels, and keep the art simple and easy to replace.

## Learn from the sister game first

Infinite Bubble is at `../infinite-bubble`. Treat it as read-only and never change anything there. Before planning, read:

- `README.md`: the tone, how levels are balanced, the checks and the code map.
- `css/style.css` (the first 60 lines) and `js/themes.js`: the dark tarot-deck look, its colour variables and its fonts.
- `js/levels.js`, `js/solver.js` and `tools/sim.js`: seeded levels, target pass rates and the bot that sets the difficulty.
- `js/lessons.js`: how new things are introduced one at a time.
- `js/audio.js` and `js/util.js`: synthesised sound, the seeded random generator, and the `CONFIG` numbers for lives and prices.
- `js/storage.js` and `js/content.js`: lives, stardust, the Apothecary's powerups, the Daily Fortune and Moon Tasks.

Keep what works there:

- Plain HTML, CSS and JavaScript, with no runtime dependencies and no build step. Mobile-first, and good on tablet and desktop.
- Levels built from a seed, so level N is the same for everyone and the campaign never ends.
- Ten-level zodiac chapters that rise in difficulty to a Full Moon boss, then ease off.
- Warm, slightly mystical wording. Spooky means candlelight and black cats, never gore.

Do these differently:

- Use native ES modules instead of scripts sharing one global scope. Tests in Node import the same files.
- `ui.js` there grew past 5,000 lines, `style.css` past 3,300 and `game.js` near 2,500. Split by responsibility from the start: one screen per file, one stylesheet per area. When a file passes about 400 lines, check whether it is doing two jobs.
- The bot there needed far more shots than real people, so levels came out too easy (97% of first tries won). Record each attempt locally from the start, so we can correct the bot with real play.

Small helpers can be copied and adapted. Don't build a shared library between the two games.

## How it plays

**Board.** Up to 8 columns by 9 rows, with shaped boards made by leaving cells out. Portrait phones first. Levels use 4 to 6 kinds of piece.

**Pieces.** Placeholder set: crescent moon, crystal, potion bottle, mushroom, candle, all-seeing eye. Each needs its own silhouette as well as its own colour, so the game works for colour-blind players and reads at a glance.

**A move.**
1. Swipe a piece toward a neighbour, or tap one and then the other. Mouse and keyboard work too.
2. A swap must make a match, or involve special pieces that combine (a Prism can swap with any piece). Otherwise it slides back and costs nothing.
3. Three or more in a row or column clear. Pieces fall, new ones drop in, and any new matches cascade until the board settles.
4. Win and lose are checked only once the board has settled, so a last-move cascade can still win.

A board never starts with a match already made, and always has at least one legal move. If a settled board has none, reshuffle it for free with a small flourish.

**Special pieces.**

| Made by | Piece | Effect |
| --- | --- | --- |
| 4 in a line | Comet | Clears a whole row or column |
| 5 in an L or T | Moon Bomb | Clears the pieces around it |
| 5 in a line | Prism | Clears every piece of the kind it is swapped with |

Swapping two specials together makes a bigger effect. Define all six pairings in one table. A special caught in another's blast goes off too.

**The signature twist: the moon dial.** Every move turns the moon one phase, and every eighth move is a Full Moon. On that move, even a match of three leaves a Comet behind. Players can always see how many moves away it is, so they can plan a big turn around it. Put this behind one setting so we can compare playing with and without it. If it doesn't make the game more fun, we drop it.

**Goals.** Each level has a move limit and one or two goals:
- Collect a number of certain pieces.
- Break the wax seals under the pieces by matching on top of them.
- Guide a lost familiar (a cat, an owl) down to the bottom of the board.

**Blockers.** Introduce one at a time:
- Thorns hold a piece in place until it is matched.
- Tombstones fill a cell and crumble when matches are made beside them.
- Crystal shells take two matches beside them to crack.
- Nightshade spreads after any move that doesn't clear some of it.

**Winning.** Leftover moves turn into specials that go off in a finale, adding to the score. Levels give one to three stars. **Losing** shows how close you came and offers more moves for stardust, or an instant retry if a life is left.

## Lives, stardust and daily rewards

These are part of the game from Milestone 2, and should feel familiar to anyone who plays Infinite Bubble. Start from its numbers (its code is the reference), then tune them for this game.

- **Lives.** Ten at most, and one comes back every 5 minutes, including while the game is closed. A life is lost only by losing a level, or leaving it after the first move. The ten teaching levels never cost one. With no lives left, a gentle screen counts down to the next one and offers a refill for stardust.
- **Stardust.** The one currency, earned only by playing and never sold for money. It comes from winning levels, earning new stars and daily rewards. Replaying an easy level must not be a way to farm it.
- **The Apothecary.** A small shop where stardust buys a refill of lives and three powerups to use during a level. None of them uses up a move:
  - Silver Athame: removes any one piece, or breaks one layer of a blocker.
  - Witch's Broom: sweeps a whole row.
  - Stir the Cauldron: reshuffles the board.
- **Daily Fortune.** Once a day, pick one of three face-down tarot cards for stardust, powerups or lives. Rewards grow with each day in a row. Missing a day resets the run kindly, with no scolding.
- **First win of the day.** A stardust bonus, marked on the Play button.
- **Moon Tasks.** Three small goals each day, such as clearing 150 crystals, making 5 Comets or winning 3 levels. Each is a moon that waxes as it fills and pays stardust when claimed. Finishing all three gives a bonus gift. Describe the tasks in one table, and choose the day's three from the date and the player, so reloading never changes them. Only offer tasks the player can do with what they have unlocked. Progress comes from the events the board logic already returns, and shows on the home and win screens.

Rules for all of it:
- Every level can be won without powerups, and the bot sets move limits without using them.
- Keep the numbers and prices in config, with the rewards in tables. Pay every reward through one function, and spend through one function.
- This logic is pure too: it lives apart from the board logic, and the current time is passed in, so tests can move the clock. A device clock set backwards must not break lives or daily rewards.
- Save a reward or a spend at once, so closing the game mid-animation never loses it or pays it twice.
- The simulator also prints stardust earned and spent for a typical player over 30 days, so the economy is neither stingy nor meaningless.

## Make it feel wonderful

This matters as much as the rules. Start from these values, keep them all in one config file, and tune them by playing:

- A piece reacts to the finger on the next frame. A swap takes about 130 ms, a clear about 180 ms, and falling pieces accelerate and land with a slight squash.
- Input is never ignored. A swap made while the board is settling is remembered and played as soon as it can be.
- Cascades escalate. Each step rings one note higher on a pentatonic scale, with more particles and warmer praise. Long cascades speed up a little, so they never feel like waiting.
- Specials feel powerful, with a tiny pause before impact, a light screen shake, a burst and a deep sound.
- Goal pieces fly to the goal counter, which bumps as each one lands.
- After about 5 seconds idle, a good move wiggles gently.
- From winning to playing the next level is one tap and under 2 seconds of waiting, and the finale can be skipped.
- Sound is synthesised, with no audio files. Haptics where the device supports them. Sound, music and haptics can each be turned off.
- `prefers-reduced-motion` removes shake and large movement but keeps the game readable.

Keep players coming back through good puzzles, near misses that are honest, and steady discovery. No ads, no purchases, no fake urgency, and never rig the falling pieces against the player.

## Endless levels and difficulty

- `level(n)` is a pure function of the level number. It gives the board, goals, blockers, move limit and star scores for any n, including 10,000.
- Falling pieces come from a seeded generator too, using the level and the attempt number. A retry has the same board but different falls, and any game can be replayed exactly from its seed and its list of actions.
- Levels 1 to 10 teach through play, one idea each, with almost certain wins. After that, something new arrives every 5 to 10 levels, until every goal and blocker has appeared. Keep that schedule as a single table of data.
- Difficulty is a target first-try win rate: about 95% while teaching, then from 85% down to 60% through a chapter, and about 40% for its Full Moon boss.
- A bot that plays like an ordinary person plays each level many times, and the move limit is set where the target share of its games would be won. If no sensible limit gets there, re-roll the layout from a derived seed.
- Pre-compute the first 300 levels into a generated file. Later levels are worked out on the device in a Web Worker while the level before is being played, so nobody waits.
- A command-line simulator prints win rates, moves left and cascade lengths for a range of levels, so balance changes rest on numbers.

## Architecture

The one rule that matters most: **game logic knows nothing about the screen.**

- The logic is a pure function: `play(state, action)` returns the new state and an ordered list of events (swapped, cleared, special made, fell, spawned, goal progressed, won). An action is a swap, a powerup or extra moves bought, so replays cover those too. It uses no DOM, no timers, no `Math.random` and no clock.
- The renderer plays those events back as animation. It never decides what happens.
- The bot, the simulator, the tests and the game all use this same logic. That gives us replays now, and a way to check multiplayer scores later.

Suggested layout, which you can improve if you have a reason:

```
index.html
css/          one file per area
js/core/      board, matching, specials, blockers, goals, moon dial, rng
js/economy/   lives, stardust, shop, daily rewards, Moon Tasks (pure, time passed in)
js/levels/    generator, introduction schedule, difficulty, bot, generated table
js/view/      canvas renderer, animation, particles, piece art
js/screens/   home, level map, play, results, Apothecary, Daily Fortune, settings
js/services/  storage, audio, haptics
js/config.js  every tunable number
tools/        simulator and level bake
tests/        unit and browser tests
```

- Draw the board on a canvas, and use HTML for menus and the HUD.
- **All piece art sits behind one small module** that draws a kind at a size, and all colours come from theme variables. Replacing the art after the art boards should not touch gameplay code.
- Save progress in `localStorage` with a version number and migrations. Damaged saves must never stop the game from starting.

## How to write the code

- **KISS.** Choose the simplest thing that works well. Plain functions and data before classes and patterns.
- **DRY.** Each rule, number and piece of knowledge lives in one place. Don't merge code that only happens to look alike; wait until the third real repeat.
- **YAGNI.** Build what this brief asks for. No hooks, options or layers for features we haven't started.
- **Separation of concerns and single responsibility.** Each module has one job and a small public surface. Dependencies point toward the pure logic (`core`, `economy`), never out of it, with no circular imports.
- **Clean code.** Names that say what things are, short functions, early returns, no magic numbers, no dead or commented-out code. Comments explain why, not what.
- **Data over branches.** Pieces, blockers, goals and levels are described in tables, so adding one is mostly adding data.
- **Fail clearly.** Handle the errors that can really happen, such as storage or audio being unavailable, and don't silently swallow the rest. One bad frame must not freeze the game.
- **Safe by default.** Put player-entered text on the page with `textContent`, never as HTML. Send nothing off the device. Keep secrets out of the repo.
- **Fast.** Hold 60 fps on a mid-range phone. Cache sprites, avoid creating objects every frame, and measure before optimising.
- **Accessible.** Real buttons, visible focus, readable contrast, touch targets of at least 44 px for controls, and a board playable by keyboard.

## Tests and checks

- Write the core logic with tests alongside it: matches, L and T shapes, each special and all six pairings, chain reactions, falling around gaps and blockers, each goal, the no-moves reshuffle, and winning on the final cascade.
- Test the economy: lives coming back across a closed game, day changes and runs of days, clock changes, spending with too little stardust, Moon Tasks changing at midnight, and no reward paid twice.
- Play thousands of random seeded games and check what must always hold: the board settles, no cell is left wrongly empty, no match is left uncleared, a legal move exists, and the same seed and moves give the same result.
- A few Playwright tests on a phone-sized screen: the game loads without errors, a swipe makes a move, a level can be won and lost, and nothing is cut off at 360 x 640.
- Use ESLint and Node's built-in test runner, set up as in Infinite Bubble. `npm run check` runs everything. When a bug turns up, write the failing test first.

## How we work

1. **Plan first.** Read the sister game, then show me a short plan with any decision you think I should make. Wait for my go-ahead before writing code.
2. **Milestone 1: the toy.** One board with swapping, matching, cascades, the three specials and their pairings, the moon dial, sound and full game feel. No goals or menus yet. **Stop here so I can play it.** If swapping pieces isn't fun by itself, we fix that before going on.
3. **Milestone 2: the game.** Goals, blockers, move limits, winning, losing, stars and the ten teaching levels. Lives, stardust, the Apothecary, the Daily Fortune, the first-win bonus and Moon Tasks, with a simple home screen and saved progress. Stop for me to play.
4. **Milestone 3: endless.** The level generator, the bot, difficulty, the simulator and the pre-computed levels, then tune the economy against them. Show me the simulator's numbers, then stop.
5. **Milestone 4: the wrapper.** The full home screen, level map, settings, and installing and playing offline. Stop for a final play.

At each stop, tell me how to run it, what to try, what you checked and what you're unsure about. Before each stop, run `npm run check`, then play the game yourself in a real browser at phone size and look at screenshots. Passing tests don't show that it feels good.

Use git from the start, with a branch for each milestone and small commits that explain why. Don't push, publish or deploy until I ask. Keep a short `README.md` (what it is, how to run it, a code map) and a short `CLAUDE.md` (commands, architecture rules, conventions) that stay true as the code changes.

If something in this brief would make the game worse or the code more complicated than it needs to be, say so and suggest something better.

## Not in this build

Don't build these or prepare for them, beyond keeping the logic pure and seeded: multiplayer and any server, final art and extra themes, reward chests, win streaks, festivals, and accounts.

## Done when

- A new player can start, learn by playing and move from level to level without reading instructions.
- Any level number loads a fair, winnable level, and the simulator's win rates are within about 10 points of their targets.
- Lives, stardust and daily rewards work from the first session, and survive closing the game.
- It runs smoothly on a phone, works offline, and remembers progress.
- `npm run check` passes, and all the piece art can be replaced by editing one module.
