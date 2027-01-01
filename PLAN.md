# THE MENDED EIGHT: plan

> Every hard hit chips a stone, and your eight must last the winter.

Status: approved by the entrant on Dec 29. All five steps are built: physics, a full match, the winter between matches, eight rivals, sound and polish.
Since good-8 matches grow through the winter. PROGRESS.md has the measurements and what was tried.

## What wins
The judge never plays. It sees one sheet (cover fitted in 768 x 480, the other shots about 253 x 158 each) and a short
outline of the source, and compares two entries at a time. The first criterion that differs usually decides. Only a top-3
place gets a human look, and the top 10 are hosted for anyone to play, so the game must also really be good.

| Judging clause | Label on screen | Shot | File |
|---|---|---|---|
| 1. House from above, both teams' stones | (the picture itself) | all | drawing files |
| 1. Brush trail | two sweepers pushing granite into a bank, SWEPT and UNSWEPT, metres gained | 1, 4 | sweeping-bends-the-line.js |
| 1. End, hammer, score | END 2 OF 4, HAMMER, number plates under their end numbers, a small stone for each throw left | all | scoreboard drawing file |
| 2. Believable slide and curl | the path that bends on loose granite beside the one that does not | 1 | heavy-stones-slide-and-curl.js, loose-chips-bend-the-next-stone.js |
| 2. Take-outs and draws both worth playing | the struck stone's way at the hit, TAKE-OUT lit on the scale | 3, 4 | hard-hits-chip-the-stone.js, rival-skip-draws-or-takes-out.js |
| 2. Hammer and last-stone advantage | SWEPT: YOU WIN, UNSWEPT: YOU LOSE with the last stone; 1 TAKE ONE / 2 BLANK in play | 1, 4 | take-one-or-blank-for-the-hammer.js |
| 2. An end that rewards a plan | the plan on the plank, graded at the end of the end | 2 | each-end-is-graded-against-your-plan.js |
| 3. Weight matches the shot | one scale of GUARD, DRAW, TAP, TAKE-OUT, PEEL with a mark for CALLED and one for THROWN | all | curling-names-for-the-weight.js |
| 3. Sweeping visibly bends the line | trail beside the unswept path | 1, 4 | sweeping-bends-the-line.js |
| 3. Stones rest where physics says | each ring is where that stone's own slide ends | 2 | two-stones-one-aim.js, closest-stones-score-and-pass-the-hammer.js |
| 4. Scoreboard in the sport's spirit, character | number plates on the roof railing, the roof and the streets far below, all from above | all | scoreboard and rink drawing files |
| 4. Original idea | two of your own numbered, chipped stones, two ways, two chances: 2 · 54% or 5 · 14%; in the winter the purse that mends them | 2 | choose-which-of-two-stones-to-throw.js, purse-never-pays-for-everything.js, twelve-matches-with-the-same-eight-stones.js |
| 5. One clear job per file | (source outline) | - | all |

## Physics
One function, `slideOneStep(ice, isSweeping)`, fixed at 1/120 s, no randomness inside, used by play, preview and AI alike.
- Friction: steady slowdown of about 0.080 m/s2. A draw leaves the hog line at 2.12 m/s, takes 14.0 s hog to hog and stops on
  the tee 28.35 m later. Measured with tests/measure-slides.mjs.
- Curl: a sideways pull that grows as the stone slows, set by the turn. A fresh draw curls 1.18 m, two thirds of it in the last
  6.4 m.
- Full sweeping: friction x 0.9 at full strength gives +2.9 m on a draw. It also scales curl down. Tired sweepers get only part of both.
- Chips (0-6 per stone): damage compounds, chips x (0.6 + 0.2 x chips), and worn ice makes it bite harder, for both sides. The curl gain must always beat the curl lost to the shorter run.
- Loose granite: a hit that chips leaves three to five pieces for the whole match. Near a piece a stone meets more drag and a stronger pull the way it curls, both
  fading in and out, so the path never kinks and never gains speed. Brooms push pieces out of the lane and lose none.
- Collisions: equal and opposite impulse along the line of centres, restitution below 1, a little spin transfer, then overlap
  removal. Chips come from the closing speed: from 1.5 m/s the thrown stone chips, from 1.7 m/s the struck stone does too.
- Lighter reground stones slide the same distance (true of real ice friction) but hit softer and get knocked further.
- Playback runs the same steps at 4x, easing to 1x by the far hog line. Speed never changes a result.

Tests (`node --test`, no library): hog-to-hog time, draw curl, growth of curl as the stone slows, sweep gain and curl loss, energy never rising in a
collision, no overlaps after any step, curl strictly rising with chips, same inputs giving identical results, scoring,
hammer after score/blank/steal, hog line, side line, free guard zone, extra end.

## Files, in outline order
index.html lists the scripts one by one, so the core comes first and main last. File names say what happens in the game, and
only what the code really does. The kit does not ship the code that cuts the outline, so how many names survive is unknown
until a grade. The first 12, under game/src/:

1. stones/hard-hits-chip-the-stone.js
2. stones/choose-which-of-two-stones-to-throw.js (it imports nothing, so it pulls no other file up the list)
3. stones/loose-chips-bend-the-next-stone.js
4. stones/chipped-stones-curl-more.js
5. sweeping/sweeping-bends-the-line.js
6. hammer/take-one-or-blank-for-the-hammer.js
7. club/purse-never-pays-for-everything.js
8. club/twelve-matches-with-the-same-eight-stones.js
9. stones/struck-stones-take-the-weight.js
10. stones/heavy-stones-slide-and-curl.js
11. shots/drag-sets-line-and-weight.js
12. rivals/rival-skip-draws-or-takes-out.js

Then sheet/sheet-dimensions.js (built; the core receives the sheet as a value, so it never pulls this file up the list), the
season, drawing, sound, match flow, screenshot scenes and main.

Drawing is plain 2D canvas and sound is made in code, so no library or asset is needed.

## Shots
Real renders of the real page playing fixed seeds (tests/photograph-the-match.js, run through Playwright). JPEG, 1280 x 800,
under 256 KiB, never edited.
1. Last stone of an eight-end match, 5-5: the sweepers push loose granite into a bank, swept you win 6-5, unswept the pieces stop it 1.2 m short and you lose 5-6.
2. Choosing between two stones, end 3 of 4: your 2 goes past the guard to the red ring, 54%; your 5 hooks into the guard, 14%.
3. A take-out as it lands, end 4 of 4, 1-1: the stones still touch, granite is in the air, an arrow shows where the struck one leaves the ice.
4. Last stone of end 3 of 6, 1-2, a hit that rolls: swept you score 1, unswept they score 1.
Live play only since good-16: no shop, bills, map or result.

## The winter (step 3)
- Twelve matches, the same eight stones. Four ends each, six in matches 9 to 11, eight in the final.
- A single match of eight ends can be played beside the winter and never touches it.
- Purse holds 64 at most; regrind 10 a stone, flood 25, rest 30: all three never fit.
- A match pays 10 at the door whatever happens (one regrind), a crowd of 12 / 8 / 3 / 0 more by how worn the ice is, 10 for a
  win, 2 a point, and 2 to 15 for each plan made, more for the rarer ones.
- Regrind: every chip off, 0.9 kg lighter for good, never under 13 kg. Unflooded ice: chips bite 1.1, 1.4, 1.9 times as hard.
- Unrested sweepers start 30% weaker each match, down to 10%. The same four throw, so a careless release strays up to twice
  as far; a steady one is untouched, so the error still comes from the hand.
- Tannery Row hits, Lantern Steps guards, Old Ferry freezes, Bell Tower blanks, Copper Yard breaks your sound stones, Bakers Arch
  fills the rings, Chapel Stairs shuts the door once ahead, Fox Alley gambles for three. Their hands are less sure early in the winter.

## Agreed changes to the spec
1. FIVE STONES A SIDE EACH END, not eight. The screen says 5 OF 8 THIS END. If all eight are thrown every end, nothing can be saved and the core choice is only
   the order. Throw five of eight and three rest. Five a side is a real format (mixed doubles). Free guard zone scales: no
   opposing guard may be removed until the fourth stone of the end (the real rule for sixteen stones is the sixth).
   Tried in step 2: every stone safe until the sixth made blanks impossible (0 of 67 tries), so only guards are safe, until
   the fourth.
2. SHORT MATCHES FIRST. At about 20 s a slide plus aiming, eight ends of sixteen stones is near an hour, times twelve matches.
   Four ends of ten is roughly 15 minutes. The first throw comes within seconds of loading. Since good-8 only the last four matches are
   longer: six, six, six and eight ends, once the player knows the game.
3. SMALL, VISIBLE WEIGHT ERROR, from the hand: letting go while still pulling throws up to 1.8% heavy or light. Luck adds at
   most 0.25%. Always shown as called against thrown, and never into another zone.
4. TWO STONES, TWO WHOLE PATHS (good-16; before it the aim line faded past the hog line, so that no shot was solved in advance). Which stone to
   throw is the decision of every throw, so the held stone and one other of yours both show their way to where they stop or first touch
   another, with a numbered ring and a chance. What is shown is the throw as called. The hand's slip, the brooms and the rival's answer keep it uncertain,
   and the chance says how much: it is counted from 200 real throws of each stone by the same ordinary hands, unswept.
5. COVER TIMING. The take-one-or-blank choice is made before the last stone, while a brush trail needs it moving. So the
   choice stays on the card, with the called option lit, during the slide.
6. CHIPS CAP AT SIX and every match pays enough for one regrind, so a bad run is never a dead end.

7. COVER PRIORITY: house and stones, the two paths, the choice card (its chances are to win the match, and say so), the scoreboard, the selected stone. Anything else goes
   on other screens.

## Balance proof
A skip that never hits must lose most matches to the normal rival. If not, hits pay more or chips hurt less.
Seeded AI-against-AI ends must show: a draw-first and a take-out-first skip each win a fair share; the hammer side scores more; a player who
never hits and one who always hits both do worse than a mixed player over a season. Record the numbers in PROGRESS.md.
All of it holds (Dec 30): over whole winters a mixed player wins 7.4 of 12, one who never hits 5.1, one who always hits 3.6.

## Build order
1 physics and tests. 2 one full match against an AI skip. 3 between matches. 4 eight rivals, twelve matches. 5 polish.

| Jakarta time | What | Round judged |
|---|---|---|
| when one match is playable and check passes | early test | - |
| Dec 30 21:00, hard stop 22:00 | Round 1 | Dec 30 22:25 |
| Jan 1 15:00 | Round 2 | Jan 1 16:25 |
| Jan 3 09:00 | Round 3 | Jan 3 10:25 |
| Jan 4 18:00-21:00, hard stop 23:00 | Final | closes Jan 5 04:25 |

Each submit needs the entrant's ok, after they see the judge view. Play tests are optional. Rounds are blind: a submit
shows no rank until its round is judged, so the early test proves only that the entry is accepted.
