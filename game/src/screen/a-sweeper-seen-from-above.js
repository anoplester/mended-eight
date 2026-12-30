// One sweeper, seen from above and a little behind: boots and legs in a long lunge, a broad coat, both gloves on
// the broom, a woollen hat with its face just showing, and a scarf in the side's colour. A fresh one drives low
// with the scarf flying; a tired one stands short, head down and red, with the scarf hanging and sweat dropping.
const LINE = '#1d1524';
const SKIN = '#f0bd97';
const FLUSHED = '#e27d64';
const TROUSERS = '#33405f';

const COATS = [
  { scarf: '#ffab2e', scarfDark: '#d9740c', coat: '#2c7f86', coatDark: '#174b58', hat: '#d2402f', wool: '#fff1d2' },
  { scarf: '#a765ff', scarfDark: '#6a2fc0', coat: '#d9d2ea', coatDark: '#8f86b4', hat: '#2a2f63', wool: '#7fe0ea' },
];

/** Facing along +x, towards the broom. `lunge` 0 to 1 is how low the legs drive, `weary` 0 to 1, `beat` the stroke's angle, `hands` how far out the gloves are. */
export function drawSweeperFromAbove(pen, team, { lunge, weary, beat, seconds, hands, isStill, wearsBraid }) {
  const colors = COATS[team];
  const drive = lunge * (1 - 0.55 * weary);
  const step = isStill ? 0 : 3.5 * Math.sin(seconds * 7) * (1 - lunge);
  const twist = 0.2 * Math.sin(beat) * lunge * (1 - 0.6 * weary);
  pen.lineJoin = 'round';
  pen.lineCap = 'round';
  drawLegs(pen, drive, step);
  pen.save();
  pen.rotate(twist);
  drawCoat(pen, colors, drive);
  pen.restore();
  drawArms(pen, colors, twist, hands);
  drawScarfTails(pen, colors, { seconds, flies: drive, weary });
  drawHead(pen, colors, { weary, seconds, beat, lunge, wearsBraid });
}

/** One leg driven far back, the other bent under the body. */
function drawLegs(pen, drive, step) {
  const back = [[-10, -8], [-25 - 15 * drive, -13 - 4 * drive + step]];
  const front = [[-9, 8], [-19 + 2 * drive, 18 + 6 * drive - step]];
  for (const [hip, foot] of [back, front]) {
    limb(pen, [hip, foot], TROUSERS, 10);
    pen.save();
    pen.translate(...foot);
    pen.rotate(foot === back[1] ? 0.15 : 0.35);
    pen.fillStyle = LINE;
    pen.beginPath();
    pen.roundRect(-8, -5.5, 17, 11, 5);
    pen.fill();
    pen.fillStyle = '#8a5a3a';
    pen.beginPath();
    pen.roundRect(-5.5, -3.2, 12, 6.4, 3);
    pen.fill();
    pen.restore();
  }
}

/** Wide at the shoulders, narrow at the belt, with a seam down the back. */
function drawCoat(pen, { coat, coatDark }, drive) {
  const waist = -15 - 3 * drive;
  const cloth = pen.createLinearGradient(-6, -20, 4, 20);
  cloth.addColorStop(0, coat);
  cloth.addColorStop(1, coatDark);
  pen.fillStyle = cloth;
  pen.strokeStyle = LINE;
  pen.lineWidth = 2.6;
  pen.beginPath();
  pen.moveTo(waist, -9);
  pen.quadraticCurveTo(-8, -15, -4, -20);
  pen.quadraticCurveTo(5, -22, 9, -12);
  pen.lineTo(9, 12);
  pen.quadraticCurveTo(5, 22, -4, 20);
  pen.quadraticCurveTo(-8, 15, waist, 9);
  pen.quadraticCurveTo(waist - 4, 0, waist, -9);
  pen.fill();
  pen.stroke();
  pen.strokeStyle = coatDark;
  pen.lineWidth = 2;
  stroke(pen, [[waist + 2, 0], [-1, 0]]);
  stroke(pen, [[waist + 4, -9], [waist + 4, 9]]);
}

/** Shoulder, elbow, glove: the far hand low on the handle and pushing, the near one high. */
function drawArms(pen, { coat, coatDark, wool }, twist, hands) {
  const shoulder = (side) => [3 * Math.cos(twist) - side * 16 * Math.sin(twist), 3 * Math.sin(twist) + side * 16 * Math.cos(twist)];
  for (const [side, reach, color] of [[1, hands - 9, coatDark], [-1, hands, coat]]) {
    const from = shoulder(side);
    const glove = [reach, side * 1.5];
    limb(pen, [from, [(from[0] + reach) / 2, side * 13], glove], color, 7.5);
    pen.fillStyle = wool;
    pen.strokeStyle = LINE;
    pen.lineWidth = 2;
    disc(pen, ...glove, 5);
    pen.stroke();
  }
}

/** Two tails behind the neck: out on the wind when they drive, limp down the back when they are done. */
function drawScarfTails(pen, { scarf, scarfDark }, { seconds, flies, weary }) {
  const long = 20 - 3 * weary;
  for (const [tail, color] of [[1, scarfDark], [-1, scarf]]) {
    const flap = (i) => (1 + 5 * flies) * Math.sin(seconds * (3 + 7 * flies) - i * 1.2 + tail);
    const points = [[0, tail * 4], [-long * 0.5, tail * 6 + flap(1)], [-long, tail * (5 + 7 * flies) + flap(2)]];
    limb(pen, points, color, 5.5);
    pen.strokeStyle = LINE;
    pen.lineWidth = 1.6;
    const [x, y] = points[2];
    for (const fringe of [-2.5, 0, 2.5]) stroke(pen, [[x - 2, y + fringe], [x - 6, y + fringe * 1.4]]);
  }
}

function drawHead(pen, { scarf, hat, wool }, { weary, seconds, beat, lunge, wearsBraid }) {
  // A fresh head looks up along the broom; a tired one hangs over it and rolls.
  const ahead = 9 + 1.5 * Math.sin(beat) * lunge + 5 * weary;
  const roll = weary * 2.5 * Math.sin(seconds * 2.2);
  pen.save();
  pen.translate(ahead, roll);
  // The scarf's collar, between the shoulders and the hat.
  pen.strokeStyle = LINE;
  pen.lineWidth = 9;
  stroke(pen, [[-7, -8], [-10, 0], [-7, 8]]);
  pen.strokeStyle = scarf;
  pen.lineWidth = 6;
  stroke(pen, [[-7, -8], [-10, 0], [-7, 8]]);
  if (wearsBraid) {
    const swing = 3 * Math.sin(beat - 0.7) * lunge;
    limb(pen, [[-7, 5], [-15, 8 + swing], [-22, 9 + 1.6 * swing]], '#8a4a26', 5);
  }
  pen.fillStyle = weary > 0.4 ? FLUSHED : SKIN;
  pen.strokeStyle = LINE;
  pen.lineWidth = 2.2;
  pen.beginPath();
  pen.ellipse(4, 0, 9, 8.6, 0, 0, 7);
  pen.fill();
  pen.stroke();
  // Nose and eyes: eyes shut to two short strokes when tired.
  disc(pen, 13, 0, 2.4);
  pen.fillStyle = LINE;
  for (const side of [-1, 1]) {
    if (weary > 0.4) {
      pen.lineWidth = 1.8;
      stroke(pen, [[9.4, side * 2.4], [9.4, side * 5.6]]);
    } else disc(pen, 9.6, side * 3.8, 1.5);
  }
  drawHat(pen, hat, wool);
  if (weary > 0.4) drawSweat(pen, seconds);
  pen.restore();
}

/** A knitted hat pulled over the back of the head: ribs, a turned-up edge and a bobble. */
function drawHat(pen, hat, wool) {
  pen.fillStyle = hat;
  pen.strokeStyle = LINE;
  pen.lineWidth = 2.4;
  pen.beginPath();
  pen.moveTo(5, -9.5);
  pen.bezierCurveTo(-13, -14, -13, 14, 5, 9.5);
  pen.quadraticCurveTo(8, 0, 5, -9.5);
  pen.fill();
  pen.stroke();
  pen.strokeStyle = wool;
  pen.lineWidth = 3.2;
  pen.beginPath();
  pen.moveTo(4.6, -8.4);
  pen.quadraticCurveTo(7.4, 0, 4.6, 8.4);
  pen.stroke();
  pen.fillStyle = wool;
  pen.strokeStyle = LINE;
  pen.lineWidth = 1.6;
  disc(pen, -9.5, 0, 4);
  pen.stroke();
}

function drawSweat(pen, seconds) {
  pen.fillStyle = '#5fb8f0';
  pen.strokeStyle = '#ffffff';
  pen.lineWidth = 1;
  for (let i = 0; i < 4; i += 1) {
    const age = (seconds * 1.1 + i / 4) % 1;
    const side = i % 2 ? 1 : -1;
    pen.beginPath();
    pen.ellipse(6 + 6 * age, side * (9 + 9 * age), 3.2 * (1 - 0.5 * age), 2.2 * (1 - 0.5 * age), side * 0.9, 0, 7);
    pen.fill();
    pen.stroke();
  }
}

/** A limb or a tail: a dark edge with its colour inside. */
function limb(pen, points, color, wide) {
  for (const [paint, width] of [[LINE, wide + 3.6], [color, wide]]) {
    pen.strokeStyle = paint;
    pen.lineWidth = width;
    stroke(pen, points);
  }
}

function stroke(pen, points) {
  pen.beginPath();
  for (const point of points) pen.lineTo(...point);
  pen.stroke();
}

function disc(pen, x, y, radius) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, 7);
  pen.fill();
}
