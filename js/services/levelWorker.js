// Works out levels away from the page, so play never stutters.
import { calibrate } from '../levels/calibrate.js';
import { tuneForged } from '../levels/forge.js';

// n: a level's number, or a code from the Moon Forge.
addEventListener('message', ({ data: n }) => postMessage({ n, tuning: typeof n === 'string' ? tuneForged(n) : calibrate(n) }));
