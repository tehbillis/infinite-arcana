const LONGEST_STEP = 1000; // ms
let leaving = 0, reloading = false; // leaving: our own history.back() calls, which nobody pressed

// Starts the game again. The browser drops a reload that meets a step back, so
// one under way is let finish, and no other begins. Always use this to reload.
export function reload() {
  reloading = true;
  if (!leaving) location.reload();
  else setTimeout(() => location.reload(), LONGEST_STEP); // should its end go unheard
}

// The phone's back button (and a browser's). It steps back through the page's
// history and, with none, closes the installed game. So while there is somewhere
// to go back to, one extra entry is kept, marked { back: 1 }. The button takes
// that entry, and goBack does what it means here; at home it leaves the game.
// places: the screens, whose comings and goings are watched, as windows' are.
export function watchBack({ places, isRoot, goBack }) {
  function settle() {
    if (reloading) return;
    const kept = history.state?.back === 1;
    if (!isRoot() && !kept) history.pushState({ back: 1 }, '');
    else if (isRoot() && kept && !leaving) {
      leaving += 1;
      history.back();
    }
  }

  addEventListener('popstate', () => {
    if (location.hash) return; // a friend's link was opened
    const pressed = !leaving;
    if (!pressed) leaving -= 1;
    if (reloading) return reload();
    if (pressed) goBack();
    settle();
  });
  // Told once a change is complete, so a window giving way to a screen counts as one.
  const watcher = new MutationObserver(settle);
  watcher.observe(document.body, { childList: true });
  for (const place of places) watcher.observe(place, { attributes: true, attributeFilter: ['hidden'] });
  settle();
}
