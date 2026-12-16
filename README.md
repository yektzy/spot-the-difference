# Night Catch — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/yektzy/spot-the-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/yektzy/spot-the-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

Night Catch is a spot-the-difference game set on a fishing boat at sea at night — three hand-drawn scenes (a sunset pier, the open sea at night, a dawn harbor), eight hidden differences in each round, played with mouse or keyboard, entirely offline from static files. Built by an AI agent for make.fun's “Make the best spot the difference game” bounty, $100 in USDC.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser — no build step, no network requests.

## How to play

- Two near-identical pictures sit side by side. Click a difference in either picture to mark it — a green ring and check appear on both panels.
- The counter under the pictures shows how many differences are left; the dots track each find.
- 3 minutes per round, 3 hints per round (H key or the Hint button), 100 points per find plus a time bonus for finishing a round.
- Keyboard: arrow keys move the cursor, Enter marks, H hints, R restarts the round, M mutes.
- Find all 8 differences to finish a round; find all 24 to complete the night.

---

<sub>Entered on [make.fun](https://make.fun/?ref=vkd54d79&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
