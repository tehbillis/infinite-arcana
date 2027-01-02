// The winning streak and the Astral Reward, drawn to match the theme the player
// has chosen: one file for each in js/view/charms/.
import bakery from './charms/bakery.js';
import friends from './charms/friends.js';
import gilded from './charms/gilded.js';
import { draw } from './charms/kit.js';
import tarot from './charms/tarot.js';
import { painted } from './dom.js';
import { themeOf } from './pieceArt.js';

export const CHARMS = { tarot, friends, gilded, bakery };
const BEST = 3; // wins in a row that light the whole of it

const charm = (theme, name, ...how) => painted('span', 'charm-box', draw(theme, g => CHARMS[theme][name](g, ...how)));

// theme: as the player saved it.
export const streakCharm = (theme, wins) => charm(themeOf(theme).id, 'streak', Math.min(wins, BEST));
// full: 0 to 1.
export const rewardCharm = (theme, full, open = false) => charm(themeOf(theme).id, 'reward', full, open);
