// The time, as the economy wants it.
export function readClock(date = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  return { now: date.getTime(), today: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` };
}
