// Gets levels past the baked ones ready ahead of time, in the background.
import { isReady } from '../levels/levels.js';

export function createLevelMaker() {
  const asked = new Map(), waiting = new Map(), made = new Set(); // by level number
  let worker = null;

  function finish(n, tuning) {
    made.add(n);
    waiting.get(n)?.(tuning);
    waiting.delete(n);
  }

  function ask(n) {
    if (!worker) {
      worker = new Worker(new URL('./levelWorker.js', import.meta.url), { type: 'module' });
      worker.addEventListener('message', ({ data }) => finish(data.n, data.tuning));
      // Without a worker, level(n) works it out itself: slower, but the same level.
      worker.addEventListener('error', () => [...waiting.keys()].forEach(waitingFor => finish(waitingFor, null)));
    }
    worker.postMessage(n);
  }

  return {
    isMade: n => isReady(n) || made.has(n),
    // The tuning to give to level(n), or null where it needs none.
    prepare(n) {
      if (isReady(n)) return Promise.resolve(null);
      if (!asked.has(n)) {
        asked.set(n, new Promise(resolve => {
          waiting.set(n, resolve);
          ask(n);
        }));
      }
      return asked.get(n);
    },
  };
}
