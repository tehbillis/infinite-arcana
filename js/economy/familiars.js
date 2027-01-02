// Familiars: companions bought with stardust. The one chosen is on the victory
// screen, and any that is theirs can be their emblem in Multiplayer. Until one
// is chosen, the cat is there, and the owl on a Full Moon.
// js/view/familiars/ draws every one in every theme.
import { FAMILIAR_PRICES } from '../config.js';
import { spend } from './wallet.js';

// [id, name, rarity, words]. The server keeps the ids too (EMBLEMS in server/index.php).
const GROUPS = [
  ['Wolves and foxes', [
    ['silver', 'Silver wolf', 'rare', 'Leads you home by moonlight.'],
    ['midnight', 'Midnight wolf', 'rare', 'Wears the night sky as a coat.'],
    ['winter', 'Winter wolf', 'rare', 'Snow never melts on this nose.'],
    ['red', 'Red fox', 'friend', 'Knows a shortcut. Always.'],
    ['arctic', 'Arctic fox', 'friend', 'Dreaming of northern lights.'],
    ['fennec', 'Desert fox', 'friend', 'Hears stardust landing.'],
    ['kitsune', 'Nine-tailed fox', 'legend', 'One tail for every wish.'],
  ]],
  ['Antlers and horns', [
    ['stag', 'Forest stag', 'rare', 'The old woods bow to him.'],
    ['moonStag', 'Moonlit stag', 'legend', 'Seen only on a Full Moon.'],
    ['fawn', 'Spring fawn', 'friend', 'Flowers grow where she steps.'],
    ['moose', 'Moose', 'friend', 'Very large. Very gentle.'],
    ['ram', 'Golden ram', 'rare', 'Aries in a woolly jumper.'],
    ['goat', 'Black goat', 'rare', 'Has read all your spell books.'],
    ['highland', 'Highland cow', 'friend', 'Can see you. Probably.'],
  ]],
  ['Woodland', [
    ['bear', 'Honey bear', 'friend', 'Will share. Eventually.'],
    ['badger', 'Badger', 'friend', 'Digs up buried secrets.'],
    ['raccoon', 'Raccoon', 'friend', 'Borrowed your best crystal.'],
    ['redPanda', 'Red panda', 'rare', 'Small, warm and very soft.'],
    ['otter', 'Otter', 'friend', 'Found this. It is for you.'],
    ['hedgehog', 'Hedgehog', 'friend', 'Prickly outside, kind inside.'],
    ['squirrel', 'Red squirrel', 'friend', 'Saving for a long winter.'],
    ['hare', 'Moon hare', 'rare', 'Lives on the moon, visits often.'],
    ['mouse', 'Church mouse', 'friend', 'Tiny feet, big plans.'],
  ]],
  ['Cats, great and small', [
    ['panther', 'Black panther', 'rare', 'You will not hear a thing.'],
    ['lynx', 'Lynx', 'rare', 'Keeper of forest secrets.'],
    ['tiger', 'Tiger', 'rare', 'Burning bright, purring loudly.'],
    ['lion', 'Lion king', 'legend', 'The crown was his idea.'],
    ['snow', 'Snow leopard', 'rare', 'Ghost of the high mountains.'],
    ['ginger', 'Ginger witch’s cat', 'friend', 'It is his hat now.'],
  ]],
  ['Feathers', [
    ['snowy', 'Snowy owl', 'friend', 'Brings letters from far away.'],
    ['raven', 'Raven', 'friend', 'Remembers everything you said.'],
    ['falcon', 'Falcon', 'rare', 'Never misses a match.'],
    ['peacock', 'Peacock', 'rare', 'A hundred eyes on the prize.'],
    ['swan', 'Swan queen', 'rare', 'Crowned on a silver lake.'],
    ['robin', 'Robin', 'friend', 'First to sing each morning.'],
  ]],
  ['Creatures of the night', [
    ['bat', 'Velvet bat', 'friend', 'Hangs around for company.'],
    ['moth', 'Luna moth', 'rare', 'Follows any candle you light.'],
    ['spider', 'Weaver spider', 'friend', 'Spins charms, not traps.'],
    ['toad', 'Toad prince', 'rare', 'Turned down the kiss.'],
    ['snake', 'Emerald serpent', 'rare', 'Whispers excellent advice.'],
    ['salamander', 'Fire salamander', 'rare', 'Keeps your cauldron warm.'],
  ]],
  ['Water and garden', [
    ['tortoise', 'Garden tortoise', 'friend', 'Slow, steady and in leaf.'],
    ['axolotl', 'Axolotl', 'rare', 'Smiles even under water.'],
    ['octopus', 'Octopus', 'rare', 'Eight arms, eight wands.'],
    ['snail', 'Star snail', 'friend', 'Carries a galaxy on his back.'],
    ['slug', 'Leopard slug', 'friend', 'All of the spots, none of the hurry.'],
    ['platypus', 'Witch’s platypus', 'rare', 'Nobody believed in her, either.'],
  ]],
  ['Cryptids', [
    ['sasquatch', 'Sasquatch', 'legend', 'Out for a walk. No photographs.'],
    ['yeti', 'Yeti', 'legend', 'That roar means hello.'],
    ['mothman', 'Mothman', 'legend', 'Found a lamp. Will not be sharing.'],
    ['jersey', 'Jersey Devil', 'legend', 'Thirteenth child, and the favourite.'],
    ['hodag', 'Hodag', 'rare', 'All horns and spines, and a big grin.'],
    ['chupacabra', 'Chupacabra', 'rare', 'The goats have nothing to fear.'],
    ['visitor', 'Island chupacabra', 'rare', 'The first one anybody saw.'],
    ['crawlers', 'Nightcrawlers', 'rare', 'Two pairs of legs, out for a stroll.'],
    ['squonk', 'Squonk', 'rare', 'These are happy tears.'],
  ]],
  ['From the deep', [
    ['nessie', 'Nessie', 'legend', 'Dressed up to be seen, for once.'],
    ['nessieNap', 'Sleeping Nessie', 'legend', 'Shh. The whole loch is dreaming.'],
    ['dreamer', 'Little dreamer', 'legend', 'Will end the world after a nap.'],
    ['broth', 'Cauldron dreamer', 'legend', 'It was meant to be soup.'],
    ['starCaller', 'Star caller', 'legend', 'The stars are nearly right.'],
  ]],
  ['Legends', [
    ['dragon', 'Hatchling dragon', 'legend', 'Only small fires, he promises.'],
    ['unicorn', 'Unicorn', 'legend', 'Made of moonbeams and mane.'],
    ['phoenix', 'Phoenix', 'legend', 'Losing is only a new start.'],
    ['jackalope', 'Jackalope', 'legend', 'Nobody will believe you.'],
    ['cerberus', 'Three-headed pup', 'legend', 'Three times the good dog.'],
  ]],
];

export const FAMILIAR_GROUPS = GROUPS.map(([name, list]) => ({ name, familiars: list.map(([id, called, rarity, words]) => ({ id, name: called, rarity, words, price: FAMILIAR_PRICES[rarity] })) }));
export const FAMILIARS = FAMILIAR_GROUPS.flatMap(({ familiars }) => familiars);
export const familiar = id => FAMILIARS.find(one => one.id === id);

export const newFamiliars = () => ({ owned: [], chosen: null });

export const ownsFamiliar = ({ familiars }, id) => familiars.owned.includes(id);
export const familiarToShow = ({ familiars }, fullMoon = false) => familiars.chosen || (fullMoon ? 'owl' : 'cat');

// null goes back to the cat and the owl.
export function chooseFamiliar(player, id) {
  if (id !== null && !ownsFamiliar(player, id)) throw new Error(`The familiar ${id} has not been bought`);
  return { ...player, familiars: { ...player.familiars, chosen: id } };
}

// A new familiar comes along at once.
export function buyFamiliar(player, id) {
  if (ownsFamiliar(player, id)) throw new Error(`The familiar ${id} is already theirs`);
  const paid = spend(player, familiar(id).price);
  return chooseFamiliar({ ...paid, familiars: { ...paid.familiars, owned: [...paid.familiars.owned, id] } }, id);
}
