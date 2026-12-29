// Plays seeded matches with the autopilot and lists moments worth photographing, so the pictures come from
// real play and can be taken again: node tests/find-good-moments.mjs [first seed] [seeds] [keeps]
// The matches start just as the page starts them for ?seed=.
import { luckFromSeed } from '../game/src/luck/same-seed-same-luck.js';
import { startPlaying } from '../game/src/turns/you-and-the-rival-take-turns.js';
import { autopilot, runOn } from './autopilot.mjs';

const first = Number(process.argv[2] ?? 1);
const count = Number(process.argv[3] ?? 10);

for (let seed = first; seed < first + count; seed += 1) {
  const game = startPlaying({ hammer: 0, luck: luckFromSeed(seed) });
  const pilot = autopilot(seed, { keepsChipped: process.argv[4] === 'keeps' });
  let hit = null;
  while (game.phase !== 'result') {
    const where = `end ${game.match.endNumber} stone ${game.match.nth}`;
    if (game.phase === 'choice') console.log(`${seed} CHOICE ${where} one ${game.choice.one.shotWorks.toFixed(2)}/${game.choice.one.winsAfter.toFixed(2)} blank ${game.choice.blank.shotWorks.toFixed(2)}/${game.choice.blank.winsAfter.toFixed(2)} score ${game.match.score} stones ${game.match.ice.stones.filter((s) => s.inPlay).length}, rack ${game.match.sets[0].filter((s) => !s.thrown).map((s) => s.chips)}`);
    pilot.act(game);
    if (game.slide && game.slide.fresh) console.log(`${seed} CHIPPED THROW ${where} ${game.slide.zone}`);
    while (!['plan', 'choice', 'aim', 'end', 'result'].includes(game.phase)) {
      runOn(game, (now) => now.hardHit !== null && now.phase === 'slide' && hit === null);
      if (game.hardHit === null || hit !== null) continue;
      hit = `${where} thrower ${game.slide.stone.team} at ${game.hardHit.speed.toFixed(1)}, chipped ${JSON.stringify(game.hardHit.chipped)}`;
    }
    if (hit) console.log(`${seed} HARD HIT ${hit}`);
    hit = null;
  }
  const { match, grades } = game;
  console.log(`${seed} RESULT ${match.score.join('-')} plans ${grades.map((g) => `${g.plan}${g.made ? '+' : '-'}`).join(' ')} | ${game.decided}`);
}
