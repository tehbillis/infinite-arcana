// The device's "reduce motion" setting, read live so a change applies at once.
const query = matchMedia('(prefers-reduced-motion: reduce)');
export const prefersLessMotion = () => query.matches;
