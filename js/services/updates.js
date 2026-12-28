// Notices when a newer release is up than the one being played. Each release
// carries a stamp (js/release.js), so it only has to read the live one.
import { UPDATES } from '../config.js';
import { RELEASE } from '../release.js';

// How long since the live files were put there, by the server's own clock.
function ageOf({ headers }) {
  const age = Date.parse(headers.get('date')) - Date.parse(headers.get('last-modified'));
  return Number.isNaN(age) ? Infinity : age;
}

// { found, wait }: whether there is a newer release, and how long until all its files will be up.
async function look() {
  const response = await fetch('js/release.js', { cache: 'no-store' }); // sw.js leaves this one alone
  if (!response.ok) return { found: false };
  const [, live] = /RELEASE = '(\w+)'/.exec(await response.text()) || [];
  return { found: !!live && live !== RELEASE, wait: Math.max(0, UPDATES.settle - ageOf(response)) };
}

// Calls onReady once, when there is something newer to load.
export function watchForUpdates(onReady) {
  let done = false, last = -Infinity;
  async function check() {
    if (done || document.hidden || !navigator.onLine || performance.now() - last < UPDATES.atLeast) return;
    last = performance.now();
    const { found, wait } = await look().catch(() => ({ found: false })); // no connection: the next look will do
    if (!found || done) return;
    done = true;
    setTimeout(onReady, wait);
  }
  document.addEventListener('visibilitychange', check);
  addEventListener('online', check);
  setInterval(check, UPDATES.every);
  check();
}
