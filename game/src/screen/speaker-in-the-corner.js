// A small speaker in the top left corner: M, or a click on it, turns the sound off and on.
import { COLORS, PICTURE, write } from './where-things-go-on-screen.js';

export const speakerButton = { x: 4, y: 0, width: 76, height: 27 };

export function drawSpeaker(pen, isMuted) {
  pen.fillStyle = isMuted ? '#8f86a5' : COLORS.warm;
  pen.beginPath();
  for (const [x, y] of [[12, 10], [17, 10], [24, 4], [24, 23], [17, 17], [12, 17]]) pen.lineTo(x, y);
  pen.fill();
  pen.strokeStyle = pen.fillStyle;
  pen.lineWidth = 2.4;
  pen.lineCap = 'round';
  pen.beginPath();
  if (isMuted) {
    pen.moveTo(29, 9);
    pen.lineTo(38, 18);
    pen.moveTo(38, 9);
    pen.lineTo(29, 18);
  } else {
    pen.arc(25, 13.5, 6, -0.8, 0.8);
    pen.moveTo(25 + 11 * Math.cos(-0.8), 13.5 + 11 * Math.sin(-0.8));
    pen.arc(25, 13.5, 11, -0.8, 0.8);
  }
  pen.stroke();
  write(pen, 'M', 46, 21, { size: 19, weight: 900, color: isMuted ? '#8f86a5' : COLORS.warm });
}

/** Clicks on the speaker reach nothing else. */
export function listenForTheSpeaker(canvas, toggle) {
  canvas.addEventListener('pointerdown', (event) => {
    const box = canvas.getBoundingClientRect();
    const [x, y] = [((event.clientX - box.left) * PICTURE.width) / box.width, ((event.clientY - box.top) * PICTURE.height) / box.height];
    if (x > speakerButton.x + speakerButton.width || y > speakerButton.height) return;
    event.stopImmediatePropagation();
    toggle();
  });
}
