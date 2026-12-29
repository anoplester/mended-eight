// The clubs that climb up to your roof. They all think with the same skip and throw by the same physics; what
// differs is what each one likes. The nudges are in chance to win, so a club still sees a plainly better shot.

export const CLUBS = [
  {
    name: 'Tannery Row',
    line: 'Hits whatever it can see.',
    temper: { likes: ({ kind }) => (kind === 'take-out' ? 0.06 : 0) },
  },
  {
    name: 'Lantern Steps',
    line: 'Builds a wall of guards and hides behind it.',
    temper: { likes: ({ kind, target }) => (kind === 'guard' ? 0.06 : kind === 'draw' && target !== null ? 0.05 : kind === 'take-out' ? -0.03 : 0) },
  },
  {
    name: 'Old Ferry',
    line: 'Creeps up and freezes. Never hits hard.',
    temper: { bans: ({ kind, weight }) => kind === 'take-out' && weight.speed > 2.6, likes: ({ kind }) => (kind === 'freeze' ? 0.045 : kind === 'take-out' ? -0.03 : 0) },
  },
  {
    name: 'Bell Tower',
    line: 'Would rather blank than take one.',
    temper: { likes: ({ kind }) => (kind === 'through' ? 0.04 : kind === 'guard' ? -0.04 : 0), wants: (points, hasHammer) => (!hasHammer ? 0 : points === 0 ? 0.16 : points === 1 ? -0.16 : points >= 2 ? 0.05 : 0) },
  },
];
