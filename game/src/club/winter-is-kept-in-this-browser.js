// Saves the winter after every match and every bill, in this browser only. If storage is closed or holds
// something odd, the game simply starts a new winter.
import { isSoundWinter } from './twelve-matches-with-the-same-eight-stones.js';

const KEY = 'the-mended-eight.winter.1';

export function keepWinter(winter, storage = openStorage()) {
  try {
    storage?.setItem(KEY, JSON.stringify(winter));
  } catch {
    // Full or closed: play goes on, it just will not be remembered.
  }
}

export function keptWinter(storage = openStorage()) {
  try {
    const winter = JSON.parse(storage?.getItem(KEY) ?? 'null');
    return isSoundWinter(winter) ? winter : null;
  } catch {
    return null;
  }
}

function openStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}
