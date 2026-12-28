// Installing the game from inside it. Browsers that can offer it say so once,
// soon after the page loads, so this listens from the start.
let offer = null;
addEventListener('beforeinstallprompt', event => {
  event.preventDefault(); // no banner: Settings has the button
  offer = event;
});
addEventListener('appinstalled', () => { offer = null; });

export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
// An iPad says it is a Mac, but a Mac has no touch screen.
export const isApple = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
export const canOffer = () => offer !== null;

// Whether they said yes. An offer can only be made once.
export async function offerInstall() {
  const { userChoice } = offer, asked = offer;
  offer = null;
  await asked.prompt();
  return (await userChoice).outcome === 'accepted';
}
