// Opens the sound at the player's first click or key, never before, and lets M turn it off and on. The choice is
// kept in this browser. Without sound in the browser the game simply plays on in silence.
import { buildTheSound } from './granite-brooms-and-crowd-made-in-code.js';
import { startListening } from './what-the-roof-sounds-like-now.js';

const KEY = 'the-mended-eight.muted';

export function isMutedIn(storage) {
  try {
    return storage?.getItem(KEY) === 'yes';
  } catch {
    return false;
  }
}

export function keepMutedIn(storage, isMuted) {
  try {
    storage?.setItem(KEY, isMuted ? 'yes' : 'no');
  } catch {
    // Closed or full: it is only not remembered.
  }
}

/** Answers { isMuted(), toggle(), hear(game) }. Call `hear` once a frame, with the match on screen or null. */
export function openTheSound(page = globalThis, storage = storageOf(page)) {
  let isMuted = isMutedIn(storage);
  let context = null;
  let sound = null;
  const listen = startListening();

  const begin = () => {
    if (context !== null || !page.AudioContext) return;
    try {
      context = new page.AudioContext();
      sound = buildTheSound(context);
      sound.setLoudness(isMuted ? 0 : 1);
    } catch {
      sound = null;
    }
  };
  const toggle = () => {
    isMuted = !isMuted;
    keepMutedIn(storage, isMuted);
    sound?.setLoudness(isMuted ? 0 : 1);
  };
  // First in line, before the game's own listeners can stop the event.
  page.addEventListener('pointerdown', begin, true);
  page.addEventListener('keydown', (event) => {
    begin();
    if (event.code === 'KeyM' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) toggle();
  }, true);
  // A page out of sight stops drawing, so it must not go on rumbling.
  page.document?.addEventListener('visibilitychange', () => {
    if (context === null) return;
    if (page.document.hidden) context.suspend();
    else context.resume();
  });
  return { isMuted: () => isMuted, toggle, hear: (game) => {
    const now = listen(game);
    if (sound !== null && context.state === 'running') sound.play(now);
  } };
}

function storageOf(page) {
  try {
    return page.localStorage ?? null;
  } catch {
    return null;
  }
}
