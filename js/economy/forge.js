// What a player has from the Moon Forge: the levels they keep, and their best
// scores. Its levels cost a life only when lost, and pay for their first win.
import { FORGE, PAY } from '../config.js';
import { loseLife } from './lives.js';
import { pay } from './wallet.js';

export const newForge = () => ({
  kept: [], // codes on the shelf, the newest first
  scores: {}, // { [code]: { stars, score } }, the oldest first
});

export const forgeIsOpen = player => player.unlocked >= FORGE.from;
export const bestForged = ({ forge }, code) => forge.scores[code] || null;
export const isKept = ({ forge }, code) => forge.kept.includes(code);

const withForge = (player, changes) => ({ ...player, forge: { ...player.forge, ...changes } });
export const keepForged = (player, code) => withForge(player, { kept: [code, ...player.forge.kept.filter(one => one !== code)].slice(0, FORGE.kept) });
export const letForgedGo = (player, code) => withForge(player, { kept: player.forge.kept.filter(one => one !== code) });

// Returns the player, the stardust it paid and whether it beat their best.
export function winForged(player, { code, difficulty }, { stars, score }) {
  const before = bestForged(player, code), others = Object.entries(player.forge.scores).filter(([one]) => one !== code);
  const best = { stars: Math.max(stars, before?.stars || 0), score: Math.max(score, before?.score || 0) };
  const scores = Object.fromEntries([...others, [code, best]].slice(-FORGE.scores));
  const { player: paid } = pay(withForge(player, { scores }), { stardust: before ? 0 : PAY.forge[difficulty] });
  return { player: paid, stardust: before ? 0 : PAY.forge[difficulty], newBest: !!before && score > before.score };
}
export const loseForged = loseLife;
