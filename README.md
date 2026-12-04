# Undervisited Radar: Rank the Next Roblox Breakout

[![make.fun · u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4](https://make.fun/badge/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4.svg)](https://make.fun/bounty/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4)
[![rank](https://make.fun/badge/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/suoyawangluo/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4)
[![reward](https://make.fun/badge/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/suoyawangluo/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-undervisited-radar-rank-the-next-3384a9d4)

Offline forecaster for the make.fun bounty **"Undervisited Radar: Rank the Next Roblox Breakout"** ($500). It reads one snapshot of Roblox games from `/input/<id>.in` and writes a ranked shortlist of the under-25,000-visit games most likely to pass 100,000 visits within 30 days to `/output/<id>.out`.

## How it works

For each eligible game it estimates the 30-day visit multiplier `M = gain / (30 * L)`, where `L` is the median of the last 5 non-zero daily visits (median-based, so one-day spikes don't inflate the level). A ridge fit on the 12 public practice snapshots gives

```
log M ~ winsorized log-slope + half-median growth + favorites share
        + session length + log days + platform drift + log level
        - spike penalty
```

and each game is scored `z = mu - 0.7 * log(needM)` with `needM = (100000 - visits) / (30 * L)` — the multiplier it would need to break out. Games are ranked by `z`.

The pick count adapts to the week type, read off the platform-wide drift (total daily visits, last 3 days vs first 3 days): drift below 1.10 means a nothing week, so the answer is an empty list (any pick scores 0 there); quiet weeks pick 2, normal weeks 5, viral weeks 10. Extra picks past the breakout count only dilute the score.

## Local results (public examples, official checker)

| case | score | pass (bar) | case | score | pass (bar) |
| --- | --- | --- | --- | --- | --- |
| ex1 | 1.000 | ✓ (1.0) | p07 | 0.589 | ✓ (0.4) |
| p01 | 0.387 | ✗ (0.4) | p08 | 0.597 | ✓ (0.4) |
| p02 | 0.000 | ✗ (0.4) | p09 | 0.494 | ✓ (0.4) |
| p03 | 0.765 | ✓ (0.4) | p10 | 1.000 | ✓ (0.4) |
| p04 | 0.214 | ✗ (0.4) | p11 | 1.000 | ✓ (0.4) |
| p05 | 0.145 | ✗ (0.4) | p12 | 1.000 | ✓ (0.4) |
| p06 | 0.244 | ✗ (0.4) | | | |

8 of 13 pass; every case runs in ~0.15 s (cap 2 s) and is byte-for-byte deterministic across runs.

## Run

```sh
node main.ts   # reads /input/<id>.in, writes /output/<id>.out
```

Node 22+, standard library only, no network.
