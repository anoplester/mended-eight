// The people of the rink, seen from high above but leaning back a little to us, so their faces show. One set of parts makes them
// all: a face that changes with what they feel, hair, a beard or none, a hat, a coat. No two are alike.
import { ball, cloth, tone, tube } from './painted-in-warm-light.js';

const INK = '#2a1a26';
/** Half the width of a head. */
export const HEAD = 17;

/** Sweepers: yours first, then the rival's. Each pair has one of each, so they are told apart at a glance. */
export const SWEEPERS = [
  [
    { skin: '#f2bf98', hair: '#c4551f', beard: 'full', hat: 'bobble', hatColor: '#fff0d2', trim: '#d8432f', coat: '#f09a24', stripe: '#fff3d8', trousers: '#2f4672', mitten: '#d8432f', scarf: '#d8432f', freckles: true },
    { skin: '#8f5636', hair: '#2b1a1e', style: 'puffs', hat: 'headband', hatColor: '#ffb02e', trim: '#fff0d2', coat: '#1f8a88', stripe: '#ffb02e', trousers: '#5a3350', mitten: '#fff0d2', scarf: '#ffb02e' },
  ],
  [
    { skin: '#e9b08c', hair: '#c9ccd8', beard: 'moustache', hat: 'cap', hatColor: '#5a3a96', trim: '#d9c4ff', coat: '#7b48cf', stripe: '#e6d8ff', trousers: '#33374f', mitten: '#d9c4ff', scarf: '#e6d8ff' },
    { skin: '#f6cba6', hair: '#eec15a', style: 'braids', hat: 'beanie', hatColor: '#2d3378', trim: '#8fe3ec', coat: '#b59be6', stripe: '#5a2fae', trousers: '#40305e', mitten: '#2d3378', scarf: '#5a2fae' },
  ],
];

/**
 * A head round 0, 0. `mood` is 'calm', 'strain', 'joy', 'worry', 'gasp', 'hope' or 'weary'; `looks` is where the face is turned, [-1 to 1, -1 to 1].
 */
export function drawHead(pen, who, mood, looks = [0, 0.4], seconds = 0) {
  const [gx, gy] = looks;
  const [w, h] = [HEAD, HEAD * 1.08];
  drawHairBehind(pen, who, gx);
  // The far ear is hidden once the face turns away.
  for (const side of [-1, 1]) if (side * gx < 0.5) ball(pen, side * (w - 0.5) + gx * -2, 3, 3.6, 5, who.skin);
  ball(pen, 0, 0, w, h, who.skin);
  const skin = who.skin;
  const [fx, fy] = [gx * 5.5, gy * 3];
  // Cold cheeks.
  for (const side of [-1, 1]) {
    const cheek = pen.createRadialGradient(fx + side * 9, fy + 6, 0, fx + side * 9, fy + 6, 6);
    cheek.addColorStop(0, mood === 'weary' || mood === 'strain' ? 'rgba(222,62,44,.62)' : 'rgba(226,84,62,.42)');
    cheek.addColorStop(1, 'rgba(226,84,62,0)');
    pen.fillStyle = cheek;
    pen.fillRect(fx + side * 9 - 6, fy, 12, 12);
  }
  if (who.freckles) {
    pen.fillStyle = tone(skin, -0.35, 0.6);
    for (const [x, y] of [[-8, 5], [-10, 7.5], [-6.5, 8], [7, 5.5], [9.5, 7], [6, 8]]) dot(pen, fx + x, fy + y, 0.7);
  }
  drawBeard(pen, who, fx, fy);
  drawMouth(pen, who, mood, fx, fy);
  drawEyes(pen, who, mood, fx, fy, looks, seconds);
  // The nose stands out from the face, so it has a light side and a shadow under it.
  pen.fillStyle = tone(skin, -0.42, 0.5);
  oval(pen, fx * 1.35 + 1.2, fy + 5.4, 3.5, 2.6);
  ball(pen, fx * 1.35, fy + 3.8, 3.2, 3, tintOf(skin), { edge: 0 });
  drawHat(pen, who, gx);
}

const tintOf = (skin) => (skin === '#8f5636' || skin === '#7a4a30' ? '#a0603f' : '#f3a98a');

function drawEyes(pen, who, mood, fx, fy, [gx, gy], seconds) {
  const isShut = mood === 'weary' || (mood !== 'gasp' && (seconds + who.coat.length + parseInt(who.coat.slice(1, 3), 16)) % 4.7 < 0.13);
  const brow = { calm: [-7, 0], strain: [-4.6, 3.2], joy: [-9.4, -0.6], worry: [-8, -3.8], gasp: [-10.4, -1], hope: [-9, -2.6], weary: [-6, -2] }[mood];
  const tall = { gasp: 5.3, strain: 3.1, hope: 4.7, worry: 4.6 }[mood] ?? 4.1;
  for (const side of [-1, 1]) {
    // The eye on the far side of a turned face is narrower.
    const near = side * gx > 0 ? 1 - 0.34 * Math.abs(gx) : 1;
    const [x, y] = [fx + side * 6.6 * (side * gx > 0 ? 0.86 : 1), fy - 1.4];
    if (isShut || (mood === 'joy' && who.squints)) {
      pen.strokeStyle = INK;
      pen.lineWidth = 1.9;
      pen.lineCap = 'round';
      pen.beginPath();
      pen.arc(x, y + (isShut ? -1.5 : 2), 3.4, isShut ? 0.4 : Math.PI + 0.4, isShut ? Math.PI - 0.4 : -0.4);
      pen.stroke();
    } else {
      pen.fillStyle = tone(who.skin, -0.5, 0.6);
      oval(pen, x, y - 0.5, 4.5 * near, tall + 0.7);
      pen.fillStyle = '#fffdf6';
      oval(pen, x, y, 4 * near, tall);
      pen.fillStyle = INK;
      oval(pen, x + gx * 1.6, y + gy * 1.7, (mood === 'gasp' ? 1.9 : 2.5) * near, mood === 'gasp' ? 2 : 2.7);
      pen.fillStyle = '#ffffff';
      dot(pen, x + gx * 1.6 - 0.9, y + gy * 1.7 - 1, 0.9);
    }
    // Brows: the inner end down when they strain, up when they worry.
    pen.strokeStyle = tone(who.hair, -0.2);
    pen.lineWidth = 2.6;
    pen.lineCap = 'round';
    pen.beginPath();
    pen.moveTo(x - side * 3.4, y + brow[0] + brow[1]);
    pen.quadraticCurveTo(x, y + brow[0] - 1.6 + brow[1] * 0.2, x + side * 4, y + brow[0] - brow[1] * 0.4);
    pen.stroke();
  }
  if (!who.glasses) return;
  pen.strokeStyle = tone('#6d4a35', -0.2);
  pen.lineWidth = 1.7;
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.ellipse(fx + side * 6.6, fy - 1, 5.8, 6, 0, 0, 7);
    pen.stroke();
  }
}

function drawMouth(pen, who, mood, fx, fy) {
  const [x, y] = [fx * 1.1, fy + 10.4];
  pen.lineCap = 'round';
  if (mood === 'joy' || mood === 'gasp') {
    pen.fillStyle = '#6b1d26';
    pen.beginPath();
    if (mood === 'gasp') pen.ellipse(x, y + 1, 3.4, 4.6, 0, 0, 7);
    else {
      pen.moveTo(x - 7, y - 2.6);
      pen.quadraticCurveTo(x, y - 1, x + 7, y - 2.6);
      pen.quadraticCurveTo(x + 4.6, y + 6, x, y + 6);
      pen.quadraticCurveTo(x - 4.6, y + 6, x - 7, y - 2.6);
    }
    pen.fill();
    pen.fillStyle = mood === 'joy' ? '#fffaf0' : '#d8655c';
    if (mood === 'joy') {
      pen.beginPath();
      pen.moveTo(x - 6, y - 2.2);
      pen.quadraticCurveTo(x, y - 0.8, x + 6, y - 2.2);
      pen.quadraticCurveTo(x, y + 2.4, x - 6, y - 2.2);
      pen.fill();
    } else oval(pen, x, y + 3.4, 2.2, 1.5);
    return;
  }
  if (mood === 'strain') {
    // Teeth together.
    pen.fillStyle = '#6b1d26';
    box(pen, x - 5.8, y - 2.8, 11.6, 6, 2.6);
    pen.fillStyle = '#fffaf0';
    box(pen, x - 4.7, y - 1.9, 9.4, 4.2, 1.6);
    pen.fillStyle = 'rgba(107,29,38,.6)';
    for (const at of [-2.4, 0, 2.4]) pen.fillRect(x + at - 0.35, y - 1.9, 0.7, 4.2);
    pen.fillRect(x - 4.7, y - 0.1, 9.4, 0.6);
    return;
  }
  pen.strokeStyle = tone(who.skin, -0.66);
  pen.lineWidth = 2.1;
  pen.beginPath();
  if (mood === 'worry') {
    pen.moveTo(x - 5, y + 2.6);
    pen.quadraticCurveTo(x - 2, y - 2.6, x, y);
    pen.quadraticCurveTo(x + 2.4, y - 2, x + 5, y + 2.4);
  } else if (mood === 'hope') pen.ellipse(x, y + 0.4, 2.4, 2.8, 0, 0, 7);
  else if (mood === 'weary') pen.ellipse(x, y + 0.6, 3.4, 2.4, 0, 0, 7);
  else {
    pen.moveTo(x - 4.4, y - 0.6);
    pen.quadraticCurveTo(x, y + 2.4, x + 4.4, y - 0.8);
  }
  if (mood === 'hope' || mood === 'weary') {
    pen.fillStyle = '#6b1d26';
    pen.fill();
  } else pen.stroke();
}

function drawBeard(pen, { beard, hair }, fx, fy) {
  if (!beard) return;
  if (beard === 'full') {
    pen.beginPath();
    pen.moveTo(-HEAD + 0.6, 1);
    pen.quadraticCurveTo(-HEAD * 0.5 + fx * 0.6, 7 + fy, fx - 5, fy + 6.4);
    pen.quadraticCurveTo(fx, fy + 4.4, fx + 5, fy + 6.4);
    pen.quadraticCurveTo(HEAD * 0.5 + fx * 0.6, 7 + fy, HEAD - 0.6, 1);
    pen.quadraticCurveTo(HEAD + 0.5, 18, 8 + fx * 0.6, 23);
    pen.quadraticCurveTo(fx * 0.7, 28, -8 + fx * 0.5, 23);
    pen.quadraticCurveTo(-HEAD - 0.5, 18, -HEAD + 0.6, 1);
    cloth(pen, hair, [-HEAD, 2, 2 * HEAD, 24]);
    pen.strokeStyle = tone(hair, 0.4, 0.55);
    pen.lineWidth = 1.2;
    for (const at of [-10, -5, 1, 7]) line(pen, at + fx * 0.6, 15 + (Math.abs(at) < 6 ? 3 : 0), at * 0.8 + fx * 0.6, 20 + (Math.abs(at) < 6 ? 3 : 0));
    return;
  }
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.moveTo(fx, fy + 6);
    pen.quadraticCurveTo(fx + side * 6, fy + 4.6, fx + side * 11, fy + 10.5);
    pen.quadraticCurveTo(fx + side * 5, fy + 11.5, fx, fy + 8.8);
    cloth(pen, hair, [fx - 11, fy + 4, 22, 8], { edge: 0.35 });
  }
}

function drawHairBehind(pen, { hair, style }, gx) {
  if (style === 'puffs') for (const side of [-1, 1]) {
    ball(pen, side * 17 - gx * 2, -9, 10.5, 10.5, hair);
    pen.fillStyle = tone(hair, 0.3, 0.5);
    for (let i = 0; i < 7; i += 1) dot(pen, side * 17 - gx * 2 - 3 + 5 * Math.cos(i * 2.4), -12 + 5 * Math.sin(i * 1.7), 1.2);
  } else if (style === 'braids') for (const side of [-1, 1]) for (const [i, [x, y]] of [[18, 8], [19.5, 15], [19, 22], [17.5, 28]].entries()) ball(pen, side * x - gx * 3, y, 4.6 - i * 0.4, 4.6, hair, { edge: 0.4 });
  else if (style === 'long') {
    pen.beginPath();
    pen.roundRect(-HEAD - 3, -8, 2 * HEAD + 6, 33, 12);
    cloth(pen, hair, [-HEAD - 3, -8, 2 * HEAD + 6, 33]);
  } else if (style === 'curls') for (let i = 0; i < 9; i += 1) ball(pen, 19 * Math.cos(-0.5 + (i * (Math.PI + 1)) / 8), 2 + 17 * Math.sin(-0.5 + (i * (Math.PI + 1)) / 8) * (i % 8 ? 0.7 : 1), 6, 6, hair, { edge: 0.3 });
}

/** The hat covers the top of the head: from up here there is more of it than of the forehead. */
function drawHat(pen, { hat, hatColor, trim, hair }, gx) {
  const shadow = (y) => {
    pen.fillStyle = 'rgba(60,20,40,.24)';
    pen.beginPath();
    pen.ellipse(gx, y, HEAD - 1, 5, 0, 0, Math.PI);
    pen.fill();
  };
  const dome = (color, top, foot = -5, wide = HEAD + 1.5) => {
    pen.beginPath();
    pen.moveTo(-wide, foot);
    pen.bezierCurveTo(-wide - 1, top - 3, wide + 1, top - 3, wide, foot);
    pen.quadraticCurveTo(0, foot + 5, -wide, foot);
    cloth(pen, color, [-wide, top, 2 * wide, foot - top + 3]);
  };
  const band = (color, y, deep) => {
    pen.beginPath();
    pen.moveTo(-HEAD - 2.2, y);
    pen.quadraticCurveTo(0, y + 5.5, HEAD + 2.2, y);
    pen.lineTo(HEAD + 1.8, y - deep);
    pen.quadraticCurveTo(0, y - deep + 5, -HEAD - 1.8, y - deep);
    pen.closePath();
    cloth(pen, color, [-HEAD - 2, y - deep, 2 * HEAD + 4, deep + 5]);
  };
  if (hat === 'headband' || hat === 'none') {
    dome(hair, -25, hat === 'none' ? -8 : -6);
    pen.strokeStyle = tone(hair, 0.35, 0.5);
    pen.lineWidth = 1.5;
    for (const at of [-9, -3, 4]) {
      pen.beginPath();
      pen.moveTo(at, -10);
      pen.quadraticCurveTo(at - 1, -17, at + 3, -20);
      pen.stroke();
    }
    if (hat === 'headband') band(hatColor, -5, 7);
    return;
  }
  shadow(hat === 'cap' ? -9 : -3);
  if (hat === 'bobble' || hat === 'beanie') {
    dome(hatColor, hat === 'bobble' ? -28 : -26);
    pen.strokeStyle = tone(hatColor, -0.3, 0.5);
    pen.lineWidth = 1.3;
    for (const at of [-10, -5, 0, 5, 10]) {
      pen.beginPath();
      pen.moveTo(at * 1.25, -8);
      pen.quadraticCurveTo(at * 1.2, -18, at * 0.5, -23);
      pen.stroke();
    }
    band(trim, -4, 7);
    if (hat === 'bobble') ball(pen, gx * -2, -29, 6.4, 6, trim);
  } else if (hat === 'fur') {
    dome(hatColor, -25, -7);
    for (let i = 0; i <= 8; i += 1) ball(pen, -18 + i * 4.5, -6 + 3.4 * Math.sin((i / 8) * Math.PI), 5, 5.4, trim, { edge: 0.18 });
    for (const side of [-1, 1]) ball(pen, side * 17, 3, 5, 8, trim, { edge: 0.25 });
  } else if (hat === 'cap') {
    dome(hatColor, -25, -10, HEAD + 2);
    pen.strokeStyle = tone(hatColor, -0.35, 0.5);
    pen.lineWidth = 1.2;
    line(pen, 0, -21, gx * 4, -4);
    pen.beginPath();
    pen.moveTo(-15 + gx * 4, -11);
    pen.quadraticCurveTo(gx * 6, -4, 15 + gx * 4, -11);
    pen.quadraticCurveTo(gx * 4, -13, -15 + gx * 4, -11);
    cloth(pen, trim === '#d9c4ff' ? hatColor : trim, [-15, -13, 30, 7]);
  } else if (hat === 'headscarf') {
    pen.beginPath();
    pen.moveTo(-HEAD - 2, 12);
    pen.bezierCurveTo(-HEAD - 6, -34, HEAD + 6, -34, HEAD + 2, 12);
    pen.quadraticCurveTo(HEAD - 1, -7, 0, -9);
    pen.quadraticCurveTo(-HEAD + 1, -7, -HEAD - 2, 12);
    cloth(pen, hatColor, [-HEAD - 3, -27, 2 * HEAD + 6, 40]);
    pen.fillStyle = trim;
    for (const [x, y] of [[-10, -14], [0, -18], [10, -14], [-15, -4], [15, -4], [-4, -12], [5, -12]]) dot(pen, x, y, 1.6);
  }
}

/** A pair of eyes is not enough: this is the coat from the shoulders down to `foot`, `half` as wide as the shoulders. */
export function drawCoat(pen, { coat, stripe, scarf }, [x, y], [hx, hy], half = 22) {
  pen.beginPath();
  pen.moveTo(x - half * 0.62, y - 8);
  pen.quadraticCurveTo(x - half - 2, y - 5, x - half, y + 7);
  pen.quadraticCurveTo(hx - half * 0.72, (y + hy) / 2, hx - half * 0.72, hy + 6);
  pen.quadraticCurveTo(hx, hy + 13, hx + half * 0.72, hy + 6);
  pen.quadraticCurveTo(hx + half * 0.72, (y + hy) / 2, x + half, y + 7);
  pen.quadraticCurveTo(x + half + 2, y - 5, x + half * 0.62, y - 8);
  pen.quadraticCurveTo(x, y - 12, x - half * 0.62, y - 8);
  cloth(pen, coat, [Math.min(x, hx) - half, y - 10, 2 * half + Math.abs(x - hx), hy - y + 22]);
  // A broad stripe round the chest, and the hem in shade.
  pen.save();
  pen.clip();
  tube(pen, [[(x + hx) / 2 - half * 1.1, (y + hy) / 2 + 3], [(x + hx) / 2, (y + hy) / 2 + 8], [(x + hx) / 2 + half * 1.1, (y + hy) / 2 + 3]], stripe, 6);
  pen.restore();
  if (scarf) tube(pen, [[x - 11, y - 9], [x, y - 3.5], [x + 11, y - 9]], scarf, 7.5);
}

/** A mitten. */
export const drawMitten = (pen, x, y, color, size = 5.6) => ball(pen, x, y, size, size, color);

function dot(pen, x, y, radius) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, 7);
  pen.fill();
}

function oval(pen, x, y, wide, tall) {
  pen.beginPath();
  pen.ellipse(x, y, wide, tall, 0, 0, 7);
  pen.fill();
}

function box(pen, x, y, wide, tall, round) {
  pen.beginPath();
  pen.roundRect(x, y, wide, tall, round);
  pen.fill();
}

function line(pen, x0, y0, x1, y1) {
  pen.beginPath();
  pen.moveTo(x0, y0);
  pen.lineTo(x1, y1);
  pen.stroke();
}
