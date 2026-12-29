# THE MENDED EIGHT: plan

> Every hard hit chips a stone, and your eight must last the winter.

Status: waiting for the entrant's ok. No game code exists yet.

## What wins
The judge never plays. It sees one sheet (cover fitted in 768 x 480, the other shots about 253 x 158 each) and a short
outline of the source, and compares two entries at a time. The first criterion that differs usually decides. Only a top-3
place gets a human look, and the top 10 are hosted for anyone to play, so the game must also really be good.

| Judging clause | Label on screen | Shot | File |
|---|---|---|---|
| 1. House from above, both teams' stones | (the picture itself) | 1, 2 | draw-rink.js, draw-stones.js |
| 1. Brush trail | SWEEPING + metres gained | 1 | sweeping.js |
| 1. End, hammer, score | END 4 OF 4, HAMMER, number plates | 1, 4 | draw-scoreboard.js |
| 2. Believable slide and curl | FRESH STONE path against chipped path | 1 | ice-physics.js, stone-damage.js |
| 2. Take-outs and draws both worth playing | TAKE-OUT, STONE 5 CHIPPED | 2 | throw-shot.js, rival-skip.js |
| 2. Hammer and last-stone advantage | 1 TAKE ONE / 2 BLANK, KEEP HAMMER, with chances | 1 | hammer-choice.js |
| 2. An end that rewards a plan | PLAN: SCORE TWO, graded, with the cause | 1, 4 | end-plan.js |
| 3. Weight matches the shot | CALLED 2.9 / THROWN 2.9 | 2 | throw-shot.js |
| 3. Sweeping visibly bends the line | trail beside the unswept path | 1 | sweeping.js |
| 3. Stones rest where physics says | measured distance to the button | 4 | curling-rules.js |
| 4. Scoreboard in the sport's spirit, character | number plates on the roof railing, dusk city | 1, 4 | draw-scoreboard.js, draw-rink.js |
| 4. Original idea | THE WINTER TAKES ITS TOLL: eight stones, three bills | 3 | club-purse.js, winter-season.js |
| 5. One clear job per file | (source outline) | - | all |

## Physics
One function, `stepStones(state, inputs)`, fixed at 1/120 s, no randomness inside, used by play, preview and AI alike.
- Friction: steady slowdown of about 0.080 m/s2. A draw leaves the hog line at 2.12 m/s, takes 14.0 s hog to hog and stops on
  the tee 28.35 m later. These figures were worked out in a scratch calculation, not in the game.
- Curl: a sideways pull that grows as the stone slows, set by the turn. In that calculation about 80% of it came after the far
  hog line. The strength is still to be tuned to 1-1.5 m.
- Full sweeping: friction x 0.904 gave +3.0 m. It also scales curl down. Tired sweepers get only part of both.
- Chips (0-6 per stone): each adds friction and more curl. The curl gain must always beat the curl lost to the shorter run.
- Collisions: equal and opposite impulse along the line of centres, restitution below 1, a little spin transfer, then overlap
  removal. Chips come from the impulse: over a threshold the thrown stone chips, over a higher one the struck stone does too.
- Lighter reground stones slide the same distance (true of real ice friction) but hit softer and get knocked further.
- Playback runs the same steps at 2x, easing to 1x near the house. Speed never changes a result.

Tests (`node --test`, no library): hog-to-hog time, draw curl, growth of curl as the stone slows, sweep gain and curl loss, energy never rising in a
collision, no overlaps after any step, curl strictly rising with chips, same inputs giving identical results, scoring,
hammer after score/blank/steal, hog line, side line, free guard zone, extra end.

## Files, in outline order
index.html lists the scripts one by one, so the core comes first and main last. This order was confirmed with the kit's library
on empty stubs. The kit does not ship the code that cuts the outline, so how many names survive is unknown until a grade.
Keep the first 11 strongest: names and exported functions carry the meaning.

1 ice-physics, 2 sheet-dimensions, 3 stone-damage, 4 sweeping, 5 throw-shot, 6 curling-rules, 7 end-plan, 8 rival-skip,
9 hammer-choice, 10 winter-season, 11 club-purse, then draw-rink, draw-stones, draw-scoreboard, draw-panels, rink-sound,
match-flow, screenshot-scenes, main.

Drawing is plain 2D canvas and sound is made in code, so no library or asset is needed.

## Shots
Real renders of real simulated scenes from fixed seeds, by a script that drives installed Chrome with Node alone. JPEG, 1280 x 800,
under 256 KiB, never edited.
1. LAST STONE: hammer stone sliding, broom trail behind it, chipped path against FRESH STONE, called choice lit.
2. Take-out at impact: STONE 5 CHIPPED, called against thrown, and what the chip does to curl and run.
3. Between matches: eight stones, three bills, purse, season board.
4. End result: PLAN MADE or PLAN FAILED with the cause, measured stones, score by end.

## Changes recommended to the spec (entrant decides)
1. FIVE STONES A SIDE EACH END, not eight. If all eight are thrown every end, nothing can be saved and the core choice is only
   the order. Throw five of eight and three rest. Five a side is a real format (mixed doubles). Free guard zone scales: no
   opposing guard may be removed until the fourth stone of the end (the real rule for sixteen stones is the sixth).
2. FOUR-END MATCHES. At about 20 s a slide plus aiming, eight ends of sixteen stones is near an hour, times twelve matches.
   Four ends of ten is roughly 15 minutes. The first throw comes within seconds of loading.
3. SMALL, VISIBLE WEIGHT ERROR. Called and thrown differ by a small seeded amount, larger when the team is tired. Sweeping
   is how you fix it. It is always shown and never hidden luck.
4. PREVIEW STOPS SHORT. The aim line is solid to the far hog line and fades after it, or every shot is solved in advance.
5. COVER TIMING. The take-one-or-blank choice is made before the last stone, while a brush trail needs it moving. So the
   choice stays on the card, with the called option lit, during the slide.
6. CHIPS CAP AT SIX and every match pays enough for one regrind, so a bad run is never a dead end.

## Balance proof
Seeded AI-against-AI ends must show: a draw-first and a take-out-first skip each win a fair share; the hammer side scores more; a player who
never hits and one who always hits both do worse than a mixed player over a season. Record the numbers in PROGRESS.md.

## Build order
1 physics and tests. 2 one full match against an AI skip. 3 between matches. 4 eight rivals, twelve matches. 5 polish.

| Jakarta time | What | Round judged |
|---|---|---|
| when one match is playable and check passes | early test | - |
| Dec 30 21:00, hard stop 22:00 | Round 1 | Dec 30 22:25 |
| Jan 1 15:00 | Round 2 | Jan 1 16:25 |
| Jan 3 09:00 | Round 3 | Jan 3 10:25 |
| Jan 4 18:00-21:00, hard stop 23:00 | Final | closes Jan 5 04:25 |

Each submit needs the entrant's ok, after they see the judge view and play for five minutes. Rounds are blind: a submit
shows no rank until its round is judged, so the early test proves only that the entry is accepted.
