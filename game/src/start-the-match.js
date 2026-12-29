// Starts a match and runs the frames. Everything else has its own file.
import { luckFromSeed } from './luck/same-seed-same-luck.js';
import { passTime, startPlaying } from './turns/you-and-the-rival-take-turns.js';
import { drawMatch } from './screen/draw-the-match.js';
import { listenForThrows } from './screen/pull-back-to-throw.js';
import { PICTURE } from './screen/where-things-go-on-screen.js';

const LONGEST_FRAME_SECONDS = 0.1;
const canvas = document.getElementById('rink');
const pen = canvas.getContext('2d');

let matches = 0;
let game = newMatch();
let last = performance.now();

/** The match on screen now, for the scripts that play and photograph the real page. */
export const running = () => game;

const hands = listenForThrows(canvas, () => game, () => (game = newMatch()));

/** You have the first hammer, then it takes turns. */
function newMatch() {
  matches += 1;
  // A page address ending in ?seed=5 plays that match again.
  const seed = Number(new URLSearchParams(location.search).get('seed')) || Math.floor(Math.random() * 2 ** 31);
  return startPlaying({ hammer: (matches + 1) % 2, luck: luckFromSeed(seed) });
}

function fitTheWindow() {
  const scale = Math.min(innerWidth / PICTURE.width, innerHeight / PICTURE.height);
  const sharp = Math.min(2, scale * devicePixelRatio);
  canvas.style.width = `${PICTURE.width * scale}px`;
  canvas.style.height = `${PICTURE.height * scale}px`;
  canvas.width = Math.round(PICTURE.width * sharp);
  canvas.height = Math.round(PICTURE.height * sharp);
}

function frame(now) {
  passTime(game, Math.min(LONGEST_FRAME_SECONDS, Math.max(0, now - last) / 1000), hands.isSweeping());
  last = now;
  pen.setTransform(canvas.width / PICTURE.width, 0, 0, canvas.height / PICTURE.height, 0, 0);
  drawMatch(pen, game);
  requestAnimationFrame(frame);
}

addEventListener('resize', fitTheWindow);
fitTheWindow();
requestAnimationFrame(frame);
