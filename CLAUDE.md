# Infinite Arcana

Match-3 game in plain ES modules. The brief is `PROMPT.md`; work goes milestone by milestone, stopping for Will to play after each.

## Commands

- `npm start`, or `npm run start:phone` for the local network
- `npm run check`: lint, unit tests, browser tests. Each also runs alone: `lint`, `test`, `test:browser`
- `npm run cascades`: cascade statistics

## Architecture rules

- Game logic knows nothing about the screen. `js/core/` has no DOM, timers, `Math.random` or clock (ESLint enforces this), and imports only from `core` and `config.js`.
- `play(state, action)` never changes the state it is given. The view plays its events back and never decides what happens.
- Pieces are followed by id, not by cell, everywhere outside `core`.
- Tunable numbers go in `js/config.js`, colours in `css/theme.css`, piece art in `js/view/pieceArt.js`.
- Specials and pairings are tables in `js/core/specials.js`; add data before branches.

## Conventions

- Bug found: write the failing test first.
- Browser tests run the same rules as the page from the same seed, so they need no test hooks beyond `data-moves` and `data-settled` on the canvas.
- Past about 400 lines, check whether a file is doing two jobs.
- `../infinite-bubble` is the sister game: read it, never change it.
- Small commits that explain why. Don't push or deploy unless asked.

## Branches

`feature/*` > `development` > `main`.

- Start every piece of work on a `feature/` branch from `development`. Never commit straight to `development` or `main`.
- Merge a feature into `development` (`--no-ff`) when it is done and `npm run check` passes.
- Merge `development` into `main` only after Will has played the milestone and approved it.
