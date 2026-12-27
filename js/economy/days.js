// Calendar days as 'YYYY-MM-DD' text, which sorts in date order.
const DAY = 24 * 60 * 60 * 1000;
const stamp = day => {
  const [y, m, d] = day.split('-').map(Number);
  return Date.UTC(y, m - 1, d); // eslint-disable-line no-restricted-globals -- arithmetic, not the clock
};
export const daysBetween = (from, to) => Math.round((stamp(to) - stamp(from)) / DAY);
export const earlier = (a, b) => (a < b ? a : b);
