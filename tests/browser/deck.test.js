// The tarot decks: painting one, choosing the next, and using one that is done.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DECK } from '../../js/economy/deck.js';
import { DECKS, FIRST_DECK, newDecks } from '../../js/economy/decks.js';
import { aPlayer, closeBrowser, endingWith, openBrowser, openGame, reopen, savedPlayer, settled, swipe } from './harness.js';

test.before(openBrowser);
test.after(closeBrowser);

const [, second, third] = DECKS, ALL = DECK.length;
const won = to => Object.fromEntries(Array.from({ length: to }, (_, i) => [i + 1, { stars: 2, score: 900 }]));
const shot = (page, name) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
const collector = (unlocked, decks = {}, more = {}) => aPlayer({ unlocked, levels: won(unlocked - 1), decks: { ...newDecks(), ...decks }, ...more });
const middle = page => page.locator('.hd-view h3').innerText();
const drawn = page => page.waitForFunction(() => [...document.querySelectorAll('dialog img')].every(img => img.complete && img.naturalWidth > 0));
const openHand = async page => {
  await page.click('.sh-decks');
  await page.waitForSelector('.hd-view');
  await drawn(page);
};
async function swipeHand(page, by, steps = 8) {
  const box = await page.locator('.hd-hand').boundingBox(), y = box.y + box.height * 0.6, x = box.x + box.width / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + by, y, { steps });
  await page.waitForTimeout(150); // held still, so that it isn't a flick
  await page.mouse.up();
}

test('a Full Moon paints a card on the victory screen, and it is in the deck', async () => {
  const game = endingWith(20, 'won');
  const { page, errors } = await openGame({ player: collector(20, {}, { current: game.current }) });
  await settled(page, game.state.moves);
  await swipe(page, game.state, game.last);
  await page.waitForSelector('.dk-new:not(.v-wait)');
  assert.match(await page.locator('.dk-new').innerText(), /The Magician\s+joins The Witch’s Deck, 2 of 22/);
  await page.click('dialog.win >> text=Home');
  await openHand(page);
  await page.click('text=See the cards');
  assert.equal(await page.locator('.dk-place.painted').count(), 2);
  await page.click('.dk-place >> text=The Magician');
  await page.waitForSelector('text=Everything you need is already in your hand.');
  await page.click('dialog >> text=Back');
  await page.waitForSelector('.dk-grid');
  assert.deepEqual(errors, []);
  await page.close();
});

test('with a deck complete, the next card asks for a new deck on the victory screen', async () => {
  const game = endingWith(230, 'won');
  const { page, errors } = await openGame({ player: collector(230, {}, { current: game.current }) });
  await settled(page, game.state.moves);
  await swipe(page, game.state, game.last);
  await page.waitForSelector('.dk-choose:not(.v-wait)');
  await page.waitForTimeout(900);
  await shot(page, 'deck-win');
  await page.click('text=Choose your tarot deck');
  await page.waitForSelector('.hd-view');
  assert.equal(await page.locator('.hd-deck').count(), DECKS.length - 1, 'the complete one is not there');
  assert.equal(await middle(page), second.name);
  await drawn(page);
  await page.waitForTimeout(350);
  await shot(page, 'deck-choose');
  await page.click('[aria-label="The next deck"]');
  await page.waitForFunction(name => document.querySelector('.hd-view h3').textContent === name, third.name);
  await page.click(`[aria-label="Start ${third.name}"]`);
  await page.waitForSelector('.dk-new:not(.dk-choose)');
  assert.match(await page.locator('.dk-new').innerText(), new RegExp(`The Fool\\s+joins ${third.name}, 1 of 22`));
  await shot(page, 'deck-chosen');
  assert.deepEqual((await savedPlayer(page)).decks, { painted: { [third.id]: 1 }, working: third.id, waiting: 0, shown: FIRST_DECK });
  assert.deepEqual(errors, []);
  await page.close();
});

test('a card left waiting can be given its deck from the home screen', async () => {
  const { page, errors } = await openGame({ player: collector(241, { waiting: 2 }) });
  await page.waitForSelector('.sh-decks.waiting');
  await openHand(page);
  assert.match(await page.locator('.hd-top').innerText(), /Choose your tarot deck\s+2 cards are waiting/i);
  await page.click(`[aria-label="Start ${second.name}"]`);
  await page.waitForSelector('.hd-meter >> text=2 of 22');
  assert.equal(await middle(page), second.name);
  assert.equal(await page.locator('.sh-decks.waiting').count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the hand follows the finger, settles on a deck, and keeps the locked ones shut', async () => {
  const { page, errors } = await openGame({ player: collector(221) });
  await openHand(page);
  await page.waitForTimeout(400);
  await shot(page, 'hand');
  assert.equal(await middle(page), 'The Witch’s Deck');
  const width = (await page.locator('.hd-deck').first().evaluate(node => node.offsetWidth)) * 0.62;
  await swipeHand(page, -width * 0.3);
  await page.waitForTimeout(500);
  assert.equal(await middle(page), 'The Witch’s Deck', 'a small pull springs back');
  await swipeHand(page, -width * 1.1);
  await page.waitForFunction(name => document.querySelector('.hd-view h3').textContent === name, second.name);
  await page.waitForTimeout(700);
  await shot(page, 'hand-locked');
  assert.equal(await page.locator('.hd-ways .button').count(), 0, 'nothing to do with a locked deck');
  assert.match(await page.locator('.hd-view').innerText(), /Finish the deck you’re painting/);
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => document.querySelector('.hd-view h3').textContent === 'The Witch’s Deck');
  await swipeHand(page, 300);
  await page.waitForTimeout(700);
  assert.equal(await middle(page), 'The Witch’s Deck', 'it does not go past the end');
  assert.deepEqual(errors, []);
  await page.close();
});

test('a complete deck is used for every tarot card in the game, and kept', async () => {
  const fortune = async (page, name) => {
    await page.click('.sh-fortune');
    await page.click('.fo-card.c1');
    await page.waitForSelector('.fortune.done');
    await drawn(page);
    await shot(page, name);
    const from = await page.evaluate(() => [...document.querySelectorAll('.fo-card img')].map(img => img.getAttribute('src').split('/')[1]));
    await page.click('dialog >> text=Wonderful');
    return from;
  };
  const { page, errors } = await openGame({ player: collector(441, { painted: { [second.id]: ALL } }) });
  await openHand(page);
  await page.click('[aria-label="The next deck"]');
  await page.click(`[aria-label="Use ${second.name}"]`);
  await page.waitForSelector('.hd-using');
  await page.waitForTimeout(500);
  await shot(page, 'hand-using');
  assert.equal((await savedPlayer(page)).decks.shown, second.id);
  await page.click('.hand-of-decks [aria-label=Back]');
  const art = new RegExp(`^decks/${second.id}/back`);
  assert.match(await page.locator('.sh-fortune image').getAttribute('href'), art);
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.mc-front img')].map(img => /\/task-/.test(img.getAttribute('src')))), [true, true, true]);
  await page.waitForTimeout(300);
  await shot(page, 'home-using');
  assert.deepEqual(await fortune(page, 'fortune-using'), Array(6).fill(second.id));
  await reopen(page);
  await page.click('#playNext');
  assert.match(await page.locator('.sc-back img').getAttribute('src'), art);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the first deck stands in for a picture that cannot be had', async () => {
  const { page } = await openGame({ player: collector(441, { painted: { [second.id]: ALL }, shown: second.id }), prepare: page => page.route('**/decks/**', route => route.abort()) });
  await page.waitForSelector('.mc-front:not(.whole) .card-pic');
  await page.click('.sh-fortune');
  await page.waitForSelector('.fo-back:not(.whole) .card-pic.back');
  assert.equal(await page.locator('.fo-card img[src^=decks]').count(), 0);
  await page.close();
});

for (const [width, height] of [[320, 568], [390, 780], [780, 390], [1280, 720]]) {
  test(`the hand, a deck and a card fit at ${width} x ${height}`, async () => {
    const { page } = await openGame({ width, height, player: collector(551, { painted: { [second.id]: ALL, [third.id]: 11 }, working: third.id }) });
    await openHand(page);
    await page.waitForTimeout(400);
    await shot(page, `hand-${width}`);
    const cut = (what = '') => page.evaluate(only => [...document.querySelectorAll(`dialog ${only || '*'}`)].filter(node => node.checkVisibility({ visibilityProperty: true }) && !node.closest('svg, .card-pic, .hd-hand')).filter(node => {
      const box = node.getBoundingClientRect();
      return box.right > innerWidth + 0.5 || box.left < -0.5 || (only && box.bottom > innerHeight + 0.5);
    }).map(node => node.className || node.tagName), what);
    assert.deepEqual(await cut(), []);
    for (const what of ['.hd-view *', '.hd-arrow']) assert.deepEqual(await cut(what), [], what);
    const covered = await page.locator('.hd-ways .button').last().evaluate(node => { const box = node.getBoundingClientRect(); return !node.contains(document.elementFromPoint(box.x + box.width / 2, box.bottom - 3)); });
    assert.ok(!covered, 'the buttons are clear of the hand');
    await page.click('text=See the cards');
    await drawn(page);
    await page.waitForTimeout(350); // the sheet comes up
    assert.deepEqual(await cut(), []);
    await shot(page, `deck-${width}`);
    await page.click('.dk-place >> text=Wheel of Fortune');
    await page.waitForTimeout(350);
    assert.deepEqual(await cut(), []);
    await shot(page, `deck-card-${width}`);
    await page.close();
  });
}
