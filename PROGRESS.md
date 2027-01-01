# Progress

## Now
`good-7` (806abe8) is on GitHub and was submitted for Round 1 on Dec 30. That tag never moves. `good-3` was the entry before it.
`good-8` to `good-11` have no tag on GitHub. The entrant asked for `good-12` and main to be pushed on Dec 31. Nothing else is pushed, and nothing is
bundled, signed or submitted, without the entrant's ok.

Built, tag by tag: good-3 a full match and the winter; good-4 the closer picture; good-5 eight clubs; good-6 sound made in code (nobody
has judged it by ear yet); good-7 the main picture with a real choice, crests, fixture list and new sweepers; good-8 this:
- A match carries its own number of ends (`endsToPlay`): four in matches 1 to 8, six in 9 to 11, eight in the final. The chance to win, the
  skip, the board, the cause on the result and extra ends all read it. The board holds eight ends and an extra one; after that the first drops off.
- E, or the small sign under the speaker, starts a single match of eight ends: fresh stones, any of the eight clubs. The sign hangs only
  before the first stone and on the bills screen. The kept winter is never written while it is played.
- A winter saved by good-7 loads and goes on at the new lengths (tests/winters-saved-by-good-7.json holds real ones).
- Checked on the page: a four-end match with its bills, and a whole eight-end match, no errors and nothing stuck.

`good-16`, Jan 1 2027, branch `good-16-two-stones` (not merged, not pushed), makes the stone the decision of every throw. No physics, price, match rule or thinking of the rival changed:
- While you aim, the held stone and one other unthrown stone of yours show their whole way to where they stop or first touch another, each with a numbered ring and a chance.
  X, a click on the other ring or on "X: SWAP" swaps them; C, Shift and a number, or a right click on the rack weighs another. It starts as the one whose chips differ most.
- The chance: 200 throws of each stone by the same ordinary hands (`throwByHand`), unswept, by `tryShot` on the real ice. GUARD weight asks CHANCE TO STAY IN FRONT, every other
  CHANCE TO LIE CLOSEST. Kept by aim, so an old one cannot be shown; dots until it is ready (0.1 to 0.45 s on the page, 9 ms of work a frame). It never draws from the match's luck.
- "Better" (white on green) only when the hands that decide for one and not the other are further apart than 95% chance explains. Two stones that do the same show one way.
- No name covers the house: names stand on the bare ice round it with a line to their ring (378 aims tried, and a test).
- A turn now starts with a draw already laid on the ice, so that the mouse can go to a ring; Enter throws it. The chips label over the rack is gone. TAKE ONE / BLANK says "win the match".
- The struck stone's way is a bold arrow at a hit, and splinters fly at once.
- Measured by tests/measure-two-stones.mjs, 30 matches with mixed chips, 656 throws, 597 with two different stones: the chances differ by 10 points or more in 49.4%, by 15 in 44.2%.
  The more chipped stone has the higher chance in 20.6% of 574. The player there aimed each throw for the stone it held, so that stone is favoured. At GUARD weight they never differed by 10 (79 throws).
  A more chipped stone also strays more in an ordinary hand; that rule is older than this tag.
- One older test changed, in labels-tell-the-truth.test.mjs: it stated the chips label over the rack, which this tag takes away on purpose. It now states that no stone is set against an
  imaginary fresh one while you aim, and still checks the label beside the sliding stone.
- Checked: 157 tests (141 and 16 new); a four-end match with mouse and keys with rings, X, C and Shift and a number used, and an eight-end match, no errors, nothing stuck; a winter saved by good-15
  loads. At 768 x 480 no word under 12 px and no two overlapped in 17,630 drawn frames. With 30 pieces: 17 ms a frame in the middle, 20 ms at the 95th percentile, 26 ms at worst.
- KIT CHECK with .local/kit-new and the good-7 bundle: 18 passed, 1 failed, `thinking_reproduces` (51.6% of the lines are not in that older bundle, 40% is allowed). A new bundle is needed before any entry.
- Weak: late in an end many aims give 0% for both stones, since nothing thrown that way can lie closest. While the chances are worked out a frame takes about 23 ms.

`good-15`, Dec 31, finishes the painted look of `trial-painted-light` as the real game, loose pieces kept. No physics, price, match rule or thinking of the rival changed:
- One light from the upper left on every sign, card, scale and button, and the small picture on the result is cut from the same painted ice (`drawIceInSmall`).
- The city has tall and low houses by turns (`HOUSES` in streets-far-below.js), water tanks, snowy ledges, lit shops whose light lies on the street, all a little out of focus.
- No club is near your orange: Fox Alley is slate, Lantern Steps green, Bakers Arch pink, Tannery Row dark leather. A test measures every colour of all eight crests.
- The rings are painted stronger and the sheen keeps off them, so they stay clean under the evening light.
- The board is 94 high: end numbers over the boxes, the end being played lit, and a small stone for each throw a side has left (`throwsLeft`: five a side, not the rack).
- Bills: the club's line, NEW WINTER (now an arrow under the speaker, it still asks SURE?) and the 8 ENDS sign are gone from there; E still opens the long match. Words 19, now 13.
  What flood and rest do is written at 37 instead of 29, the metres short at 58 instead of 40.
- Result: heading, cause, always the picture of the throw, new chips, PLANS with marks. Words on the whole screen 27, now 23, all larger. The board is 536 wide, so guards lie under it.
- The pieces that explain UNSWEPT (`piecesThatExplain`) are drawn over the brooms and no sweeper stands on them. SWEPT and UNSWEPT always stand within 70 px of their own ring with a line to it (`placesBesideARing`).
- The trial switch `?pieces=none` is gone. `leavesPieces` stays in the match itself, only for tests/do-loose-chips-matter.mjs.
- Checked before the merge: 141 tests; a four-end match with its bills and an eight-end match on the page, no errors, nothing stuck; a winter saved by good-7 loaded. At
  768 x 480 no word under 12 px and no two overlapped in 17,666 drawn frames. With 30 pieces: 17 ms a frame in the middle, 19 ms at the 95th percentile, 27 ms at worst. Ice 58.2%.
- KIT CHECK on 901cdb3 (the tag), with the good-7 bundle: 18 passed, 1 failed, `thinking_reproduces` (48.1% of the lines are not in that older bundle, 40% is allowed). The entrant allowed that one failure.
- Weak: on the hard-hit picture at 253 x 158 the hit itself is small; on the last stone of an end the board shows no throws left, only five empty places; the result board hides guards.

`good-14`, Dec 31, is about what the pictures show. No physics, price, chip limit, match length or thinking of the rival changed:
- The view stands further along the sheet: the hog line is 36 px from the left edge, and behind the house 208 px are left for the roof's edge, its low wall and a
  street far below with lit windows, lamps, cars and a tram. Ice 58.2% of the picture, a stone 48.2 px wide at 1280 x 800. No sign stands on the ice any
  more: plans, choices and the end's sign hang at the lower end of that strip, with the street above them.
- Sweepers a third larger; ten neighbours twice as large, each dressed differently, who lean in for the last stone, throw out their arms at a hard hit, and cheer or groan.
  The rival skip stands behind the house in the club's colour and steps aside for stones, paths and labels (`rival-skip-behind-the-house.js`).
- UNSWEPT says why when the pieces are the cause: "chips stop it 1.2 m short" (`sayWhyUnswept`). Only when the swept way crosses no pieces that matter any more, and the same slide
  without the pieces explains at least half the gap between the two stops. The number is that slide's.
- Pieces that nearly touch are drawn as one heap (`heapsOf`); each still counts in the slide. Struck stones leave short streaks. The brush trail ends at a hit.
- How a turn is measured (`turnsInItsLastMetre`): between headings taken over stretches as long as a stone's radius, 14.5 cm. Over shorter stretches every curling draw
  in this game twists more in its last centimetres (up to about 38 degrees in the last one), and that is physics, which was not to change.
- KIT CHECK: with the good-7 bundle 18 passed, 1 failed: `thinking_reproduces` (42.5% of the lines are not in that bundle, 40% is allowed), as at good-13 and for the same reason: the bundle is older than the newest lines. The entrant
  allowed that one failure for this tag, and no other.
- Checked before the merge: 133 tests; a four-end match with its bills and an eight-end match on the page, no errors, nothing stuck; a winter saved by good-7 loaded. At
  768 x 480 no word under 12 px and no two overlapped in 17,627 drawn frames. With 30 pieces: 17 ms a frame in the middle, 19 ms at the 95th percentile, 25 ms at worst.

`good-13`, Dec 31, leaves granite on the ice and shows the roof from above:
- A hit that chips a stone leaves three to five pieces where it happened (`loose-chips-bend-the-next-stone.js`, listed second). They stay for the whole match. A
  draw over one lot loses about 0.7 m of run and hooks 0.3 m further. Brooms push them beside the lane, where they still catch a stone, and it tires the
  sweepers. The aim line, SWEPT and UNSWEPT and the rival all slide over the same pieces. The numbers are under "Loose granite that stays" below.
- The label CHIPS: 1.2 m short and a dashed CLEAN ICE line, both from a real second slide without the pieces, show what they do to this throw.
- Everything round the ice is seen from the same height: roof, low wall, streets far below. The camera no longer moves. Ice while aiming or sliding 65.8%, and
  62.3% with the TAKE ONE or BLANK card; a stone is 48.2 px wide at 1280 x 800.
- On a 768 x 480 page no word was under 12 px and no two overlapped, in 17,723 drawn frames of three matches with bills and results
  (tests/read-every-word-on-the-page.js). With 30 pieces on the ice: 17 ms a frame in the middle, 27 ms at the 95th percentile, 36 ms at worst.
- Checked before the merge: 125 tests, a four-end match with its bills and an eight-end match on the page, no errors, nothing stuck, and a winter saved by
  good-7 loaded.
- Tagged on f9c47dd by the entrant's word. With the good-7 bundle the kit check there says 18 passed, 1 failed: `thinking_reproduces`, 40.3% of the lines are not
  in that bundle and 40% is allowed. The bundle is from Dec 30, before those lines were written. With a fresh bundle that commit has 0 failed.

`good-12`, Dec 31, is the calmer match screen:
- One scale of five named parts shows the weight, while you pull and while the stone runs: the called part is lit, CALLED is marked above it and
  THROWN below. Every part is as wide as its name needs; a mark stands inside its part by its true speed. No bare speed shows in a match.
- The moving stone lies in a soft light, over every other stone, and granite never flies over it. Swept is the one strong path; unswept is thin and
  pale with a clear ring. The broom trail is a smooth band. SWEPT and UNSWEPT now stand at the left of the plank, the scale stays in one place.
- A sweeper never stands on a stone, an end ring or a name (`placeThePair`): with no room on one side, that one steps off. The broom heads still
  scrub in front of the stone, under paths, rings and stones. Held over real throws by tests/screen.test.mjs.
- Only the struck stone whose going changes the count most has a line (`decisive` in what-each-path-means-for-the-end.js).
- Ice as in good-11: 78.5%, 75.03% with the TAKE ONE or BLANK card.
- On a 768 x 480 page no word was under 12 px and no two overlapped, in 5023 drawn frames. Checked before the merge: 110 tests, a four-end match
  with its bills and an eight-end match on the page, no errors, nothing stuck, and a winter saved by good-7 loaded. The tag is only set if the
  kit check on its commit, with the good-7 bundle, says 0 failed.

`good-11`, Dec 31, puts the bills on the ice, names the weights and lets the main picture explain itself:
- Between matches the rink itself is the screen, 78.5% of the picture. Each of the eight stones has a line to where a draw to the button would
  stop with it. Each line is one real slide (`waysOfADraw`), turned about the button to come past its own stone, the lower four mirrored; only
  its place is arranged, its length and its miss are true. Point to make one stand out, click to mark a regrind, click again to undo.
- Words on the good-10 bills screen 49, now 16, in the same state (before match 8, stone 5 marked). With numbers and the W and L marks: 83, now 43.
- GUARD, DRAW, TAP, TAKE-OUT, PEEL (`curling-names-for-the-weight.js`) begin where a fresh stone really starts to do it; tests/weights.test.mjs throws
  them. PEEL starts at 2.90, the middle of a band (2.89 to 2.92) where a hit 10 cm off a guard's middle goes either way. No physics changed.
- The stones a swept throw would send more than half a metre have a thin line and a faint ring, from the same slide as the score (`resultFromHere`).
- The scoreboard is 84 high instead of 70. Ice while aiming or sliding: 78.5%, and 75.03% with the TAKE ONE or BLANK card on it.
- Flying granite is cut out over every stone's number. The neighbours are half as large again; the bench moved to the left end of the wall.
- On a 768 x 480 page no word was under 12 px and no two overlapped, in 5,765 drawn frames of four matches and the bills page.
- Checked before the merge: 105 tests, a four-end match with its bills and an eight-end match on the page, no errors, nothing stuck, and a winter
  saved by good-7 loaded. The tag is only set if the kit check on its commit, with the good-7 bundle, says 0 failed.

`good-9` is the clearer ice (below). `good-10`, Dec 31, is the bigger ice and the last stone of the final:
- The ice window is 1280 x 636, 79.5% of the picture, and 75.7% with the TAKE ONE or BLANK card on it (good-9: 1080 x 576, 60.8%). Worked out from
  the sizes on screen and held by tests/screen.test.mjs. The tower, the bench and the neighbours stand along the far wall; the chimney and its smoke are gone.
- Signs stand on the ice before the hog line, and move to the lower corner when a stone or the throw is in the way (`placeSigns`).
- The whole sheet in small shows on the plank only until the stone reaches the ice in view.
- A chipped stone has one label with its real effect on this throw. In the last end SWEPT and UNSWEPT give the final score, or a tie and an extra end.
- The result board leaves half the picture to the ice, with the throw that decided the match drawn on it, or in small if it was in an earlier end.
- The regrind bill draws the marked stone's draw to the button now and after, both real slides.
- On a 768 x 480 page no word was under 12 px and no two overlapped, in 4,665 drawn frames of four matches and the bills page.

Why a search and its replay played different matches: the skip kept paths under a rounded speed but worked them out from the exact one, so what it had
thought about before shifted later aims by a hair. It now works from the rounded speed (`cleanPath` in shots-worth-trying.js). Held by
tests/same-match-every-time.test.mjs and tests/final-moment.test.mjs. Old seeds can play differently from before, and the balance tables below were
measured before this; they have not been measured again.

good-10 was checked the same way, with 91 tests.

## Look trial (branch `trial-painted-light`, from good-14, Dec 31): merged as good-15
Its other two pictures were a last stone with five pieces (first match of winter 20001, end 4, 2-2; held by tests/first-match-moment.test.mjs; it turns 20.7 degrees in its
last metre) and good-12's final without pieces. Both lost to the picture with 12 pieces.

## The four pictures of good-16, all live play (tests/photograph-the-match.js; 2 to 4 held by tests/three-moments.test.mjs, found by tests/moments-of-two-stones.mjs)
1. 1-last-stone-of-the-end.jpg: good-15's cover, taken again, the same to the last pixel.
2. 2-choose-between-two-stones.jpg: match 6, seed 4, end 3 of 4, 1-3 at Bakers Arch. Your 2 reaches the red ring, 54%; your 5 ends at the guard, 14%.
3. 3-take-out-at-the-moment-of-impact.jpg: match 4, seed 1, end 4 of 4, 1-1 at Bell Tower, a hundredth of a second after the touch. Rival 1 leaves the ice.
4. 4-last-stone-hits-and-rolls.jpg: match 9, seed 52, end 3 of 6, 1-2 at Tannery Row. A take-out that rolls: swept you score 1, unswept they score 1.
good-15's pictures 2, 3 and 4 (a hard hit, the bills, the result) are in git history.

## The four pictures, the same moments as good-14, taken again for good-15 by tests/photograph-the-match.js
1. The last stone of the single eight-end match, seed 34, 5-5, six stones and 12 pieces. Stone 5 has no chip. Swept past the pieces it touches nothing, turns 16.4 degrees
   in its last metre, stops in the red ring and wins 6-5. Unswept the pieces stop it 1.2 m short and it loses 5-6; on clean ice it would win with no brooms at all. Nothing
   was loosened. It took 30 minutes of searching, 7 to 8 processes at once; the exact throw and the point to show were then picked in that one position.
   Held by tests/final-moment.test.mjs.
2. A hard hit in end 3 of 8, 3-1, seed 7: your 5 sends rival 5 out of the rings, both chipped, six stones, 12 pieces.
3. The bills before match 8, stone 5 marked for a regrind.
4. Match 8 won 7-2, with the throw of end 2 that decided it.

## Loose granite that stays (good-13, Dec 31; 200 matches each way, the same seeds)
| | Must be | Setting 1 | Setting 2, kept | Without |
|---|---|---|---|---|
| Throws where the skip chose another shot, weight or line | 10% | 36.0% | 36.3% | - |
| Pieces on the ice, share of throws | 50% | 66.9% | 66.3% | - |
| Full skip beats never hits / always hits | 60% each | 77.5% / 64.5% | 72.5% / 64.5% | 76.0% / 64.0% |
| Draws and freezes | 35 to 60% | 48.9% | 48.7% | 49.2% |
| Pushing aside: better / worse / the same | some of each | 3 / 25 / 79 | 10 / 22 / 120 | - |
| Thinking against good-12 | 1.3 times | 1.06 | 1.01 | - |

The settings differ only in how a hit's pieces lie: in 1 they often fell in a heap and looked like one; in 2 each has a stretch of ice of its own.
On setting 2: better, seed 1005, end 3, stone 7, a draw at 1-0: 57% to win pushed, 48% left. Worse, seed 1005, end 3, stone 10, a draw at 1-0: pushed it runs off
the ice, 16%, left it stops 0.3 m from the button, 52%. The winning chances are the skip's own reckoning. An earlier look of 44 matches, with a skip that
aimed badly round pieces, had 52.3% against always hits; the skip was mended and the physics left alone.
Weak: pushing is rarely the better choice, and only 3.5% of throws push anything.

## Balance, Dec 30 (95% margins; the same seeds for every habit)
Whole winters on good-7's rules, seeds from 1001 (tests/play-winters.mjs):
| Habit / way of playing | Winters | Won of 12 | Won of 4 in the last third |
|---|---|---|---|
| By need, mixed player | 96 | 7.41 ±0.29 | 2.27 ±0.18 |
| Only rests | 96 | 6.94 ±0.34 | 1.80 ±0.20 |
| Only regrinds | 24 | 5.08 ±0.69 | 1.38 ±0.37 |
| Only floods | 24 | 4.46 ±0.44 | 0.75 ±0.32 |
| Pays nothing | 24 | 4.17 ±0.70 | 0.71 ±0.36 |
| By need, never hits | 24 | 5.08 ±0.71 | 1.42 ±0.42 |
| By need, always hits | 24 | 3.63 ±0.85 | 0.83 ±0.40 |

On the same winters, by need is ahead of only rests by 0.47 ±0.46 matches: just clear, and after 24 winters it was not. In the last third it
is 0.47 ±0.26, clear. A mixed player beats never hitting by 2.2 ±1.0 and always hitting by 3.6 ±1.0, as PLAN.md asks.

The same with longer matches (good-8):
| Habit | Winters | Won of 12 | Won of 4 in the last third | Chips before a match, by third |
|---|---|---|---|---|
| By need | 96 | 7.92 ±0.32 | 2.74 ±0.16 | 3.6, 8.6, 8.6 |
| Only rests | 96 | 7.07 ±0.35 | 1.97 ±0.23 | 3.7, 13.3, 22.3 |
| Only regrinds | 40 | 4.97 ±0.52 | 1.25 ±0.31 | 0.1, 0.8, 0.8 |
| Only floods | 40 | 4.13 ±0.37 | 0.65 ±0.21 | 3.8, 13.9, 22.5 |
| Pays nothing | 40 | 3.92 ±0.45 | 0.47 ±0.20 | 3.5, 13.2, 21.2 |

The last third is not hopeless, and no single bill does as well as choosing: by need is ahead of only rests by 0.84 ±0.43 matches, and by
0.77 ±0.27 in the last third. A six-end match earns about 55 instead of 42 and the final 89, but the purse still holds 64, so there is
57 to 62 to spend, against 52 to 57 before. Sweepers' strength is the same (0.85 by need). Nothing had to change.

Clubs against the full skip on good-7, 200 matches each. None under 25% or over 55%:
| Club | Won | Take-outs | Guards | Draws | Freezes | Thrown through | Chips on your stones | Blank ends |
|---|---|---|---|---|---|---|---|---|
| Tannery Row | 48% ±7 | 58% | 18% | 21% | 3% | 0% | 3.5 | 129 of 831 |
| Lantern Steps | 30% ±6 | 5% | 36% | 58% | 2% | 0% | 2.0 | 4 of 837 |
| Old Ferry | 32% ±7 | 8% | 20% | 31% | 41% | 0% | 1.6 | 3 of 826 |
| Bell Tower | 43% ±7 | 33% | 8% | 26% | 6% | 28% | 3.1 | 112 of 837 |
| Copper Yard | 36% ±7 | 50% | 20% | 25% | 4% | 0% | 7.3 | 111 of 836 |
| Bakers Arch | 38% ±7 | 21% | 0% | 76% | 3% | 0% | 3.0 | 24 of 834 |
| Chapel Stairs | 51% ±7 | 40% | 22% | 25% | 6% | 7% | 3.0 | 98 of 847 |
| Fox Alley | 51% ±7 | 20% | 23% | 52% | 4% | 0% | 2.5 | 20 of 837 |

Skip against skip on good-7, 200 matches, 839 ends: the hammer side scores in 74.6% ±2.9, steals 21.3% ±2.8, blanks 4.1% ±1.3. TAKE ONE or BLANK is
a real choice at 7.0% ±1.7 of last stones, in 27% ±6 of matches. Blanking is better in 42 of those 59, misses counted.

## Balance, Dec 29, final step 3 rules (chips compound; 200 matches a comparison, sides swapped)
| | good-1 | good-3 |
|---|---|---|
| Fresh set beats 2 chips on every stone | 102 of 200 | 127 of 200 (target 115 to 130) |
| Fresh set beats 4 chips on every stone | 147 of 200 | 158 of 200 |
| Full skip beats never hits / always hits | 149 / 138 | 156 / 132 |
| Draw first beats take-out first | 94 | 109 |
| Chips a side a match, self play | 2.6 | 2.9 (50 matches) |
| TAKE ONE or BLANK is a real choice | 19 of 100 matches | 24 of 120; blanking better in 17 of 24 with misses counted |

One worn part at a time, 160 matches, before damage compounded: hand 1.6 times as unsteady won 66, 2.4 times 42; stones at
14 kg won 49; weak brooms alone cost the skip nothing (84), which is why tired arms also widen a careless release.

Is the advice in the new clubs' lines true? You, by habit, 80 matches each (tests/what-beats-each-club.mjs):
- Copper Yard, with four worn stones in your set: worn stones first takes 3.5 chips a match, any order 5.1; won 50 against 46.
- Bakers Arch: hitting first won 56, ordinary play 51, drawing first 47.
- Fox Alley: hitting first won 48, ordinary play 42, drawing first 38.
- Chapel Stairs won 30 of the 40 matches it led first; the other three won 41 to 66% of theirs.
The chips are clear. The wins point the right way, but 80 matches can be off by about 9.

## Clearer ice (tried on `trial-clear-ice`; the entrant had it merged into main on Dec 30, for good-9)
Two trial pictures of the same real moment in `.local/trial-pictures/` (not in the repo): `1-final-as-it-looks-now.jpg` from
main before the merge and `2-final-clearer-ice.jpg` from the branch. Match 12, seed 43, end 6 of 8, 3-3 against Bell Tower, six stones,
TAKE ONE 62% (safe) against BLANK IT 49% (risky). That moment no longer comes up since good-10. In picture 1 a sweeper hides the rival's stone 4.
What changed: sweepers a third smaller, stepping aside for stones, paths and the button; stones and paths drawn over
them; SWEPT and UNSWEPT say what the end would come to, from a full slide and the real scoring; the metres are those
between the two rings. While a stone runs, the plan, sound sign, waiting sweepers and energy bar go (the bar comes
back when the pair is nearly done and nothing else needs the space). 82 tests pass; a full match ran on the page.
A sweeper still stood on the button in 1 of 5,724 swept frames.
Checked on main 0e0106e: kit check 19 passed, 0 failed, 6 skipped, 5 left to the site, with the good-7 bundle.

## Dropped: loose granite on the ice (branch `trial-loose-granite`, never merged or pushed)
The entrant decided on Dec 30 to drop it. The branch stays as it is, for the record.
A hit that chips a stone leaves a patch where the two met. A stone crossing it loses 0.04 m/s (0.1 to 0.4 m of run) and turns 0.02 radians the way
it curls; brooms clear it for both sides; every end starts clean. No luck in it, and the aim line and the skip both know.
200 matches each way, same seeds, skip against skip:
| | Without | With |
|---|---|---|
| Chips a side a match | 2.8 ±0.2 | 2.8 ±0.2 |
| Take-outs / draws and freezes / guards | 27% / 49% / 25% | 27% / 48% / 25% |
| Blanks / steals | 4% ±1 / 21% ±3 | 5% ±2 / 20% ±3 |
| Full skip beats never hits / always hits | 153 / 126 of 200 | 153 / 128 of 200 |
| Throws where the skip chose another shot because of it | - | 353 of 8440 (4.2% ±0.4); 5.4% counting only weight or line |
| Thinking on one piece of ice, real code | 222 ms | 270 ms |

Why: it had to change 1 throw in 10 and changes 1 in 24. Granite lies on the ice in only 21% of throws, so half
of those would have to change. A patch strong enough for that would likely stop weight and line from deciding the shot.

Tried and dropped: a skip that throws light and sweeps (78 and 87 of 160, no gain); ice wear with no crowd money (flooding was
worth nothing, and only resting tied with choosing by need, 117 against 124 of 204).

## Standing instructions
- The entrant states they typed the first message themselves, so the prompt origin is "typed".
- In every bundle add: `--notes "Later prompts were drafted by a separate Claude advisor chat, reviewed and pasted by the entrant."`
- Work only in this folder. No subagents. Commit each working step, tag good builds.
- Ask before: creating a GitHub repository, any push, fee, signature or submission, adding a library, deleting files we did
  not make. Never read or print the signing key. Commits use the entrant's GitHub noreply email.
- Upload every session of this build, never edited, none left out. Scan each bundle for personal details and keys and show the entrant.
- Before the first submit write SUBMIT-BY-HAND.md without secrets.

## Done
- Kit downloaded; all 24 files match the published sha256 list. It is in `.local/kit` (not committed).
- vendor/makefun-game.ts is byte for byte the kit's copy. MIT LICENSE, main.ts and a placeholder page are in place.
- Trial bundle made and scanned. Nothing uploaded. Kit check on commit 6958ec4: 15 passed, 2 failed, 8 skipped.
  Transcript checks pass (authorship 100%) except thinking_revised. The two failures are expected before a game exists:
  screenshot_caps (no screenshots yet) and thinking_revised (no file improved in a second step yet).

- Whole match played on the real page with mouse and keys at 768 x 480: 20 throws, no console errors, no stuck turns.

- Trial bundle 2 on tag good-1: kit check 17 passed, 0 failed, 8 skipped, 5 left for submission. Authorship 93.3%. Not uploaded.

- Trial bundle 3 on step 3: kit check 18 passed, 0 failed, 7 skipped, 5 left for submission. Authorship 86.8%. Not uploaded. Scan: no
  e-mail but noreply@anthropic.com, no keys, no user name; the path of one other program of the entrant's shows twice, from a
  list of running programs.
- Two whole matches in a row on the real page with the bills between: 40 throws, no errors, nothing stuck, the winter kept after
  a reload. Slowest rival thought 0.29 s.

## Facts to remember
- MCP server used in this build: `playwright`, a local one. In every bundle add `--mcp "playwright=stdio:npx @playwright/mcp@latest"` (with the quotes)
  and check that the run record lists it.
- Sessions include one page-reading subagent, started before the no-subagents rule and stopped by the entrant. It stays in.
- The session log records effort `medium`, so bundle with `--effort medium`.
- The bundler also takes the entrant's global CLAUDE.md, settings.json and skill files. The rules require instruction files.
- A GitHub entry needs the README badges, the About website and topic, and .makefun/owner.json unless the repository's owner
  is the GitHub login linked to the make.fun account.
- A source-bundle entry is not possible for this build: its anchor line had to be in the session before any code. Enter by GitHub.
- The reward is locked in an escrow, so every entry must be signed with the entrant's own Solana wallet file.
- Close every headless browser a page script opens, even on an error: three left open made each match eight times slower.

- Bundle in a separate command after writing files: the session log records a write only once its command ends.

## Commands
    node tests/play-winters.mjs 8 "by need,by need/never hits" 1001 winters.jsonl     (a habit, then a slash and a way of playing)
    node tests/play-winters.mjs 9 "only rests,by need"      node tests/how-the-clubs-differ.mjs 80
    node tests/what-beats-each-club.mjs 80 "Fox Alley"
    node tests/what-wear-costs.mjs 160 "legs at 0.4"
    node .local/kit/cli/makefun.mjs bundle --repo . --only claude --effort medium --mcp "playwright=stdio:npx @playwright/mcp@latest" --out .local/trial.tar.gz --notes "..."
    node .local/kit-new/cli/makefun.mjs check --kit .local/kit-new --repo . --transcripts .local/trial.tar.gz
    MAKEFUN_OUTPUT_DIR=out node main.ts
    node --test tests/*.test.mjs
    node tests/find-good-moments.mjs cover 3 231 9 "BLANK," waits     (moment, match, first seed, seeds; also hit, result)
    node tests/moments-of-two-stones.mjs 6 1 20 60 full     (match, first seed, seeds, seconds, style)
    node tests/measure-two-stones.mjs 1 30 50     (first seed, matches, seconds at most)
    node tests/measure-slides.mjs
    node tests/serve.mjs                (the game on http://localhost:8090, the throwing page at /tests/throw-test.html)
    node tests/balance.mjs self 60      (also never, always, lean, worn)
    tests/photograph-the-match.js, tests/play-the-page.js, tests/play-a-long-match-in-the-page.js and tests/listen-to-the-page.js run as Playwright page functions while serve.mjs is up
