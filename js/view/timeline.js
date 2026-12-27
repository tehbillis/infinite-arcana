// Animation on the game's own clock: tweens that end as promises.

export const ease = {
  linear: t => t,
  in: t => t * t,
  out: t => 1 - (1 - t) ** 3,
  inOut: t => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
};

export function createTimeline() {
  let tweens = [];

  function advance(tween, dt) {
    tween.elapsed += dt;
    if (tween.elapsed < 0) return true;
    const t = tween.duration > 0 ? Math.min(1, tween.elapsed / tween.duration) : 1;
    try {
      tween.update(tween.ease(t));
    } catch (error) {
      tween.reject(error);
      return false;
    }
    if (t < 1) return true;
    tween.resolve();
    return false;
  }

  return {
    rate: 1, // above 1 plays everything faster
    tween({ duration, delay = 0, ease: curve = ease.linear, update }) {
      return new Promise((resolve, reject) => {
        tweens.push({ elapsed: -delay, duration, ease: curve, update, resolve, reject });
      });
    },
    wait(duration) {
      return this.tween({ duration, update() {} });
    },
    // Drop everything under way. Whatever was waiting on it never continues.
    clear() { tweens = []; },
    update(dt) {
      const running = tweens;
      tweens = []; // a tween may start others while it runs
      const left = running.filter(tween => advance(tween, dt * this.rate));
      tweens = left.concat(tweens);
    },
  };
}
