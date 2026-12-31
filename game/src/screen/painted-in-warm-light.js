// One warm light, low in the upper left, falls on everything: stones, people, boards, broken granite and the roof. These few
// brushes put it there. A shape is lighter and warmer towards the light, darker and bluer away from it, with a soft edge in its
// own colour instead of a black line.
const TOWARDS_THE_LIGHT = [255, 240, 205];
const AWAY_FROM_IT = [30, 20, 66];
const toned = new Map();

/** `color` (#rrggbb) by `share` towards the light (above 0) or into the shade (below 0). */
export function tone(color, share, alpha = 1) {
  const key = `${color}${share}/${alpha}`;
  if (toned.has(key)) return toned.get(key);
  const to = share > 0 ? TOWARDS_THE_LIGHT : AWAY_FROM_IT;
  const parts = [1, 3, 5].map((at, i) => {
    const part = parseInt(color.slice(at, at + 2), 16);
    return Math.round(part + (to[i] - part) * Math.abs(share));
  });
  const made = `rgba(${parts.join(',')},${alpha})`;
  toned.set(key, made);
  return made;
}

/** A round thing: lit at its upper left, in shade at its lower right, with a little light thrown back from the snow along that edge. */
export function ball(pen, x, y, wide, tall, color, { edge = 0.55 } = {}) {
  const reach = Math.max(wide, tall);
  const light = pen.createRadialGradient(x - wide * 0.38, y - tall * 0.42, reach * 0.06, x - wide * 0.1, y - tall * 0.1, reach * 1.22);
  light.addColorStop(0, tone(color, 0.5));
  light.addColorStop(0.38, tone(color, 0.06));
  light.addColorStop(0.78, tone(color, -0.34));
  light.addColorStop(1, tone(color, -0.5));
  pen.fillStyle = light;
  pen.beginPath();
  pen.ellipse(x, y, wide, tall, 0, 0, 7);
  pen.fill();
  if (edge > 0) softEdge(pen, color, edge);
}

/** The path just drawn, filled as cloth or wood in the light. `box` is [x, y, width, height] round it. */
export function cloth(pen, color, [x, y, wide, tall], { edge = 0.55 } = {}) {
  const light = pen.createLinearGradient(x + wide * 0.1, y, x + wide * 0.85, y + tall);
  light.addColorStop(0, tone(color, 0.34));
  light.addColorStop(0.42, tone(color, 0));
  light.addColorStop(1, tone(color, -0.46));
  pen.fillStyle = light;
  pen.fill();
  if (edge > 0) softEdge(pen, color, edge);
}

function softEdge(pen, color, strength) {
  pen.strokeStyle = tone(color, -0.66, strength);
  pen.lineWidth = 1.3;
  pen.stroke();
}

/** An arm, a leg, a tail or a pole through `points`: round, with the light along its upper side. */
export function tube(pen, points, color, wide) {
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  for (const [paint, width, off] of [[tone(color, -0.6), wide + 1.6, 0.4], [tone(color, -0.16), wide, 0], [tone(color, 0.2), wide * 0.5, -wide * 0.17]]) {
    pen.strokeStyle = paint;
    pen.lineWidth = width;
    pen.beginPath();
    for (const [x, y] of points) pen.lineTo(x + off, y + off);
    pen.stroke();
  }
}

const rounds = new Map();
/** A soft round spot of these `colors` ([share of the way out, color]), painted once under `name` and kept: many are laid down in every frame. */
export function softRound(name, from, colors) {
  if (rounds.has(name)) return rounds.get(name);
  const canvas = new OffscreenCanvas(128, 128);
  const pen = canvas.getContext('2d');
  const spot = pen.createRadialGradient(64, 64, from * 64, 64, 64, 64);
  for (const [at, color] of colors) spot.addColorStop(at, color);
  pen.fillStyle = spot;
  pen.fillRect(0, 0, 128, 128);
  rounds.set(name, canvas);
  return canvas;
}

/** A soft shadow on the ice or the snow, away from the light. */
export function softShadow(pen, x, y, wide, tall, dark = 0.4) {
  const before = pen.globalAlpha;
  pen.globalAlpha = before * dark;
  pen.drawImage(softRound('shadow', 0.25, [[0, 'rgb(30,26,84)'], [0.55, 'rgba(30,26,84,.55)'], [1, 'rgba(30,26,84,0)']]), x - wide, y - tall, 2 * wide, 2 * tall);
  pen.globalAlpha = before;
}
