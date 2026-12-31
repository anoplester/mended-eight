// The board on the far wall between matches: the next club with its crest and a few words on how it plays, and the
// winter as one thin row of crests, each match won, lost, next or to come.
import { MATCHES_IN_A_WINTER, clubFor, isWinterOver } from '../club/twelve-matches-with-the-same-eight-stones.js';
import { COLORS, sign, sizeToFit, write } from './where-things-go-on-screen.js';
import { drawCrest } from './crests-of-the-eight-clubs.js';

const BOARD = { x: 118, y: 2, width: 1156, height: 84 };
const TILE = { x: 566, y: 10, width: 54, height: 66, step: 58.4 };
const LOOKS = {
  won: { back: '#237a4b', edge: '#7fe0a0', mark: 'W' },
  lost: { back: '#8f2f2b', edge: '#ff8f78', mark: 'L' },
  next: { back: COLORS.warm, edge: '#ffffff', mark: '' },
  'to come': { back: '#3a3350', edge: '#574c74', mark: '' },
};

/** Match by match: the club and how it stands. Matches played keep the club they were really played against. */
export function fixturesOf(winter) {
  return Array.from({ length: MATCHES_IN_A_WINTER }, (_, i) => {
    const result = winter.results[i];
    return { club: result?.rival ?? clubFor(i).name, state: result ? (result.won ? 'won' : 'lost') : i === winter.played ? 'next' : 'to come' };
  });
}

export function drawFixtures(pen, winter) {
  sign(pen, BOARD, { snow: false });
  if (isWinterOver(winter)) write(pen, 'THE WINTER', BOARD.x + 24, BOARD.y + 56, { size: 40, weight: 900, color: COLORS.warm });
  else {
    const club = clubFor(winter.played);
    drawCrest(pen, club.name, BOARD.x + 42, BOARD.y + 42, 70);
    write(pen, club.name.toUpperCase(), BOARD.x + 84, BOARD.y + 38, { size: 30, weight: 900, color: COLORS.warm });
    write(pen, club.brief, BOARD.x + 84, BOARD.y + 68, { size: sizeToFit(pen, club.brief, 356, 25), weight: 700 });
  }
  fixturesOf(winter).forEach(({ club, state }, i) => drawFixture(pen, TILE.x + i * TILE.step, club, LOOKS[state]));
}

function drawFixture(pen, x, club, { back, edge, mark }) {
  pen.fillStyle = edge;
  pen.beginPath();
  pen.roundRect(x, TILE.y, TILE.width, TILE.height, 6);
  pen.fill();
  pen.fillStyle = back;
  pen.beginPath();
  pen.roundRect(x + 3, TILE.y + 3, TILE.width - 6, TILE.height - 6, 4);
  pen.fill();
  drawCrest(pen, club, x + TILE.width / 2, TILE.y + (mark ? 23 : 33), mark ? 38 : 52);
  if (mark) write(pen, mark, x + TILE.width / 2, TILE.y + 61, { size: 21, weight: 900, align: 'center', color: '#ffffff' });
}
