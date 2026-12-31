// Opens the winter kept in this browser, or a new one, and runs the frames: a match, then the bills, then the
// next match, twelve times. A single long match can be played beside it. Everything else has its own file.
import { luckFromSeed } from './luck/same-seed-same-luck.js';
import { MATCHES_IN_A_WINTER, bookMatch, clubFor, endsOfMatch, isWinterOver, nextMatch, payBills, startWinter } from './club/twelve-matches-with-the-same-eight-stones.js';
import { oneLongMatch } from './club/one-match-of-eight-ends.js';
import { keepWinter, keptWinter } from './club/winter-is-kept-in-this-browser.js';
import { passTime, startPlaying } from './turns/you-and-the-rival-take-turns.js';
import { drawMatch } from './screen/draw-the-match.js';
import { listenForThrows } from './screen/pull-back-to-throw.js';
import { drawBetweenMatches } from './screen/three-bills-and-one-small-purse.js';
import { listenForBills } from './screen/pick-which-bills-to-pay.js';
import { PICTURE } from './screen/where-things-go-on-screen.js';
import { drawSpeaker, listenForTheSpeaker } from './screen/speaker-in-the-corner.js';
import { drawLongMatchSign, isSignOut, listenForTheLongMatch } from './screen/eight-ends-sign-in-the-corner.js';
import { openTheSound } from './sound/m-turns-the-sound-off.js';

const LONGEST_FRAME_SECONDS = 0.1;
const canvas = document.getElementById('rink');
const pen = canvas.getContext('2d');
// A page address ending in ?seed=5 plays that winter from its start, and leaves the kept one alone.
const givenSeed = Number(new URLSearchParams(location.search).get('seed')) || null;

// For the look trial only: ?pieces=none plays by good-12's rules, where a hard hit leaves nothing on the ice.
const leavesPieces = new URLSearchParams(location.search).get('pieces') !== 'none';

/** One of these two is on screen; the other is null. */
let game = null;
let page = null;
let winter = null;
/** What waits in the winter while a single long match is played, or null. */
let waiting = null;
let last = performance.now();

/** The match, or the page between matches, now on screen: for the scripts that play and photograph the real page. */
export const running = () => game;
export const between = () => page;

const newSeed = () => Math.floor(Math.random() * 2 ** 31);

/** Show whatever comes next in this winter. */
export function openWinter(next) {
  winter = next;
  if (givenSeed === null) keepWinter(winter);
  const isBetween = winter.billsWait || isWinterOver(winter);
  page = isBetween ? { winter, choice: { regrind: [], flood: false, rest: false }, clock: 0, asksAgain: false, pointedAt: null, changedAt: {} } : null;
  game = isBetween ? null : startMatchOf(winter);
}

function startMatchOf(it) {
  const club = clubFor(it.played);
  const ends = endsOfMatch(it.played);
  const isLast = it.played + 1 === MATCHES_IN_A_WINTER;
  const whichMatch = isLast ? `THE FINAL, ${ends} ENDS` : `MATCH ${it.played + 1} OF ${MATCHES_IN_A_WINTER}${ends > endsOfMatch(0) ? `, ${ends} ENDS` : ''}`;
  return startPlaying({
    ...nextMatch(it),
    leavesPieces,
    luck: luckFromSeed(it.seed + it.played * 7919),
    opening: { headline: `${whichMatch}: ${club.name.toUpperCase()}`, below: club.line },
    onward: isLast ? 'END OF WINTER' : 'PAY THE BILLS',
  });
}

/** Set the winter aside for one long match, or take it up again just where it was. Nothing here is kept in the browser. */
function changeToLongMatch() {
  if (waiting !== null) {
    ({ game, page } = waiting);
    waiting = null;
    return;
  }
  waiting = { game, page };
  const seed = givenSeed ?? newSeed();
  const { line, ...setup } = oneLongMatch(seed);
  page = null;
  game = startPlaying({ ...setup, leavesPieces, luck: luckFromSeed(seed), opening: { headline: `ONE MATCH OF ${setup.endsToPlay} ENDS: ${setup.rivalName.toUpperCase()}`, below: line }, onward: 'TO THE WINTER', fillsThePurse: false });
}

function closeMatch() {
  if (waiting !== null) return changeToLongMatch();
  const plans = game.grades.map(({ plan, made }, i) => ({ plan, made, hasHammer: game.match.ends[i].hammer === 0 }));
  openWinter(bookMatch(winter, game.match, plans));
}

const sound = openTheSound();
listenForTheSpeaker(canvas, sound.toggle);
listenForTheLongMatch(canvas, () => game, changeToLongMatch);
listenForBills(canvas, () => page, { goOn: () => openWinter(payBills(winter, page.choice)), restart: () => openWinter(startWinter(newSeed())) });
const hands = listenForThrows(canvas, () => game, closeMatch);

function fitTheWindow() {
  const scale = Math.min(innerWidth / PICTURE.width, innerHeight / PICTURE.height);
  const sharp = Math.min(2, scale * devicePixelRatio);
  canvas.style.width = `${PICTURE.width * scale}px`;
  canvas.style.height = `${PICTURE.height * scale}px`;
  canvas.width = Math.round(PICTURE.width * sharp);
  canvas.height = Math.round(PICTURE.height * sharp);
}

function frame(now) {
  const seconds = Math.min(LONGEST_FRAME_SECONDS, Math.max(0, now - last) / 1000);
  last = now;
  pen.setTransform(canvas.width / PICTURE.width, 0, 0, canvas.height / PICTURE.height, 0, 0);
  if (game) {
    passTime(game, seconds, hands.isSweeping());
    drawMatch(pen, game);
  } else {
    page.clock += seconds;
    drawBetweenMatches(pen, page);
  }
  sound.hear(game);
  // M works all the time; the sign steps aside while a stone runs.
  if (game?.phase !== 'slide') drawSpeaker(pen, sound.isMuted());
  if (isSignOut(game)) drawLongMatchSign(pen, waiting !== null);
  requestAnimationFrame(frame);
}

addEventListener('resize', fitTheWindow);
fitTheWindow();
openWinter((givenSeed === null ? keptWinter() : null) ?? startWinter(givenSeed ?? newSeed()));
requestAnimationFrame(frame);
