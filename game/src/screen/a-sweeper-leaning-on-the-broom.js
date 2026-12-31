// One sweeper at work, tipped back a little to us so the face shows. The one on the far side of the lane bends over the broom
// towards us, teeth together; the one on the near side drives it away from them, face turned along the way. A tired one stands
// up straighter with the head down and eyes shut.
import { SWEEPERS, drawCoat, drawHead, drawMitten } from './faces-hats-and-coats.js';
import { ball, softShadow, tube } from './painted-in-warm-light.js';

/** Round 0, 0, the middle of the body. `pad` is where the broom's head is from there, `isFar` which side of the lane. `lunge`, `weary` and the stroke's `beat` as at work. */
export function drawSweeperLeaning(pen, team, { pad: [px, py], isFar, lunge, weary, beat, seconds }) {
  const who = SWEEPERS[team][isFar ? 0 : 1];
  const drive = lunge * (1 - 0.6 * weary);
  const push = Math.sin(beat) * drive;
  const step = 3 * Math.sin(seconds * 7) * (1 - lunge);
  const mood = weary > 0.45 ? 'weary' : lunge > 0.4 ? 'strain' : 'calm';
  // Everything leans the way the broom is.
  const toPad = Math.max(-16, Math.min(16, px * 0.24));
  softShadow(pen, 14, 44, 52, 22, 0.42);
  if (isFar) {
    const [hip, chest, head] = [[-6 - 5 * drive, 20], [toPad * 0.5 - 2 + push * 1.5, -5 + push * 1.5], [toPad * 0.9 + 1 + push * 2, -31 + push * 2.4 + 6 * weary]];
    drawLeg(pen, who, hip, [-22 - 5 * drive, 32], [-31 - 9 * drive + step, 46]);
    drawLeg(pen, who, [hip[0] + 9, hip[1] + 1], [15 + 7 * drive, 32], [17 + 12 * drive - step, 49]);
    drawScarfTail(pen, who, [chest[0] - 12, chest[1] - 8], seconds, drive, -1);
    drawCoat(pen, who, chest, hip, 22);
    const [, handLow, handHigh] = drawShaft(pen, [chest[0] - 13, chest[1] - 1], [px, py], 0.24, 0.52);
    tube(pen, [[chest[0] + 19, chest[1] - 1], [chest[0] + 25, chest[1] + 15], handHigh], who.coat, 11);
    tube(pen, [[chest[0] - 19, chest[1] - 1], [chest[0] - 21, chest[1] + 13], handLow], who.coat, 11.5);
    for (const hand of [handLow, handHigh]) drawMitten(pen, ...hand, who.mitten, 6.2);
    at(pen, head, 0.1 * push, () => drawHead(pen, who, mood, [0.45, 0.75], seconds));
  } else {
    const [hip, chest, head] = [[-9 - 5 * drive, 20], [-3 + toPad * 0.3, -5 - push * 1.5], [-9 + toPad * 0.35, -32 - push * 2 + 6 * weary]];
    const grip = [chest[0] + 25, chest[1] + 11];
    const [, handLow, handHigh] = drawShaft(pen, grip, [px, py], 0.16, 0.42);
    tube(pen, [[chest[0] + 8, chest[1] - 6], [chest[0] + 18, chest[1] - 12], handHigh], who.coat, 10.5);
    drawMitten(pen, ...handHigh, who.mitten, 6.2);
    drawLeg(pen, who, hip, [-25 - 5 * drive, 32], [-35 - 9 * drive + step, 47]);
    drawLeg(pen, who, [hip[0] + 11, hip[1] + 1], [13 + 6 * drive, 30], [11 + 9 * drive - step, 48]);
    drawScarfTail(pen, who, [chest[0] - 12, chest[1] - 7], seconds, drive, 1);
    drawCoat(pen, who, chest, hip, 21);
    tube(pen, [[chest[0] + 17, chest[1]], [chest[0] + 25, chest[1] + 9], handLow], who.coat, 11);
    drawMitten(pen, ...handLow, who.mitten, 6.2);
    at(pen, head, -0.12 - 0.08 * push, () => drawHead(pen, who, mood, [0.9, -0.15], seconds));
  }
  if (weary > 0.45) drawSweat(pen, isFar ? toPad : -8, seconds);
}


function drawLeg(pen, { trousers }, hip, knee, foot) {
  tube(pen, [hip, knee, foot], trousers, 13);
  // A boot with a pale sole, its toe to the right.
  pen.fillStyle = '#efe0c4';
  pen.beginPath();
  pen.ellipse(foot[0] + 4, foot[1] + 4.6, 11.5, 5.2, 0, 0, 7);
  pen.fill();
  ball(pen, foot[0] + 4, foot[1] + 1.6, 11, 6.4, '#6b3f2c');
}

/** The pole from the grip to the broom's head. Answers the grip and the two places on it where the hands are. */
function drawShaft(pen, [gx, gy], [px, py], low, high) {
  const on = (share) => [gx + (px - gx) * share, gy + (py - gy) * share];
  tube(pen, [on(-0.12), [px, py]], '#e6b877', 4.6);
  return [on(0), on(low), on(high)];
}

function drawScarfTail(pen, { scarf }, [x, y], seconds, flies, side) {
  for (const [late, long] of [[0, 25], [0.8, 19]]) {
    const flap = (i) => (1.5 + 4 * flies) * Math.sin(seconds * (3 + 6 * flies) - i * 1.2 + late);
    tube(pen, [[x, y], [x - long * 0.5, y + 3 + late * 7 + flap(1) + side], [x - long, y + 3 + late * 9 - 5 * flies + flap(2)]], scarf, 7);
  }
}

function drawSweat(pen, x, seconds) {
  for (let i = 0; i < 3; i += 1) {
    const age = (seconds * 1.1 + i / 3) % 1;
    pen.fillStyle = `rgba(96,184,240,${1 - age})`;
    pen.beginPath();
    pen.ellipse(x + (i % 2 ? 1 : -1) * (18 + 9 * age), -36 + 14 * age, 2.4, 3.6, 0, 0, 7);
    pen.fill();
  }
}

/** Draw round `[x, y]`, tilted. */
function at(pen, [x, y], turned, draw) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turned);
  draw();
  pen.restore();
}
