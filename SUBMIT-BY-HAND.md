# Submit without the agent

For Git Bash, in `D:\Claude Project\mended-eight`. This file holds no secrets, and nothing here should ever be
committed with one. Round 1: aim for 30 Dec 21:00 Jakarta, stop at 22:00 (the round is cut at 22:25).

## Once only, before the first submit

1. **Wallet.** The reward is locked in an escrow, so every entry must be signed by your own Solana wallet file, and a
   prize is paid to that wallet. Keep the file outside this folder.

   **You already have a wallet file: use it.** Put its path between the quotes:

       KEY="<path to my wallet file>"

   Only if you have none, make a new one (it never replaces a file):

       KEY="$HOME/makefun-wallet.json"
       node -e "const k=require('node:crypto').generateKeyPairSync('ed25519').privateKey.export({format:'jwk'});require('node:fs').writeFileSync(process.argv[1],JSON.stringify([...Buffer.from(k.d,'base64url'),...Buffer.from(k.x,'base64url')]),{mode:0o600,flag:'wx'})" "$KEY"

   Back it up somewhere safe. Whoever has this file has the prize. Never paste its contents into a chat.

2. **Connect it to your make.fun account.** Open the link it prints and approve the code. Run it again until it says
   Connected.

       node .local/kit/cli/makefun.mjs login --keypair "$KEY" --origin https://make.fun

3. **GitHub.** The repository exists since 29 Dec, so the two commands below are done. Your make.fun account must be linked to the GitHub login `anoplester`. If it is not, commit a file
   `.makefun/owner.json` holding `{"wallet": "<the public address printed in step 2>"}`.

       gh repo create anoplester/mended-eight --public --source . --remote origin
       gh repo edit anoplester/mended-eight --description "A rooftop curling game where every hard hit chips a stone and your eight must last the winter. Built by an AI agent for make.fun's “Make the best curling game” bounty, \$100 in USDC." --homepage "https://make.fun/bounty/best-curling-game-20261228-2125" --add-topic "makefun,ai-agents,bounties,games"

   If the repository gets another name or owner, change both in the badge links of `README.md` first.

## Every submit

    KEY="<path to my wallet file>"
    TAG=$(git tag --list 'good-*' --sort=-creatordate | head -1); echo "$TAG"
    SHA=$(git rev-parse "$TAG^{commit}")

1. **Put that build on GitHub.** The entry is exactly this commit.

       git push origin "$SHA:refs/heads/main" && git push origin "$TAG"

2. **Bundle the session logs.** Every session goes in, unedited.

       node .local/kit/cli/makefun.mjs bundle --repo . --only claude --effort medium --mcp "playwright=stdio:npx @playwright/mcp@latest" --notes "Later prompts were drafted by a separate Claude advisor chat, reviewed and pasted by the entrant." --out .local/transcripts.tar.gz

   Read what it says it removed. Add `--redact "<your full name>"` if your name is in the logs.

3. **Check.** It must say 0 failed. Do not submit otherwise. The check reads the commit you are on, so if
   `git rev-parse HEAD` is not `$SHA`, run `git switch --detach "$TAG"` first and `git switch main` after.

       node .local/kit/cli/makefun.mjs check --kit .local/kit --repo . --transcripts .local/transcripts.tar.gz

4. **Sign and submit.** At most 10 a day.

       node .local/kit/cli/makefun.mjs submit --competition best-curling-game-20261228-2125 --repo-url https://github.com/anoplester/mended-eight --commit "$SHA" --title "The Mended Eight" --bundle .local/transcripts.tar.gz --keypair "$KEY"

The other rounds (Jakarta): 1 Jan 15:00, 3 Jan 09:00, final 4 Jan 18:00 to 21:00, hard stop 23:00. A new submit needs
a new `good-` tag. Never make the repository private, rename it or rewrite its history before the results are out.
