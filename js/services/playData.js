// Anonymous play data: how levels go, where stardust comes from and goes, and
// errors, under a random number with no name. Nothing is collected until the
// player has been told, or after they have turned it off. It is kept apart from
// their progress, so a backup code never carries it. The server's side is in
// server/index.php, 'played'.
import { PLAY_DATA } from '../config.js';
import { totalStars } from '../economy/player.js';
import { RELEASE } from '../release.js';
import { readClock } from './clock.js';
import { isApple, isInstalled } from './install.js';
import { ask, hasServer } from './together.js';

const KEY = 'infiniteArcana.playData';
// told: whether they have seen the notice. forget: a number whose data the server has yet to delete.
const EMPTY = { told: false, on: true, id: null, forget: null, attempts: [], days: {}, errors: [] };

const letters = (count, base) => [...crypto.getRandomValues(new Uint8Array(count))].map(n => (n % base).toString(base)).join('');
// Broad on purpose: enough to tell where a fault is, not whose phone it is.
const device = () => {
  const agent = navigator.userAgent, find = names => names.find(name => agent.includes(name)) || 'other';
  return `${isApple() ? 'Apple' : find(['Android', 'Windows', 'CrOS', 'Mac', 'Linux'])} ${find(['Firefox', 'Edg', 'SamsungBrowser', 'Chrome', 'Safari'])}`;
};

export function createPlayData(profile, store) {
  let waiting = null, sending = false;

  // Read afresh each time, as another open copy of the game shares it.
  const load = () => {
    try {
      const saved = JSON.parse(store.getItem(KEY));
      return saved && typeof saved === 'object' ? { ...EMPTY, ...saved } : EMPTY;
    } catch {
      return EMPTY;
    }
  };
  const change = how => {
    try {
      store.setItem(KEY, JSON.stringify({ ...EMPTY, ...how(load()) }));
    } catch {
      // Without storage nothing is collected.
    }
  };
  const isOn = () => {
    const { told, on, id } = load();
    return hasServer() && told && on && !!id;
  };

  function later() {
    clearTimeout(waiting);
    waiting = setTimeout(() => send().catch(() => {}), PLAY_DATA.sendAfter);
  }
  function note(how) {
    if (!isOn()) return;
    change(how);
    later();
  }

  function count(kind, what, total) {
    const { today } = readClock(), key = `${kind} ${what}`;
    note(data => {
      const day = data.days[today] || {}, [sum, times] = day[key] || [0, 0];
      return { ...data, days: { ...data.days, [today]: { ...day, [key]: [sum + total, times + 1] } } };
    });
  }

  async function send() {
    if (!hasServer() || sending) return;
    sending = true;
    try {
      const { forget } = load();
      if (forget) {
        await ask('forget_played', { anon: forget });
        change(data => (data.forget === forget ? { ...data, forget: null } : data));
      }
      if (!isOn()) return;
      const { id, attempts, days, errors } = load(), { player } = profile, { today } = readClock();
      const batch = attempts.slice(0, PLAY_DATA.batch), sent = new Set(batch.map(({ key }) => key));
      const counts = Object.entries(days).flatMap(([day, all]) => Object.entries(all).map(([name, [total, times]]) => {
        const [kind, what] = name.split(' ');
        return { day, kind, what, total, times };
      })).slice(-PLAY_DATA.counts);
      await ask('played', {
        anon: id, attempts: batch, counts, errors,
        player: {
          level: player.unlocked, stars: totalStars(player), stardust: player.stardust, powerups: Object.values(player.powerups).reduce((a, b) => a + b, 0),
          theme: player.theme || 'tarot', device: device(), installed: isInstalled(), version: RELEASE,
        },
      });
      // A day's totals are sent whole each time, so today's are kept to grow.
      change(data => (data.id !== id ? data : { ...data, attempts: data.attempts.filter(({ key }) => !sent.has(key)), days: data.days[today] ? { [today]: data.days[today] } : {}, errors: data.errors.slice(errors.length) }));
      if (load().attempts.length) later();
    } finally {
      sending = false;
    }
  }

  // Where stardust came from and went. A win says so line by line; the rest, `why`.
  profile.watch((player, { before, result, why }) => {
    const moved = player.stardust - before.stardust;
    if (!moved || !isOn()) return;
    const lines = moved > 0 && result.lines || [];
    lines.forEach(({ id, stardust }) => count('earn', id, stardust));
    const rest = moved - lines.reduce((sum, { stardust }) => sum + stardust, 0);
    if (rest) count(rest > 0 ? 'earn' : 'spend', why || (lines.length ? 'reward' : 'other'), Math.abs(rest));
  });

  function fault(message, source, stack) {
    note(data => (data.errors.length >= PLAY_DATA.errors ? data
      : { ...data, errors: [...data.errors, { message: String(message).slice(0, 300), source: String(source || '').slice(0, 200), stack: String(stack || '').slice(0, 2000), version: RELEASE, device: device(), hits: 1 }] }));
  }
  addEventListener('error', event => event.message && fault(event.message, `${(event.filename || '').replace(location.origin, '')}:${event.lineno}`, event.error?.stack));
  addEventListener('unhandledrejection', ({ reason }) => fault(reason?.message || reason, 'promise', reason?.stack));
  addEventListener('online', later);
  if (load().forget || load().attempts.length) later();

  return {
    // Whether the notice is still to be shown. A browser set to refuse this has answered already.
    mustTell: () => hasServer() && !load().told && !navigator.globalPrivacyControl && profile.player.unlocked >= PLAY_DATA.tellFrom,
    isOn,
    // The number their data is under, while there is one.
    id: () => (isOn() ? load().id : null),
    // Their answer, to the notice or in Settings. Off deletes what was sent, too.
    set(on) {
      change(data => (on ? { ...data, told: true, on, id: data.id || letters(16, 16) } : { ...EMPTY, told: true, on, forget: data.id || data.forget }));
      later();
    },
    // One try at a level, as server/index.php's save_attempt takes it.
    attempt(entry) {
      note(data => ({ ...data, attempts: [...data.attempts, { key: letters(10, 36), at: Math.floor(Date.now() / 1000), version: RELEASE, ...entry }].slice(-PLAY_DATA.most) }));
    },
    used: what => count('use', what, 1),
  };
}
