// Who waits to be guided home on a level's board: the familiars the player has
// bought come before the cat and the owl.
import { FIRST_GENERATED } from '../levels/levels.js';

// The one they have chosen comes first, and the rest take turns from level to
// level. The teaching levels keep the cat and the owl, as their words name them.
export function companyFor({ familiars: { owned, chosen } }, n) {
  if (n < FIRST_GENERATED) return [];
  const others = owned.filter(id => id !== chosen), from = n % (others.length || 1);
  return [...(chosen ? [chosen] : []), ...others.slice(from), ...others.slice(0, from)];
}
