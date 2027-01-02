// Sending words to a friend: the phone's own way of sharing, or a copy to paste.
// say(text): shown when copied. other: what to say when neither can be done.
export async function share(text, say, other) {
  try {
    if (navigator.share) return await navigator.share({ text });
    await navigator.clipboard.writeText(text);
    say('Copied. Paste it to a friend.');
  } catch (error) {
    if (error.name !== 'AbortError') say(other);
  }
}

// A link that brings a friend into a group.
export const groupLink = code => `${location.origin}${location.pathname}#join=${code}`;

// The code from such a link, or null. It is used up, as a challenge is. A chat
// app may have taken the full stop after a link for part of it.
export function takeInvite() {
  const [, code] = /^#join=([A-Z0-9]{6})(?![A-Z0-9])/i.exec(location.hash) || [];
  if (!code) return null;
  history.replaceState(history.state, '', location.pathname + location.search);
  return code.toUpperCase();
}

// A link that opens a level from the Moon Forge, with a score to beat.
export const challengeLink = (code, score) => `${location.origin}${location.pathname}#forge=${code}${score ? `.${score}` : ''}`;

// { code, beat } from such a link, or null. The link is used up, so that opening
// the game again doesn't bring it back.
export function takeChallenge() {
  const [, code, beat] = /^#forge=([A-Z0-9]{8,9})(?:\.(\d{1,7}))?$/i.exec(location.hash) || [];
  if (!code) return null;
  history.replaceState(history.state, '', location.pathname + location.search);
  return { code: code.toUpperCase(), beat: Number(beat) || 0 };
}
