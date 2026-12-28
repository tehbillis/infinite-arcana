// Talking to the game's server (server/index.php). Only the published game
// does: copies being built or tested never add to the real boards. A test can
// name a server of its own with window.ARCANA_SERVER.
import { RACE } from '../config.js';

const SERVER = 'https://infinitearcanaapi.williamgreen.dev/';
const HOMES = ['https://tehbillis.github.io', 'https://infinitearcana.williamgreen.dev'];

const address = () => window.ARCANA_SERVER ?? (HOMES.includes(location.origin) ? SERVER : null);
export const hasServer = () => address() !== null;

// Fails with an error whose `code` is the server's own word for it, or 'offline'.
export async function ask(route, body = {}) {
  let answer;
  try {
    // Text, not JSON, so browsers skip the extra permission request.
    const response = await fetch(`${address()}?r=${route}`, { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(RACE.timeout) });
    answer = await response.json();
  } catch {
    throw Object.assign(new Error('offline'), { code: 'offline' });
  }
  if (!answer.ok) throw Object.assign(new Error(answer.error), { code: answer.error });
  return answer;
}
