#!/usr/bin/env node
// The game's server, from this computer.
//   node tools/server.js check [address]   tries every route, then deletes what it made
//   node tools/server.js key               makes the key that reads play data, and prints its hash
//   node tools/server.js read [view]       prints a view of the play data as JSON
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

const SERVER = 'https://infinitearcanaapi.williamgreen.dev/', GAME = 'https://tehbillis.github.io', OWN = 'https://infinitearcana.williamgreen.dev'; // both play the game
const KEY_FILE = path.join(homedir(), '.config/infinite-arcana/read-key');
const HELP = {
  setup: 'The server can’t find infinite-arcana-config.php. It belongs in the home folder, above the web folders.',
  database: 'The database didn’t answer. Check the name, user and password in the settings file, and that schema.sql was imported.',
};

async function call(address, route, body = {}, origin = GAME) {
  const response = await fetch(`${address}?r=${route}`, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8', Origin: origin }, body: JSON.stringify(body) });
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { ok: false, error: `not JSON: ${text.slice(0, 120)}` };
  }
  return { ...data, status: response.status, allows: response.headers.get('access-control-allow-origin') };
}

async function check(address) {
  let failed = 0;
  const expect = (right, what) => {
    console.log(`${right ? '  ok  ' : '  FAIL'} ${what}`);
    if (!right) failed += 1;
  };
  const ping = await call(address, 'ping');
  expect(ping.ok, `the server answers${ping.ok ? '' : `: ${ping.status} ${ping.error}. ${HELP[ping.error] || ''}`}`);
  if (!ping.ok) return 1;
  const ask = (route, body) => call(address, route, body), period = ping.week;
  expect(ping.allows === GAME, 'the game is allowed in');
  expect((await call(address, 'ping', {}, OWN)).allows === OWN, 'the game is allowed in from its own address');
  expect(!(await call(address, 'ping', {}, 'https://somewhere.example')).allows, 'other websites are not');

  const anon = randomBytes(8).toString('hex'), at = Math.floor(Date.now() / 1000), day = new Date().toISOString().slice(0, 10);
  const attempt = { key: 'check00001', at, version: 'check', level: 12, attempt: 1, ended: 'lost', stars: 0, score: 900, allowed: 20, used: 20, left: 0, done: 88, seconds: 60 };
  const racers = [];
  try {
    const sent = await ask('played', { anon, player: { level: 12, stars: 30, version: 'check' }, attempts: [attempt, { key: 'bad' }], counts: [{ day, kind: 'earn', what: 'win', total: 40, times: 2 }] });
    expect(sent.saved === 2, 'play data is kept, and a broken record is skipped');
    expect((await ask('played', { anon, attempts: [{ ...attempt, ended: 'won', stars: 2 }] })).saved === 1, 'a try carried on after a loss is updated');
    expect((await ask('played', { anon: 'me' })).error === 'bad_player', 'play data without a proper id is refused');
    expect((await ask('read', { key: 'guess', view: 'play_log' })).error === 'bad_key', 'nobody reads play data without the key');
    if (existsSync(KEY_FILE)) expect((await ask('read', { key: readKey(), view: 'level_summary' })).rows?.some(r => Number(r.level) === 12), 'your read key works');

    const join = async name => {
      const racer = await ask('join', { name, emblem: 'cat', global: false });
      expect(racer.ok && /^[0-9a-f]{48}$/.test(racer.key), `${name} joins`);
      const who = { id: racer.id, key: racer.key };
      racers.push(who);
      return who;
    };
    const ann = await join('Check One'), ben = await join('Check Two');
    expect((await ask('join', { name: '<b>', emblem: 'cat' })).error === 'bad_name', 'a name with symbols is refused');
    expect((await ask('send', { ...ann, key: '0'.repeat(48), period })).error === 'unknown_racer', 'a wrong key is refused');
    expect((await ask('send', { ...ann, period, scores: { stars: 9, weekly: 5000 }, level: 12, anon })).ok, 'scores are kept');
    expect((await ask('send', { ...ann, period, scores: { stars: 4 } })).ok, 'an older, smaller score is taken');
    expect((await ask('send', { ...ann, period, scores: { stars: 99999 } })).error === 'bad_score', 'an impossible score is refused');
    expect((await ask('send', { ...ann, period: '2001-W01', scores: { stars: 4 } })).error === 'bad_period', 'a week long gone is refused');
    const board = await ask('board', { ...ann, period, what: 'stars' });
    expect(board.you?.value === 9 && board.you.rank === null && !board.top.some(r => r.id === ann.id), 'someone off the public board sees only their own number');

    const { circles: [made] = [] } = await ask('circle_make', { ...ann, period, name: 'Check Circle' });
    expect(made?.owner && /^[A-Z2-9]{6}$/.test(made.code), 'a circle is made, with a code');
    const { code, id: circle } = made || {};
    expect((await ask('circle_peek', { code })).members === 1, 'an invite shows the circle first');
    const seen = await ask('circle_join', { ...ben, period, code });
    expect(seen.circles?.[0].members.find(m => m.owner)?.now.stars === 9, 'a friend joins, and sees the larger score');
    expect((await ask('charm_send', { ...ann, to: ben.id, what: 'broom' })).sent?.[0] === ben.id, 'a friend is sent a charm');
    expect((await ask('charm_send', { ...ann, to: ben.id, what: 'life' })).error === 'already_sent', 'a second on the same day is refused');
    expect((await ask('charm_send', { ...ann, to: ben.id, what: 'gold' })).error === 'bad_charm', 'only real charms can be sent');
    const { charms: [charm] = [] } = await ask('charms', ben);
    expect(charm?.what === 'broom' && charm.name === 'Check One', 'they find it waiting');
    expect((await ask('charm_take', { ...ann, charm: charm?.id })).ok && (await ask('charms', ben)).charms?.length === 1, 'nobody else can take it');
    expect((await ask('charm_take', { ...ben, charm: charm?.id })).charms?.length === 0, 'they take it, once');
    const lone = await ask('duel', { ...ann, period });
    expect(lone.ok && !lone.friends.length && lone.rival?.id !== ben.id, 'a friend who hasn’t played is not suggested as a rival');
    await ask('send', { ...ben, period, scores: { weekly: 4000 } });
    const picked = await ask('duel', { ...ann, period, rival: ben.id });
    expect(picked.rival?.id === ben.id && picked.rival.value === 4000 && picked.rival.friend && !picked.rival.mutual, 'a friend is picked as a rival');
    const chased = await ask('duel', { ...ben, period });
    expect(chased.challengers?.[0]?.name === 'Check One' && chased.challengers[0].value === 5000, 'who sees by whom, and the score');
    expect(chased.rival?.id === ann.id && !chased.rival.picked, 'and is offered the nearest friend, without having picked them');
    await ask('duel', { ...ben, period, rival: ann.id });
    expect((await ask('duel', { ...ann, period })).rival?.mutual === true, 'picking each other is a mutual duel');
    expect((await ask('duel', { ...ann, period, rival: ann.id })).error === 'no_rival', 'nobody duels themselves');
    expect((await ask('duel', { ...ann, period, skip: [ben.id] })).rival?.id !== ben.id, 'someone hidden is no longer the rival');
    expect((await ask('circle_remove', { ...ben, period, circle, racer: ann.id })).error === 'not_owner', 'only the owner removes people');
    expect((await ask('circle_leave', { ...ann, period, circle })).error === 'owner_cannot_leave', 'the owner can’t leave their circle');
    expect((await ask('circle_remove', { ...ann, period, circle, racer: ben.id })).circles?.[0].members.length === 1, 'the owner removes a friend');
    expect((await ask('circle_join', { ...ben, period, code })).error === 'removed', 'who can’t come back with the old code');
    expect((await ask('charm_send', { ...ben, to: ann.id, what: 'life' })).error === 'not_friends', 'nor send a charm to someone they share no circle with');
    expect((await ask('duel', { ...ben, period, rival: ann.id })).error === 'no_rival', 'nor duel them, off the public board');
    expect((await ask('duel', { ...ben, period })).rival?.id !== ann.id, 'and an old duel with them ends');
    const fresh = await ask('circle_new_code', { ...ann, period, circle });
    expect(fresh.circles?.[0].code !== code && (await ask('circle_peek', { code })).error === 'no_circle', 'a new code ends the old one');
    expect((await ask('circle_delete', { ...ann, period, circle })).circles?.length === 0, 'the owner deletes the circle');
  } finally {
    for (const who of racers) expect((await ask('leave', who)).ok, 'a test racer is deleted');
    expect((await ask('forget_played', { anon })).ok, 'the test play data is deleted');
  }
  console.log(failed ? `\n${failed} problem${failed > 1 ? 's' : ''}.` : '\nEverything works.');
  return failed ? 1 : 0;
}

const readKey = () => readFileSync(KEY_FILE, 'utf8').trim();

const [command, value] = process.argv.slice(2);
if (command === 'check') {
  process.exitCode = await check(value || SERVER);
} else if (command === 'key') {
  if (!existsSync(KEY_FILE)) {
    mkdirSync(path.dirname(KEY_FILE), { recursive: true, mode: 0o700 });
    writeFileSync(KEY_FILE, `${randomBytes(24).toString('hex')}\n`, { mode: 0o600 });
  }
  console.log(createHash('sha256').update(readKey()).digest('hex'));
} else if (command === 'read') {
  const rows = [];
  for (let more = true; more;) {
    const page = await call(SERVER, 'read', { key: readKey(), view: value || 'level_summary', offset: rows.length });
    if (!page.ok) throw new Error(page.error);
    rows.push(...page.rows);
    more = page.more;
  }
  console.log(JSON.stringify(rows, null, 1));
} else {
  console.log('Use: node tools/server.js check [address] | key | read [view]');
}
