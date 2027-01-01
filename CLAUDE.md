# Infinite Arcana

Match-3 game in plain ES modules. The brief is `PROMPT.md`; work goes milestone by milestone, stopping for Will to play after each.

## Commands

- `npm start`, or `npm run start:phone` for the local network
- `npm run check`: lint, unit tests, browser tests. Each also runs alone: `lint`, `test`, `test:browser`
- `npm run sim -- 11 60 [games]`: bot win rates against targets. Split a long range into parts and run them side by side
- `npm run economy -- [players] [kind]`: stardust earned and spent over 30 days
- `npm run bake`: works out levels 11-3000 again, which takes about 75 minutes; `-- 300 161` does only levels 161-300. If people may be part way through those, add them to `REWORKED` in `js/levels/levels.js`. Needed after changing the rules, bot, generator, difficulty or calibration; bump `RULES` in `js/core/play.js` too
- `npm run cascades`: cascade statistics
- `npm run offline`: lists the game's files for offline play. Needed after adding, moving or removing a file; a test checks this
- `npm run release`: stamps the game so that open copies notice the new version. Run it on `development` and commit, just before merging into `main`; a test on `main` checks this
- `npm run media`: films the README's pictures again, after a change to how the game looks

## Architecture rules

- Game logic knows nothing about the screen. `js/core/` has no DOM, timers, `Math.random` or clock (ESLint enforces this), and imports only from `core` and `config.js`.
- `play(state, action)` never changes the state it is given. The view plays its events back and never decides what happens.
- `js/levels/` is pure too: the generator makes the board, and calibration sets the move limit by having the bot play it.
- `js/economy/` is pure too: each function takes a player and returns a new one, and is told the time. All pay goes through `pay`, all spending through `spend`.
- Change progress only with `profile.update`, which saves at once. A turn and everything it earns go into one save.
- Changing the rules or a level's board can break a saved level in play; it is then let go without costing a life. A change to the save's shape needs a migration in `js/services/storage.js`.
- Pieces travel along lanes (`js/core/flow.js`), which may run any way and turn corners. Never assume down: ask the board's `flow`.
- Pieces are followed by id, not by cell, everywhere outside `core`.
- The play screen runs a session: a real level (`js/screens/campaign.js`) or a lesson (`js/screens/practice.js`). Only a real level touches progress.
- Every new mechanic needs a lesson in `js/levels/lessons.js`, played just before the first level that has it. A test checks this.
- Tunable numbers go in `js/config.js`, colours in `css/theme.css`, piece art in `js/view/pieces/`.
- How pieces look is a theme, one file in `js/view/pieces/themes/`. Each draws every piece, so a new piece must be added to all of them. A test checks this.
- Specials, pairings, blockers, goals, powerups, tasks and levels are tables; add data before branches.

## Conventions

- Bug found: write the failing test first.
- Browser tests run the same rules as the page, and start from a save made just before the moment they check. They need no hooks beyond `data-moves` and `data-settled` on the canvas.
- Run browser tests only through `npm run test:browser` (add `-- --test-name-pattern=...` for some of them). It opens two browsers at most, and waits its turn if another worktree is testing. Plain `node --test` opens one per core, which used up the memory and froze the computer. Your own scripts: one browser at a time, closed in a `finally`.
- Past about 400 lines, check whether a file is doing two jobs.
- `../infinite-bubble` is the sister game: read it, never change it.
- Small commits that explain why. Don't push or deploy unless asked: pushing `main` publishes the site, to GitHub Pages and to infinitearcana.williamgreen.dev.

## Branches

`feature/*` > `development` > `main`.

- Start every piece of work on a `feature/` branch from `development`. Never commit straight to `development` or `main`.
- Merge a feature into `development` (`--no-ff`) when it is done and `npm run check` passes.
- Merge `development` into `main` only after Will has played the milestone and approved it.
