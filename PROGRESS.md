# Progress

## Now
Step 2 (one full match against the rival skip) is built. The entrant has not play-tested anything; play tests are optional.
Wait for their ok before step 3 (between matches). Nothing has been submitted.

## Balance, Dec 29, real rival, 200 matches a comparison, sides swapped (tests/balance.mjs and friends)
Before = stand-in skips, chips from 0.9 / 1.7 m/s, guards safe until the 4th.
| | Before | Now |
|---|---|---|
| Full skip beats never hits | 196 of 200 | 149 of 200 |
| Full skip beats always hits | 30 of 200 | 138 of 200 |
| Draw first beats take-out first | - | 94 of 200 |
| Chips a side a match | 15.4 | 2.6 (100 self-play matches), target was 3 to 5 |
| Hammer scores / steals / blanks | - | 74.0% / 20.7% / 5.3% (another 100 matches: blanks 2.4%) |
| Points an end, hammer / other | 1.44 / 0.49 | 1.28 / 0.26 |
| Freshest stone picked, when there was a choice | - | 923 of 1442 |
| Fresh set beats 2 chips on every stone | - | 102 of 200: two chips do not hurt yet |
| Fresh set beats 4 chips on every stone | - | 147 of 200 |
| TAKE ONE or BLANK is a real choice | - | 19 of 100 matches; blanking wins more often after all 20 |
| Plan made when played for, with hammer | - | SCORE TWO 108 of 211, BLANK 38 of 251 |
| Plan made when played for, without | - | SCORE TWO 14 of 216, STEAL 43 of 211, BLANK 44 of 88 |
- Rules tried and dropped: all stones safe until the 6th (no blanks possible), all safe until the 4th (blanks 1.0%).
- Sweepers: a full sweep costs about 30%; they get 12% back after each stone and 35% between ends.
- Slowest stone for the rival: 0.93 s with 8 lanes running in Node, 0.27 s of thinking in the page.
- The autopilot with the same hand as the rival won 17 of 32 seeded matches through the page's own turn flow.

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

## Facts to remember
- MCP server used in this build: `playwright`, a local one. In every bundle add `--mcp "playwright=stdio:npx @playwright/mcp@latest"` (with the quotes)
  and check that the run record lists it.
- Sessions include one page-reading subagent, started before the no-subagents rule and stopped by the entrant. It stays in.
- The session log records effort `medium`, so bundle with `--effort medium`.
- The bundler also takes the entrant's global CLAUDE.md, settings.json and skill files. The rules require instruction files.
- A GitHub entry needs the README badges, the About website and topic, and .makefun/owner.json unless the repository's owner
  is the GitHub login linked to the make.fun account.
- A source-bundle entry would need the kit's `init` as the first commit of a new repository. This one is set up for GitHub.

- Bundle in a separate command after writing files: the session log records a write only once its command ends.

## Commands
    node .local/kit/cli/makefun.mjs bundle --repo . --only claude --effort medium --mcp "playwright=stdio:npx @playwright/mcp@latest" --out .local/trial.tar.gz --notes "..."
    node .local/kit/cli/makefun.mjs check --kit .local/kit --repo . --transcripts .local/trial.tar.gz
    MAKEFUN_OUTPUT_DIR=out node main.ts
    node --test tests/*.test.mjs
    node tests/measure-slides.mjs
    node tests/serve.mjs                (the game on http://localhost:8090, the throwing page at /tests/throw-test.html)
    node tests/balance.mjs self 60      (also never, always, lean, worn)
    tests/photograph-the-match.js and tests/play-the-page.js run as Playwright page functions while serve.mjs is up
