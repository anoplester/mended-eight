# Progress

## Now
Preparation done. Waiting for the entrant's ok on PLAN.md. No game code written.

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

## Facts to remember
- Sessions include one page-reading subagent, started before the no-subagents rule and stopped by the entrant. It stays in.
- The session log records effort `medium`, so bundle with `--effort medium`.
- The bundler also takes the entrant's global CLAUDE.md, settings.json and skill files. The rules require instruction files.
- A GitHub entry needs the README badges, the About website and topic, and .makefun/owner.json unless the repository's owner
  is the GitHub login linked to the make.fun account.
- A source-bundle entry would need the kit's `init` as the first commit of a new repository. This one is set up for GitHub.

- Bundle in a separate command after writing files: the session log records a write only once its command ends.

## Commands
    node .local/kit/cli/makefun.mjs bundle --repo . --only claude --effort medium --out .local/trial.tar.gz --notes "..."
    node .local/kit/cli/makefun.mjs check --kit .local/kit --repo . --transcripts .local/trial.tar.gz
    MAKEFUN_OUTPUT_DIR=out node main.ts

## Open questions
See the end of the last report: noreply address, format changes 1-4 in PLAN.md.
