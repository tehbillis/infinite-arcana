// Works out levels away from the page, so play never stutters.
import { calibrate } from '../levels/calibrate.js';

addEventListener('message', ({ data: n }) => postMessage({ n, tuning: calibrate(n) }));
