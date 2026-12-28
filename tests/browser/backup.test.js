// Taking progress from one address to another. Each page has storage of its
// own, as each address does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestMove } from '../../js/core/moves.js';
import { newRace } from '../../js/economy/race.js';
import { toCode } from '../../js/services/backup.js';
import { VERSION } from '../../js/services/storage.js';
import { aPlayer, almostOver, assertShows, closeBrowser, openBrowser, openGame, savedPlayer, settled } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const levels = Object.fromEntries(Array.from({ length: 42 }, (_, i) => [i + 1, { stars: 1 + (i % 3), score: 2000 + i }]));
const seasoned = over => aPlayer({ unlocked: 43, levels, stardust: 1234, theme: 'bakery', gifted: ['athame', 'broom', 'cauldron'], ...over });
const beginner = () => aPlayer({ unlocked: 3, stardust: 60 });

async function openBackup(page) {
  await page.click('[aria-label=Settings]');
  await page.click('dialog >> text=Back up or move your progress');
  await page.waitForSelector('#backupCode');
}
const codeOf = player => toCode({ version: VERSION, player });
// While lives are full, the time the next one starts from keeps moving.
const lasting = ({ lifeClock, ...player }) => player; // eslint-disable-line no-unused-vars

async function use(page, code) {
  await page.fill('#pastedCode', code);
  await page.click('dialog >> text=Use this code');
}
const accept = page => Promise.all([page.waitForEvent('load'), page.click('dialog >> text="Use the code"')]);

test('a code brings all progress to another address, after asking', async () => {
  const old = await openGame({ player: seasoned() });
  await openBackup(old.page);
  const code = await old.page.locator('#backupCode').inputValue(), saved = await savedPlayer(old.page);
  const { page, errors } = await openGame({ player: beginner() });
  await openBackup(page);
  await use(page, code);
  await page.waitForSelector('.bk-both');
  assert.deepEqual(await page.locator('.bk-progress').allInnerTexts().then(all => all.map(text => text.split(/\s*\n\s*/))), [['Here now', 'Level 3', '0', '60'], ['In the code', 'Level 43', '84', '1,234']]);
  assert.equal((await savedPlayer(page)).unlocked, 3, 'nothing changes before the answer');
  await accept(page);
  await page.waitForSelector('#home:not([hidden]) >> text=Level 43');
  assert.deepEqual(lasting(await savedPlayer(page)), lasting(saved));
  assert.deepEqual([...old.errors, ...errors], []);
  await old.page.close();
  await page.close();
});

test('a level part way through carries on where it was', async () => {
  const game = almostOver(12, suggestMove), code = await codeOf(seasoned({ current: game.current }));
  const { page, errors } = await openGame({ player: beginner() });
  await openBackup(page);
  await use(page, code);
  await accept(page);
  await settled(page, game.state.moves);
  await assertShows(page, game.state);
  assert.deepEqual(errors, []);
  await page.close();
});

test('a broken code is refused, and saying no keeps what is here', async () => {
  const code = await codeOf(seasoned());
  const { page, errors } = await openGame({ player: beginner() });
  await openBackup(page);
  const before = await savedPlayer(page);
  for (const bad of ['', 'hello', code.slice(0, -40)]) {
    await use(page, bad);
    await page.waitForSelector('[role=alert] >> text=isn’t a whole backup code');
  }
  await use(page, code);
  await page.click('dialog >> text=Keep what’s here');
  assert.equal(await page.locator('[role=alert]').innerText(), '', 'and the complaint has gone');
  assert.deepEqual(lasting(await savedPlayer(page)), lasting(before));
  assert.deepEqual(errors, []);
  await page.close();
});

test('the code is copied with a tap, and a racer is told to keep it private', async () => {
  const race = { ...newRace(), racer: { id: 7, key: 'secret', name: 'Zoë', emblem: 'owl', global: true } };
  const { page, errors } = await openGame({ player: seasoned({ race }), permissions: ['clipboard-read', 'clipboard-write'] });
  await openBackup(page);
  await page.click('dialog >> text=Copy the code');
  await page.waitForSelector('dialog >> text=Copied');
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await page.locator('#backupCode').inputValue());
  assert.match(await page.locator('.backup').innerText(), /whoever has it can race as you/);
  assert.deepEqual(errors, []);
  await page.close();
});

test('another tab left open takes on the new progress too', async () => {
  const code = await codeOf(seasoned());
  const { page } = await openGame({ player: beginner() });
  const [other] = await Promise.all([page.waitForEvent('popup'), page.evaluate(() => { window.open(location.href); })]);
  await other.waitForSelector('#home:not([hidden]) >> text=Level 3');
  await openBackup(page);
  await use(page, code);
  await Promise.all([other.waitForSelector('#home:not([hidden]) >> text=Level 43'), accept(page)]);
  assert.equal((await savedPlayer(page)).unlocked, 43);
  await page.close();
});

test('the browser is asked to protect progress once there is some to lose', async () => {
  const asks = async unlocked => {
    const { page } = await openGame({ player: aPlayer({ unlocked }), prepare: p => p.addInitScript(() => {
      window.asked = 0;
      navigator.storage.persisted = async () => false;
      navigator.storage.persist = async () => { window.asked += 1; return true; };
    }) });
    await page.waitForTimeout(200);
    const asked = await page.evaluate(() => window.asked);
    await page.close();
    return asked;
  };
  assert.deepEqual([await asks(10), await asks(11)], [0, 1]);
});
