// Swiping through a row of things: one is always in the middle, a flick carries
// on past several, and it settles on the nearest. `at` is where the middle is
// along the row, in things, so 2.5 is half way from the third to the fourth.
import { prefersLessMotion } from './motion.js';

const DRAG_FROM = 6; // pixels a finger moves before it is a swipe and not a tap
const FLICK = 190; // ms of the finger's last speed that a flick carries on for
const PAST_END = 0.3; // how much of a pull past either end is given
const SETTLE = 9; // how quickly it comes to rest, per second

// area: where it can be swiped. step: pixels to the next one. place(at): draw it.
// onMiddle(i): a new one has come to the middle, which may be on the way past.
export function createCarousel({ area, count, step, start, place, onMiddle }) {
  let at = start, goal = start, middle = start, frame = 0, last = 0, drag = null, dragged = false;
  const within = value => Math.min(count - 1, Math.max(0, value));

  function show(value) {
    at = value;
    place(at);
    const now = within(Math.round(at));
    if (now === middle) return;
    middle = now;
    onMiddle(middle);
  }

  function run(now) {
    const passed = Math.min(0.05, (now - last) / 1000), left = goal - at;
    last = now;
    if (Math.abs(left) < 0.002) {
      frame = 0;
      return show(goal);
    }
    show(at + left * (1 - Math.exp(-SETTLE * passed)));
    frame = requestAnimationFrame(run);
  }

  function goTo(i) {
    goal = within(i);
    cancelAnimationFrame(frame);
    if (prefersLessMotion()) return show(goal);
    last = performance.now();
    frame = requestAnimationFrame(run);
  }

  area.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button) return;
    dragged = false;
    drag = { id: event.pointerId, x: event.clientX, from: at, trail: [[event.timeStamp, event.clientX]] };
  });
  area.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const moved = event.clientX - drag.x;
    if (!dragged && Math.abs(moved) < DRAG_FROM) return;
    if (!dragged) {
      dragged = true;
      cancelAnimationFrame(frame);
      drag.from = at;
      drag.x = event.clientX;
      area.setPointerCapture(event.pointerId);
      return;
    }
    drag.trail = [...drag.trail.filter(([time]) => event.timeStamp - time < 90), [event.timeStamp, event.clientX]];
    const to = drag.from - moved / step(), over = to - within(to);
    show(within(to) + over * PAST_END);
  });
  const release = event => {
    if (drag?.id !== event.pointerId) return;
    const [[time, x]] = drag.trail, speed = event.timeStamp > time ? (event.clientX - x) / (event.timeStamp - time) : 0;
    drag = null;
    if (dragged) goTo(Math.round(at - speed * FLICK / step()));
  };
  area.addEventListener('pointerup', release);
  area.addEventListener('pointercancel', release);
  // The end of a swipe is no tap on whatever lies under the finger.
  area.addEventListener('click', event => {
    if (!dragged) return;
    dragged = false;
    event.stopPropagation();
    event.preventDefault();
  }, true);

  place(at);
  return { goTo, by: steps => goTo(middle + steps), get middle() { return middle; } };
}
