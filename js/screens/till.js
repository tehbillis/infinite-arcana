// The button that spends stardust, the same at every stall in the Market.
import { button, el, sure } from '../view/dom.js';
import { price } from './rewards.js';

// verb: on the button, over the price. asks: say it once more before spending.
export function buyButton({ stardust }, { name, cost, verb, asks = false, run }) {
  const short = cost - stardust, amount = price(cost.toLocaleString()), said = `Buy ${name} for ${cost} stardust`;
  if (short > 0) return button([amount, el('small', {}, `${short.toLocaleString()} short`)], null, { class: 'button mk-buy', disabled: true, 'aria-label': `${said}, ${short} short` });
  const props = { class: 'button primary mk-buy', 'aria-label': said }, label = verb ? [verb, el('small', {}, amount)] : amount;
  return asks ? sure(label, 'Buy it?', run, props) : button(label, run, props);
}
