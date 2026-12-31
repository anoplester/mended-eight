// The clubs that climb up to your roof. They all think with the same skip and throw by the same physics; what
// differs is what each one likes, and so what beats it. The nudges are in chance to win, so a club still sees a
// plainly better shot. `likes` is told the idea and how the match stands for the club: { lead, hasHammer, nth }.

import { CHIPPING_STARTS_AT } from '../shots/drag-sets-line-and-weight.js';

export const CLUBS = [
  {
    name: 'Tannery Row',
    line: 'Hits whatever it can see.',
    brief: 'Hits whatever it sees.',
    temper: { likes: ({ kind }) => (kind === 'take-out' ? 0.06 : 0) },
  },
  {
    name: 'Lantern Steps',
    line: 'Builds a wall of guards and hides behind it.',
    brief: 'Hides behind guards.',
    temper: { likes: ({ kind, target }) => (kind === 'guard' ? 0.06 : kind === 'draw' && target !== null ? 0.05 : kind === 'take-out' ? -0.03 : 0) },
  },
  {
    name: 'Old Ferry',
    line: 'Creeps up and freezes. Never hits hard.',
    brief: 'Never hits hard.',
    temper: { bans: ({ kind, weight }) => kind === 'take-out' && weight.speed > 2.6, likes: ({ kind }) => (kind === 'freeze' ? 0.045 : kind === 'take-out' ? -0.03 : 0) },
  },
  {
    name: 'Bell Tower',
    line: 'Would rather blank than take one.',
    brief: 'Blanks before it takes one.',
    temper: { likes: ({ kind }) => (kind === 'through' ? 0.04 : kind === 'guard' ? -0.04 : 0), wants: (points, hasHammer) => (!hasHammer ? 0 : points === 0 ? 0.16 : points === 1 ? -0.16 : points >= 2 ? 0.05 : 0) },
  },
  {
    // It goes for sound granite, so worn stones are safe in the rings and fresh ones are not.
    name: 'Copper Yard',
    line: 'Breaks your soundest stones. Lead with the worn ones.',
    brief: 'Breaks your sound stones.',
    temper: { likes: ({ kind, target, weight }) => (kind !== 'take-out' ? 0 : target.chips === 0 && weight.speed >= CHIPPING_STARTS_AT ? 0.08 : target.chips >= 2 ? -0.04 : 0) },
  },
  {
    // Nothing in front and everything in the rings: open to hits, but they cost you granite.
    name: 'Bakers Arch',
    line: 'Fills the rings and never guards. Hit, or be buried.',
    brief: 'Fills the rings, no guards.',
    temper: { bans: ({ kind }) => kind === 'guard', likes: ({ kind }) => (kind === 'draw' ? 0.04 : 0) },
  },
  {
    // The score decides how it plays, so the first points of the match are worth more against it.
    name: 'Chapel Stairs',
    line: 'Once ahead it clears everything. Score first.',
    brief: 'Clears all once ahead.',
    temper: { likes: ({ kind }, { lead }) => (lead > 0 ? (kind === 'take-out' || kind === 'through' ? 0.09 : -0.05) : lead < 0 && kind === 'guard' ? 0.04 : 0) },
  },
  {
    // It leaves single points lying about while it waits for a big end.
    name: 'Fox Alley',
    line: 'Gambles for three. Keep the rings empty and take the ones.',
    brief: 'Gambles for three.',
    temper: { likes: ({ kind }) => (kind === 'draw' || kind === 'guard' ? 0.02 : 0), wants: (points, hasHammer) => (hasHammer ? (points >= 3 ? 0.3 : points === 2 ? 0.03 : points === 1 ? -0.1 : 0) : points <= -2 ? 0.15 : 0) },
  },
];
