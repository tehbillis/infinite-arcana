// Keeps the game on the device, so that it opens with no connection (sw.js).
// It waits until the page has loaded, so as not to slow the first visit.
export function keepForOffline() {
  if (!('serviceWorker' in navigator)) return; // plain http on a home network has none
  const keep = () => navigator.serviceWorker.register('sw.js').catch(() => {}); // the game plays on without it
  if (document.readyState === 'complete') keep();
  else addEventListener('load', keep, { once: true });
}
