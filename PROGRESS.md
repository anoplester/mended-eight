# Progress

## Now
`good-3` (74c108a) is on GitHub and was submitted for Round 1 on Dec 29 at 22:41 Jakarta; make.fun shows it as finished. It stands.
Done: physics, a full match, the winter between matches, eight rival clubs.
Working towards Round 2 (submit target Jan 1 15:00 Jakarta, cutoff 16:25), in this order:
- A. Small fixes: "/" opened a blank page because the page's scripts did not load from there. Fixed, with a test (tests/page.test.mjs).
- B. A calmer, closer picture. Done, tag good-4. The camera closes in on the house and steps back for aiming. Stones are drawn 1.42
  times life size and set a little apart so contacts still touch (at most a few cm; scoring never uses the drawn places). Called and
  thrown show only while a stone runs, the rack only while choosing. The last-stone card has one number an option: the chance to win
  if you try it, misses counted.
- C. Four more rival clubs, eight in all. Done, tag good-5. Each is met once, then the first four again. A winter saved before this
  loads and goes on (tests/clubs.test.mjs).
- D. Sound made in code. Done, tag good-6: rumble by speed, brushing by strength, knocks by impact, a crowd that cheers, gasps and
  groans. It opens at the first click or key; M or the speaker in the corner mutes it, remembered. Nobody has judged it by ear yet.
- good-7, for Round 2. The main picture is a real choice: match 3 of the kept winter, seed 234, TAKE ONE 63% (safe shot) against
  BLANK IT 44% (risky shot), seven stones in play. It is played from the first stone; from your third stone of end 2 the player throws
  with another hand (`changesMind`), found by tests/find-good-moments.mjs. Swept, it stops 0.10 m from the button and scores; unswept
  it stops short of the house. No condition had to be relaxed. Pictures 2, 3 and 4 come from match 8 of the same winter (seeds 34, none, 25).
  The kept winter was played again with all eight clubs (tests/play-photograph-winters.mjs keep 1).
  Also: TOO CLOSE TO CALL within 2 points; crests and a fixture list on the bills screen; sweepers redrawn as people; a mending
  bench with a jar of your chips, and a cat; signs that repeated the picture are gone. Physics, chips and clubs are unchanged.
  Checked on the page: a full match and its bills, sound, and a winter saved by good-6.
Nothing is pushed, bundled for upload, signed or submitted without the entrant's ok.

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

Clubs against the full skip, 80 matches each, fresh sets, sides swapped (tests/how-the-clubs-differ.mjs):
| Club | Won | Take-outs | Guards | Draws | Freezes | Thrown through | Chips on your stones | Blank ends |
|---|---|---|---|---|---|---|---|---|
| Tannery Row | 36 | 58% | 18% | 21% | 3% | 0% | 3.6 | 48 of 332 |
| Lantern Steps | 22 | 5% | 36% | 57% | 2% | 0% | 1.9 | 1 of 331 |
| Old Ferry | 26 | 8% | 20% | 31% | 40% | 0% | 1.8 | 0 of 331 |
| Bell Tower | 36 | 35% | 8% | 25% | 6% | 27% | 3.4 | 48 of 345 |
| Copper Yard | 35 | 49% | 21% | 26% | 4% | 0% | 7.2 | 45 of 335 |
| Bakers Arch | 26 | 20% | 0% | 77% | 3% | 0% | 3.1 | 13 of 335 |
| Chapel Stairs | 39 | 38% | 24% | 25% | 5% | 7% | 2.7 | 37 of 332 |
| Fox Alley | 37 | 21% | 22% | 52% | 4% | 0% | 2.5 | 9 of 333 |

Is the advice in the new clubs' lines true? You, by habit, 80 matches each (tests/what-beats-each-club.mjs):
- Copper Yard, with four worn stones in your set: worn stones first takes 3.5 chips a match, any order 5.1; won 50 against 46.
- Bakers Arch: hitting first won 56, ordinary play 51, drawing first 47.
- Fox Alley: hitting first won 48, ordinary play 42, drawing first 38.
- Chapel Stairs won 30 of the 40 matches it led first; the other three won 41 to 66% of theirs.
The chips are clear. The wins point the right way, but 80 matches can be off by about 9.

Whole winters, the autopilot skip as player (tests/play-winters.mjs, seeds from 201):
| Habit | Matches won | Won of 4 in the last third |
|---|---|---|
| By need | 314 of 480 (65%) | 2.55 |
| Only rests | 286 of 480 (60%) | 1.82 |
| Only regrinds | 104 of 240 (43%) | 1.25 |
| Only floods | 95 of 240 (40%) | 0.70 |
| Pays nothing | 87 of 240 (36%) | 0.80 |

By need against only rests is likely, not certain, over a whole winter; in the last third it is clear.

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
    node tests/play-winters.mjs 9 "only rests,by need"      node tests/how-the-clubs-differ.mjs 80
    node tests/what-beats-each-club.mjs 80 "Fox Alley"
    node tests/what-wear-costs.mjs 160 "legs at 0.4"
    node .local/kit/cli/makefun.mjs bundle --repo . --only claude --effort medium --mcp "playwright=stdio:npx @playwright/mcp@latest" --out .local/trial.tar.gz --notes "..."
    node .local/kit/cli/makefun.mjs check --kit .local/kit --repo . --transcripts .local/trial.tar.gz
    MAKEFUN_OUTPUT_DIR=out node main.ts
    node --test tests/*.test.mjs
    node tests/find-good-moments.mjs cover 3 231 9 "BLANK," waits     (moment, match, first seed, seeds; also hit, result)
    node tests/measure-slides.mjs
    node tests/serve.mjs                (the game on http://localhost:8090, the throwing page at /tests/throw-test.html)
    node tests/balance.mjs self 60      (also never, always, lean, worn)
    tests/photograph-the-match.js, tests/play-the-page.js and tests/listen-to-the-page.js run as Playwright page functions while serve.mjs is up
