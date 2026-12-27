# Infinite Arcana

Match-3 game in plain ES modules. The brief is `PROMPT.md`; work goes milestone by milestone, stopping for Will to play after each.

## Commands

- `npm start`, or `npm run start:phone` for the local network
- `npm run check`: lint, unit tests, browser tests. Each also runs alone: `lint`, `test`, `test:browser`
- `npm run sim -- 1 16 [games]`: bot win rates and fitting move limits. Split a long range into parts and run them side by side
- `npm run cascades`: cascade statistics

## Architecture rules

- Game logic knows nothing about the screen. `js/core/` has no DOM, timers, `Math.random` or clock (ESLint enforces this), and imports only from `core` and `config.js`.
- `play(state, action)` never changes the state it is given. The view plays its events back and never decides what happens.
- `js/economy/` is pure too: each function takes a player and returns a new one, and is told the time. All pay goes through `pay`, all spending through `spend`.
- Change progress only with `profile.update`, which saves at once. A turn and everything it earns go into one save.
- Changing the rules or a level's board can break a saved level in play; it is then let go without costing a life. A change to the save's shape needs a migration in `js/services/storage.js`.
- Pieces are followed by id, not by cell, everywhere outside `core`.
- Tunable numbers go in `js/config.js`, colours in `css/theme.css`, piece art in `js/view/pieceArt.js`.
- Specials, pairings, blockers, goals, powerups, tasks and levels are tables; add data before branches.

## Conventions

- Bug found: write the failing test first.
- Browser tests run the same rules as the page, and start from a save made just before the moment they check. They need no hooks beyond `data-moves` and `data-settled` on the canvas.
- Past about 400 lines, check whether a file is doing two jobs.
- `../infinite-bubble` is the sister game: read it, never change it.
- Small commits that explain why. Don't push or deploy unless asked.

## Branches

`feature/*` > `development` > `main`.

- Start every piece of work on a `feature/` branch from `development`. Never commit straight to `development` or `main`.
- Merge a feature into `development` (`--no-ff`) when it is done and `npm run check` passes.
- Merge `development` into `main` only after Will has played the milestone and approved it.
