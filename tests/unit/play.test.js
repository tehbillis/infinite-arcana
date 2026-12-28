import test from 'node:test';
import assert from 'node:assert/strict';
import { play, createGame } from '../../js/core/play.js';
import { parseLayout } from '../../js/levels/layout.js';
import { level } from '../../js/levels/levels.js';
import { startLevel } from '../../js/levels/startLevel.js';
import { findGroups } from '../../js/core/matching.js';
import { hasLegalMove, legalMoves } from '../../js/core/moves.js';
import { reshufflePieces } from '../../js/core/deal.js';
import { createRng } from '../../js/core/rng.js';
import { KINDS } from '../../js/config.js';
import { clearedCells, draw, firstClear, madeSpecials, ofType } from './helpers.js';

// A 5 x 5 board with no matches; swapping 11 and 6 lines up nothing by itself.
const QUIET = ['mcpua', 'puamc', 'amcpu', 'cpuam', 'uamcp'];
const swap = (state, a, b) => play(state, { type: 'swap', a, b });
const everyCell = n => Array.from({ length: n }, (_, i) => i);

test('a swap that makes nothing slides back and costs nothing', () => {
  const state = draw(QUIET);
  const result = swap(state, 0, 1);
  assert.equal(result.state, state);
  assert.deepEqual(result.events, [{ type: 'rejected', a: 0, b: 1 }]);
});

test('pieces that are not neighbours cannot be swapped', () => {
  const state = draw(['mmcm', 'cpua']);
  assert.equal(swap(state, 0, 3).events[0].type, 'rejected');
  assert.equal(swap(state, 3, 4).events[0].type, 'rejected', 'the end of one row and the start of the next');
});

test('a match clears, pieces fall and new ones drop in', () => {
  const state = draw(['cpua', 'mmcm', 'cpua', 'uapc']);
  const { state: after, events } = swap(state, 6, 7);
  assert.deepEqual(clearedCells(firstClear(events)), [4, 5, 6]);
  assert.deepEqual(ofType(events, 'fell')[0].falls.map(f => [f.from, ...f.path]), [[0, 4], [1, 5], [2, 6]]);
  assert.equal(ofType(events, 'spawned')[0].pieces.length, 3);
  assert.equal(after.moves, 1);
  assert.ok(after.score >= 30);
  assert.equal(state.moves, 0, 'the state passed in is untouched');
});

test('pieces fall through the gaps in a shaped board', () => {
  const state = draw(['cpua', '....', 'mmcm', 'cpua']);
  const { falls } = ofType(swap(state, 10, 11).events, 'fell')[0];
  assert.deepEqual(falls.map(f => [f.from, ...f.path]), [[0, 8], [1, 9], [2, 10]]);
});

test('four in a line leaves a Comet where the player moved', () => {
  const state = draw(['cpmua', 'mmcmu', 'cpuac']);
  const { events } = swap(state, 2, 7);
  assert.deepEqual(clearedCells(firstClear(events)), [5, 6, 7, 8]);
  const [made] = ofType(events, 'made')[0].pieces;
  assert.equal(made.index, 7);
  assert.equal(made.piece.special, 'cometRow');
  assert.equal(made.piece.kind, null, 'it belongs to no kind');
});

test('a Comet or Moon Bomb goes off when swapped with any neighbour', () => {
  const goesOff = (special, a, b) => firstClear(swap(draw(QUIET, { specials: { 12: special } }), a, b).events);
  assert.deepEqual(clearedCells(goesOff('cometRow', 12, 7)), [5, 6, 7, 8, 9], 'where it lands');
  assert.deepEqual(clearedCells(goesOff('cometCol', 13, 12)), [3, 8, 13, 18, 23], 'whichever of the two was moved');
  assert.equal(goesOff('bomb', 12, 11).cells.length, 9);
  const besideCat = draw(QUIET, { specials: { 12: 'cometRow' }, familiars: [7] });
  assert.equal(firstClear(swap(besideCat, 12, 7).events).cells.length, 5, 'even a familiar');
});

test('a match leaves a special beside it alone, wherever it touches', () => {
  for (const special of ['cometRow', 'cometCol', 'bomb', 'prism', 'raven']) {
    const end = draw(['cpmua', 'mmcau', 'cpuac'], { specials: { 8: special }, squares: true }), { state, events } = swap(end, 2, 7);
    assert.deepEqual(clearedCells(firstClear(events)), [5, 6, 7], `${special} at the end of the line`);
    assert.equal(ofType(events, 'made').length, 0, 'nor does it count as a fourth');
    assert.ok(state.pieces.some(piece => piece?.id === end.pieces[8].id), 'it is still on the board');
  }
});

test('a special does not make up the numbers in a line', () => {
  const twoAndOne = special => draw(['cpmua', 'mcaeu', 'cpuac'], { specials: { 6: special } });
  assert.equal(swap(twoAndOne('bomb'), 2, 7).events[0].type, 'rejected', 'moon, bomb, moon');
  assert.equal(swap(draw(['cumua', 'pmcau', 'cpuac'], { specials: { 8: 'cometRow' } }), 2, 7).events[0].type, 'rejected', 'moon, moon, Comet');
});

test('no special is lost in a turn that swaps none', () => {
  const rng = createRng(11);
  let kept = 0;
  for (const n of [12, 25, 44, 70, 100, 145]) {
    let state = { ...startLevel(level(n), 1, { pieces: ['comet', 'bomb', 'prism', 'raven'] }), movesLeft: 1000, goals: [{ type: 'collect', kind: level(n).kinds[0], left: 1e6, total: 1e6 }] };
    for (let turn = 0; turn < 120; turn++) {
      const plain = legalMoves(state).filter(({ a, b }) => !state.pieces[a].special && !state.pieces[b].special);
      const specials = state.pieces.filter(piece => piece?.special), after = play(state, { type: 'swap', ...rng.pick(plain.length ? plain : legalMoves(state)) }).state;
      if (plain.length) {
        const left = new Set(after.pieces.map(piece => piece?.id));
        assert.ok(specials.every(({ id }) => left.has(id)), `level ${n}, turn ${turn}`);
        kept += specials.length;
      }
      state = after;
    }
  }
  assert.ok(kept > 1000, `${kept} chances to lose one`);
});

test('a special never goes off just because pieces fall beside it', () => {
  assert.equal(findGroups(draw(['pmp'], { specials: { 1: 'bomb' } })).length, 0);
});

test('pieces turned by a Prism still count towards a goal', () => {
  const state = draw(QUIET, { specials: { 11: 'prism', 12: 'cometRow' } });
  const kind = ofType(swap(state, 11, 12).events, 'transformed')[0].pieces[0].was;
  const goals = [{ type: 'collect', kind, left: 50 }];
  const events = swap({ ...state, goals: goals.map(g => ({ ...g, total: 50 })) }, 11, 12).events;
  const turned = ofType(events, 'transformed')[0].pieces.length;
  assert.equal(events.find(e => e.type === 'goalProgressed').cells.length, turned);
});

test('a Prism clears every piece of the kind it is swapped with', () => {
  const state = draw(QUIET, { specials: { 12: 'prism' } });
  const potions = state.pieces.flatMap((p, i) => (p.kind === 'potion' ? [i] : []));
  const { events } = swap(state, 12, 13);
  assert.equal(state.pieces[13].kind, 'potion');
  assert.deepEqual(clearedCells(firstClear(events)), [...new Set([...potions, 12, 13])].sort((a, b) => a - b));
});

test('all six pairings', () => {
  const pair = (one, two) => {
    const state = draw(QUIET, { specials: { 11: one, 12: two } });
    const { events } = swap(state, 11, 12);
    return { state, events, cells: clearedCells(firstClear(events)), effect: firstClear(events).blasts[0].effect };
  };
  const row2 = [10, 11, 12, 13, 14], col2 = [2, 7, 12, 17, 22];
  const sorted = cells => [...new Set(cells)].sort((a, b) => a - b);

  assert.deepEqual(pair('cometRow', 'cometRow').cells, sorted([...row2, ...col2]));
  assert.deepEqual(pair('cometCol', 'bomb').cells, everyCell(25).filter(i => ![0, 4, 20, 24].includes(i)));
  assert.deepEqual(pair('bomb', 'bomb').cells, everyCell(25));
  assert.deepEqual(pair('prism', 'prism').cells, everyCell(25));

  const comets = pair('prism', 'cometRow');
  const turned = ofType(comets.events, 'transformed')[0].pieces;
  assert.ok(turned.length > 1);
  assert.ok(turned.every(t => t.piece.special.startsWith('comet') && t.was === turned[0].was));
  assert.equal(firstClear(comets.events).blasts.length, turned.length + 1, 'every one of them goes off, and the Comet that was swapped');

  const bombs = pair('bomb', 'prism');
  assert.ok(ofType(bombs.events, 'transformed')[0].pieces.every(t => t.piece.special === 'bomb'));
});

test('bomb with bomb reaches further than one bomb', () => {
  const rows = Array.from({ length: 7 }, (_, r) => QUIET[r % 5] + QUIET[r % 5].slice(0, 2));
  const { events } = swap(draw(rows, { specials: { 23: 'bomb', 24: 'bomb' } }), 23, 24);
  assert.equal(firstClear(events).cells.length, 25);
});

test('a special caught in a blast goes off too', () => {
  const state = draw(QUIET, { specials: { 11: 'cometRow', 12: 'cometRow', 14: 'cometCol', 24: 'bomb' } });
  const { events } = swap(state, 11, 12);
  assert.deepEqual(firstClear(events).blasts.map(b => b.effect), ['comet+comet', 'cometCol', 'bomb']);
  assert.ok(clearedCells(firstClear(events)).includes(18), 'the bomb at the end of the chain');
});

test('a Prism caught in a blast takes the commonest kind', () => {
  const state = draw(QUIET, { specials: { 11: 'cometRow', 12: 'cometRow', 14: 'prism' } });
  const blast = firstClear(swap(state, 11, 12).events).blasts[1];
  assert.equal(blast.effect, 'prism');
  assert.ok(blast.cells.length >= 4);
});

test('on a Full Moon the player’s match of three leaves a Comet', () => {
  const rows = ['cpua', 'mmcm', 'cpua', 'uapc'];
  const made = options => ofType(swap(draw(rows, options), 6, 7).events, 'made')[0];
  assert.deepEqual(madeSpecials(made({ moonDial: true, moon: 7 })), ['cometRow']);
  const plain = { moonDial: true, moon: 6 };
  assert.ok(!made(plain) || ofType(swap(draw(rows, plain), 6, 7).events, 'cleared')[0].cells.every(c => c.into === null));
  const off = firstClear(swap(draw(rows, { moonDial: false, moon: 7 }), 6, 7).events);
  assert.ok(off.cells.every(c => c.into === null));
});

test('a Full Moon blesses only the player’s own match, not the cascade', () => {
  let cascades = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const { events } = swap(draw(['cpua', 'mmcm', 'cpua', 'uapc'], { moonDial: true, moon: 7, seed }), 6, 7);
    for (const clear of ofType(events, 'cleared').slice(1)) {
      cascades++;
      const next = events[events.indexOf(clear) + 1];
      if (next.type === 'made') assert.ok(clear.cells.length >= 4, `seed ${seed}`);
    }
  }
  assert.ok(cascades > 20, 'enough cascades to mean something');
});

test('the moon turns one phase a move and starts again after the Full Moon', () => {
  const turn = moves => ofType(swap(draw(['cpua', 'mmcm', 'cpua'], { moonDial: true, moon: moves }), 6, 7).events, 'moonTurned')[0];
  assert.deepEqual(turn(0), { type: 'moonTurned', phase: 1, wasFull: false });
  assert.deepEqual(turn(7), { type: 'moonTurned', phase: 0, wasFull: true });
});

test('a board with no moves is reshuffled, keeping its pieces', () => {
  const stuck = draw(['mcmc', 'puap', 'mcmc', 'aupu']);
  const before = stuck.pieces.map(p => p.id).sort((a, b) => a - b);
  const pieces = reshufflePieces(stuck, createRng(3), () => assert.fail('should not need new pieces'));
  const after = { ...stuck, pieces };
  assert.ok(hasLegalMove(after));
  assert.equal(findGroups(after).length, 0);
  assert.deepEqual(pieces.map(p => p.id).sort((a, b) => a - b), before);
});

test('a board whose pieces can never match is dealt afresh', () => {
  const hopeless = draw(['mcp', 'uae', 'mcp']);
  let id = 100;
  const pieces = reshufflePieces(hopeless, createRng(3), kind => ({ id: id++, kind, special: null }));
  assert.ok(hasLegalMove({ ...hopeless, pieces }));
});

test('dealing afresh keeps the specials', () => {
  const crowded = draw(['mmm', 'mmm', 'mmm'], { specials: { 4: 'bomb' } }); // a match, wherever they go
  let id = 100;
  const pieces = reshufflePieces(crowded, createRng(3), kind => ({ id: id++, kind, special: null }));
  assert.deepEqual(pieces.filter(piece => piece.special).map(piece => piece.id), [crowded.pieces[4].id]);
});

test('thousands of random moves always leave a sound board', () => {
  const shapes = [
    Array(9).fill('########'),
    ['..####..', '.######.', '########', '###..###', '###..###', '########', '.######.', '..####..'],
    ['#####', '#####', '#####', '#####', '#####'],
  ].map(rows => parseLayout(rows));
  let moves = 0, shuffles = 0;
  for (let seed = 1; seed <= 240; seed++) {
    const options = { layout: shapes[seed % 3], kinds: KINDS.slice(0, 4 + (seed % 3)), boardSeed: seed, fallSeed: seed };
    let state = createGame(options), twin = createGame(options);
    const choose = createRng(seed * 31);
    for (let n = 0; n < 14; n++) {
      assert.equal(findGroups(state).length, 0, 'no match left uncleared');
      const legal = legalMoves(state);
      assert.ok(legal.length, 'a legal move exists');
      state.open.forEach((open, i) => assert.equal(!!state.pieces[i], open, 'every cell is filled, and no gap is'));
      const action = { type: 'swap', ...choose.pick(legal) };
      const result = play(state, action);
      twin = play(twin, action).state;
      state = result.state;
      moves++;
      for (const { pieces } of ofType(result.events, 'made')) assert.equal(new Set(pieces.map(({ index }) => index)).size, pieces.length, 'one special to a cell');
      shuffles += ofType(result.events, 'shuffled').length;
      assert.equal(new Set(state.pieces.filter(Boolean).map(p => p.id)).size, state.open.filter(Boolean).length, 'ids are unique');
    }
    assert.deepEqual(state, twin, 'the same seed and moves give the same game');
  }
  assert.ok(moves > 3000);
  assert.ok(shuffles > 0, 'the small board should have run out of moves at least once');
});

test('swapping two of a kind does nothing, even in a line with a special', () => {
  const state = draw(['pucape', 'mcmmap', 'aepuce'], { specials: { 7: 'cometCol' } });
  assert.equal(swap(state, 8, 9).events[0].type, 'rejected');
});
