// The people of the house, come up to watch in the cold: seven of them, leaning on the far boards with the drop at their backs.
// They follow the stone with their eyes. For the last stone each has their own way of bearing it; they throw both arms up at a
// good shot, hold their heads at a bad one or a lost end, and start back when granite flies.
import { luckFromSeed } from '../luck/same-seed-same-luck.js';
import { HOUSE } from './where-things-go-on-screen.js';
import { drawCoat, drawHead, drawMitten } from './faces-hats-and-coats.js';
import { ball, cloth, softShadow, tube } from './painted-in-warm-light.js';

/** `bears` is what each does while the last stone runs. */
const PEOPLE = [
  { skin: '#f2c19c', hair: '#8b3f1f', style: 'long', hat: 'bobble', hatColor: '#3f8f86', trim: '#fff0d2', coat: '#c2483a', stripe: '#f2c86a', scarf: '#fff0d2', mitten: '#3f8f86', bears: 'clasps' },
  { skin: '#e8b08a', hair: '#e6e4ea', beard: 'full', hat: 'fur', hatColor: '#6d4631', trim: '#c79c6c', coat: '#2f6b8f', stripe: '#d9e6ee', scarf: '#d8432f', mitten: '#8a5a3a', bears: 'flask' },
  { skin: '#8a5638', hair: '#2a1a1e', style: 'curls', hat: 'headscarf', hatColor: '#a5397f', trim: '#ffd9a0', coat: '#e0a030', stripe: '#a5397f', scarf: null, mitten: '#fff0d2', glasses: true, bears: 'lantern' },
  { skin: '#f6cda9', hair: '#d9932f', style: 'none', hat: 'beanie', hatColor: '#c8323f', trim: '#ffffff', coat: '#4a58a6', stripe: '#ffd36a', scarf: '#ffffff', mitten: '#c8323f', freckles: true, bears: 'up' },
  { skin: '#b8764f', hair: '#33211f', beard: 'moustache', hat: 'cap', hatColor: '#54607a', trim: '#3c465c', coat: '#4d8a58', stripe: '#dfe9c8', scarf: '#e08a2a', mitten: '#3a4152', bears: 'hat' },
  { skin: '#f3c4a2', hair: '#a9a3b4', style: 'none', hat: 'fur', hatColor: '#efe3d4', trim: '#ffffff', coat: '#83478a', stripe: '#f0c0dc', scarf: '#efc24a', mitten: '#ffffff', glasses: true, bears: 'mouth' },
  { skin: '#7a4a30', hair: '#241719', style: 'none', hat: 'bobble', hatColor: '#ffab2e', trim: '#fff3d8', coat: '#2f8a80', stripe: '#ffab2e', scarf: '#c8323f', mitten: '#ffab2e', bears: 'clasps' },
];
const [FIRST, APART, SIZE] = [262, 122, 1.0];
const crowd = PEOPLE.map((one, i) => ({ ...one, x: FIRST + i * APART + 8 * Math.sin(i * 2.3), y: HOUSE.y - 27 + 1.2 * Math.sin(i * 1.9) }));

/** `mood` is 'calm', 'gasp', 'cheer' or 'groan'. With `isLastStone` they bear it, each in their own way, while nothing has happened yet. `watched` is where the stone is, in pixels along the picture. */
export function drawNeighbours(pen, clock, mood, isLastStone = false, watched = null) {
  const does = mood === 'calm' && isLastStone ? 'bear' : mood;
  crowd.forEach((one, i) => {
    // Each has a small picture of their own, painted anew fifteen times a second and never all in one frame.
    const now = `${Math.floor(clock * 15 + i / crowd.length)} ${does} ${watched === null}`;
    const left = one.x - SPOT.wide / 2;
    one.canvas ??= new OffscreenCanvas(SPOT.wide * SPOT.sharp, SPOT.tall * SPOT.sharp);
    if (one.painted !== now) {
      const own = one.canvas.getContext('2d');
      own.setTransform(SPOT.sharp, 0, 0, SPOT.sharp, -left * SPOT.sharp, -SPOT.y * SPOT.sharp);
      own.clearRect(left, SPOT.y, SPOT.wide, SPOT.tall);
      drawOne(own, one, i, clock, does, watched);
      one.painted = now;
    }
    pen.drawImage(one.canvas, left, SPOT.y, SPOT.wide, SPOT.tall);
  });
}
const SPOT = { y: HOUSE.y - 80, wide: 116, tall: 84, sharp: 1.5 };

function drawOne(pen, one, i, clock, mood, watched) {
  const hop = mood === 'cheer' ? 5 * Math.abs(Math.sin(clock * 6.5 + i * 1.3)) : 0;
  const sway = mood === 'bear' ? 1.2 * Math.sin(clock * 5 + i) : 0.9 * Math.sin(clock * 0.8 + i);
  const to = watched === null ? glance(i, clock) : Math.max(-0.9, Math.min(0.9, (watched - one.x) / 260));
  const face = { calm: 'calm', bear: one.bears === 'up' ? 'joy' : one.bears === 'hat' || one.bears === 'mouth' ? 'worry' : 'hope', cheer: 'joy', groan: 'worry', gasp: 'gasp' }[mood];
  pen.save();
  // They lean in over the boards, never over the ice.
  pen.beginPath();
  pen.rect(0, 0, HOUSE.x + HOUSE.width + 40, HOUSE.y - 1);
  pen.clip();
  pen.translate(one.x + sway, one.y - hop);
  pen.scale(SIZE, SIZE);
  softShadow(pen, 14, 16, 42, 20, 0.5);
  drawCoat(pen, one, [0, 19], [0, 46], 28);
  pen.save();
  pen.rotate((mood === 'groan' ? 0.12 : 0.05 * Math.sin(clock * 0.9 + i * 2)) * (i % 2 ? 1 : -1));
  drawHead(pen, one, face, [to, 0.8], clock + i);
  pen.restore();
  pen.restore();
  drawHands(pen, one, i, clock, mood, hop, sway);
}

/** Arms and mittens in front of the boards, or in the air. */
function drawHands(pen, one, i, clock, mood, hop, sway) {
  const wave = 3 * Math.sin(clock * 11 + i);
  const does = mood === 'bear' ? one.bears : mood;
  const up = (side) => [side * (29 + wave * 0.4), -17 + wave];
  const rail = [[-21, 19], [21, 19]];
  const [left, right] = { cheer: [up(-1), up(1)], up: [up(-1), up(1)], groan: [[-17, -6], [17, -6]], gasp: [[-13, 11], [13, 11]], hat: [[-15, -15], [21, 19]], mouth: [[-7, 14], [7, 14]], clasps: [[-4.8, 19.5], [4.8, 19.5]], flask: [rail[0], [20, 17]], lantern: [rail[0], [27, 6]] }[does] ?? rail;
  pen.save();
  pen.translate(one.x + sway, one.y - hop);
  pen.scale(SIZE, SIZE);
  for (const [side, hand] of [[-1, left], [1, right]]) {
    const isHigh = hand[1] < 12;
    const isAtFace = Math.abs(hand[0]) < 20 && isHigh;
    tube(pen, isHigh ? [[side * 22, 22], [side * (isAtFace ? 26 : 27), 12], hand] : [[side * 24, 12], [side * 27, 20], hand], one.coat, 9);
    if (side === 1 && does === 'flask') drawFlask(pen, hand);
    if (side === 1 && does === 'lantern') drawLantern(pen, hand, clock);
    drawMitten(pen, ...hand, one.mitten, 5.6);
  }
  pen.restore();
}

function drawFlask(pen, [x, y]) {
  pen.beginPath();
  pen.roundRect(x - 4, y - 17, 9, 17, 3);
  cloth(pen, '#aab6d2', [x - 4, y - 17, 9, 17]);
  pen.beginPath();
  pen.roundRect(x - 3, y - 21, 7, 5, 2);
  cloth(pen, '#d8432f', [x - 3, y - 21, 7, 5]);
}

function drawLantern(pen, [x, y], clock) {
  const glow = pen.createRadialGradient(x, y + 10, 1, x, y + 10, 34);
  glow.addColorStop(0, `rgba(255,222,140,${0.8 + 0.12 * Math.sin(clock * 5)})`);
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  pen.fillStyle = glow;
  pen.fillRect(x - 34, y - 24, 68, 68);
  ball(pen, x, y + 10, 6.5, 7.5, '#ffd978');
}

/** Between shots nobody looks one way for long. */
function glance(i, clock) {
  const every = 5 + luckFromSeed(i + 40)() * 5;
  return 0.75 * Math.sin((((clock + i * 2.7) % every) / every) * 2 * Math.PI);
}

/** Where they stand: for the tests. */
export const standsOffTheIce = () => crowd.every(({ x, y }) => y < HOUSE.y - 7 || x > HOUSE.x + HOUSE.width + 7);
/** How many there are and how wide each is, in pixels: for the tests. */
export const crowdSize = () => ({ people: crowd.length, wide: 52 * SIZE });
