// The winter's fixture list along the bottom of the bills screen: twelve matches, each with its club's crest, won,
// lost, next or to come, and above them the next club, larger, with the one line on how it plays.
import { MATCHES_IN_A_WINTER, clubFor, isWinterOver } from '../club/twelve-matches-with-the-same-eight-stones.js';
import { COLORS, sign, sizeToFit, write } from './where-things-go-on-screen.js';
import { crestColor, drawCrest } from './crests-of-the-eight-clubs.js';

export const FIXTURES = { x: 14, y: 578, width: 1252, height: 214 };
const TILE = { y: FIXTURES.y + 102, width: 98, height: 100, step: 102.4 };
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
  sign(pen, FIXTURES);
  if (isWinterOver(winter)) write(pen, 'THE WINTER, MATCH BY MATCH', 32, FIXTURES.y + 66, { size: 38, weight: 900, color: COLORS.warm });
  else {
    const club = clubFor(winter.played);
    drawCrest(pen, club.name, 66, FIXTURES.y + 54, 86);
    write(pen, club.name.toUpperCase(), 122, FIXTURES.y + 48, { size: 38, weight: 900, color: COLORS.warm });
    write(pen, club.line, 122, FIXTURES.y + 84, { size: sizeToFit(pen, club.line, 840, 27), weight: 800 });
  }
  fixturesOf(winter).forEach(({ club, state }, i) => drawFixture(pen, 28 + i * TILE.step, club, LOOKS[state]));
}

function drawFixture(pen, x, club, { back, edge, mark }) {
  pen.fillStyle = edge;
  pen.beginPath();
  pen.roundRect(x, TILE.y, TILE.width, TILE.height, 7);
  pen.fill();
  pen.fillStyle = back;
  pen.beginPath();
  pen.roundRect(x + 4, TILE.y + 4, TILE.width - 8, TILE.height - 8, 5);
  pen.fill();
  // The club's colour runs along the foot of its match.
  pen.fillStyle = crestColor(club);
  pen.fillRect(x + 4, TILE.y + TILE.height - 13, TILE.width - 8, 9);
  drawCrest(pen, club, x + TILE.width / 2, TILE.y + 46, 76);
  if (!mark) return;
  // Won or lost, on a seal over the corner of the shield.
  pen.fillStyle = back;
  pen.strokeStyle = '#ffffff';
  pen.lineWidth = 3;
  pen.beginPath();
  pen.arc(x + 76, TILE.y + 70, 18, 0, 7);
  pen.fill();
  pen.stroke();
  write(pen, mark, x + 76, TILE.y + 79, { size: 25, weight: 900, align: 'center', color: '#ffffff' });
}
