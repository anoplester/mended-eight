// A crest for each of the eight clubs: a shield in the club's own colour with one plain sign on it, so a club is
// known at a glance and before its name is read. Drawn in a box 100 wide and 116 high, then scaled.
const DARK = '#1d1524';
const PALE = '#fff6e0';

const CRESTS = {
  'Tannery Row': { color: '#74403a', sign: drawHide },
  'Lantern Steps': { color: '#8fbf3f', sign: drawLantern },
  'Old Ferry': { color: '#2b7cc9', sign: drawAnchor },
  'Bell Tower': { color: '#7d4fd0', sign: drawBell },
  'Copper Yard': { color: '#1f9d84', sign: drawAnvil },
  'Bakers Arch': { color: '#e79ab8', sign: drawLoaf },
  'Chapel Stairs': { color: '#cf2f4e', sign: drawChapel },
  'Fox Alley': { color: '#4a5578', sign: drawFox },
};

export const crestColor = (name) => CRESTS[name].color;
export const hasCrest = (name) => name in CRESTS;

/** `x`, `y` is the middle of the shield, `height` its height in pixels. */
export function drawCrest(pen, name, x, y, height) {
  const { color, sign } = CRESTS[name];
  pen.save();
  pen.translate(x, y);
  pen.scale(height / 116, height / 116);
  shield(pen, 54, 62);
  pen.fillStyle = DARK;
  pen.fill();
  shield(pen, 48, 56);
  pen.fillStyle = PALE;
  pen.fill();
  shield(pen, 43, 51);
  pen.fillStyle = color;
  pen.fill();
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  sign(pen);
  pen.restore();
}

function shield(pen, wide, high) {
  pen.beginPath();
  pen.moveTo(-wide, -high * 0.86);
  pen.quadraticCurveTo(-wide * 0.4, -high * 0.84, 0, -high);
  pen.quadraticCurveTo(wide * 0.4, -high * 0.84, wide, -high * 0.86);
  pen.lineTo(wide, high * 0.08);
  pen.quadraticCurveTo(wide * 0.9, high * 0.66, 0, high);
  pen.quadraticCurveTo(-wide * 0.9, high * 0.66, -wide, high * 0.08);
  pen.closePath();
}

function shape(pen, color, points) {
  pen.fillStyle = color;
  pen.beginPath();
  for (const point of points) point.length === 4 ? pen.quadraticCurveTo(...point) : pen.lineTo(...point);
  pen.closePath();
  pen.fill();
}

function stroke(pen, color, wide, points) {
  pen.strokeStyle = color;
  pen.lineWidth = wide;
  pen.beginPath();
  for (const point of points) point.length === 4 ? pen.quadraticCurveTo(...point) : pen.lineTo(...point);
  pen.stroke();
}

function disc(pen, color, x, y, radius) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.arc(x, y, radius, 0, 7);
  pen.fill();
}

/** A hide pegged out to dry. */
function drawHide(pen) {
  shape(pen, PALE, [[-8, -34], [0, -28, 8, -34], [14, -22], [32, -30], [30, -14, 19, -6], [18, 8, 30, 20], [16, 20], [8, 34, 0, 36], [-8, 34, -16, 20], [-30, 20], [-18, 8, -19, -6], [-30, -14, -32, -30], [-14, -22]]);
  stroke(pen, '#74403a', 5, [[0, -18], [0, 22]]);
}

function drawLantern(pen) {
  stroke(pen, DARK, 5, [[-14, -24], [0, -48, 14, -24]]);
  shape(pen, DARK, [[-21, -22], [21, -22], [16, -31], [-16, -31]]);
  shape(pen, DARK, [[-21, 26], [21, 26], [21, 34], [-21, 34]]);
  shape(pen, PALE, [[-16, -22], [16, -22], [19, 26], [-19, 26]]);
  shape(pen, '#e2483d', [[0, -14], [16, 6, 0, 20], [-16, 6, 0, -14]]);
  for (const side of [-1, 1]) stroke(pen, DARK, 5, [[side * 17, -22], [side * 19, 28]]);
}

function drawAnchor(pen) {
  stroke(pen, PALE, 8, [[0, -20], [0, 32]]);
  stroke(pen, PALE, 8, [[-16, -8], [16, -8]]);
  stroke(pen, PALE, 8, [[-28, 10], [-24, 32, 0, 34], [24, 32, 28, 10]]);
  pen.strokeStyle = PALE;
  pen.lineWidth = 7;
  pen.beginPath();
  pen.arc(0, -29, 8, 0, 7);
  pen.stroke();
}

function drawBell(pen) {
  disc(pen, '#ffe27a', 0, -30, 7);
  shape(pen, '#ffe27a', [[-30, 22], [-20, 12, -19, -6], [-16, -28, 0, -29], [16, -28, 19, -6], [20, 12, 30, 22]]);
  disc(pen, PALE, 0, 29, 8);
}

/** An anvil under a hammer's spark. */
function drawAnvil(pen) {
  shape(pen, DARK, [[-34, -8], [30, -8], [30, 4], [12, 8, 10, 18], [22, 24], [22, 32], [-20, 32], [-20, 24], [-8, 18], [-10, 8, -34, -8]]);
  for (const [x, y] of [[-18, -32], [0, -40], [18, -32]]) stroke(pen, '#ffe9a0', 6, [[x * 0.5, -18], [x, y]]);
}

function drawLoaf(pen) {
  shape(pen, '#b4682a', [[-33, 20], [-36, -20, 0, -22], [36, -20, 33, 20], [0, 28, -33, 20]]);
  for (const x of [-16, 0, 16]) stroke(pen, '#ffe3a6', 6, [[x - 5, 8], [x + 5, -10]]);
}

/** A chapel door at the top of its stairs. */
function drawChapel(pen) {
  shape(pen, PALE, [[-17, 12], [-17, -14], [-15, -32, 0, -42], [15, -32, 17, -14], [17, 12]]);
  shape(pen, DARK, [[-8, 12], [-8, -8], [0, -22, 8, -8], [8, 12]]);
  shape(pen, PALE, [[-24, 15], [24, 15], [24, 23], [-24, 23]]);
  shape(pen, PALE, [[-30, 26], [30, 26], [28, 34], [-28, 34]]);
}

function drawFox(pen) {
  shape(pen, PALE, [[-36, -34], [-14, -20], [14, -20], [36, -34], [32, 4], [0, 38], [-32, 4]]);
  shape(pen, '#2c3350', [[-31, -26], [-13, -14], [0, 10], [13, -14], [31, -26], [27, 0], [14, 4], [0, 28], [-14, 4], [-27, 0]]);
  for (const side of [-1, 1]) disc(pen, PALE, side * 13, -4, 4.5);
  disc(pen, DARK, 0, 31, 6);
}
