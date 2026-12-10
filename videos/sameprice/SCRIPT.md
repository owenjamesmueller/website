# SCRIPT — "Same price. One is 5 years old."
Short, 1080×1920, 60 fps, ~27 s, Daniel (eleven_v4) at ~130 wpm. Digits on screen, words in the voice.

## Voice (57 words)
| # | Beat | Spoken (as sent to the voice) | On screen |
|---|---|---|---|
| 1 | hook | Both cost five ninety-nine. | Price tags slam: **$599** under 17e, **$596** under 13 Pro Max. Card: "Same price. One is 5 years old." |
| 2 | age | One is five years old. | Name tags drop in: IPHONE 13 PRO MAX · 2021 / IPHONE 17e · 2026 |
| 3 | ask | Which would you buy? | Scoreboard slides in 0–0. Camera pulls back. |
| 4 | r1 | Round one, speed. The new chip, fifty percent faster. | Phones spin to the screens; app-launch race on both screens; 17e finishes first. "GEEKBENCH 6 · SINGLE-CORE · ≈3,590 vs ≈2,350". Score 1–0. |
| 5 | r2 | Round two, zoom. A real three-x lens. One all. | Phones spin to the backs; push into the 77 mm telephoto; the screens show the same shot at 3× optical vs 2× crop. Score 1–1. |
| 6 | r3 | Round three decides it. Battery. New, the old one wins. | Battery bars race on the screens: 28 H vs 26 H (APPLE RATED, VIDEO). |
| 7 | twist | But used? Eighty percent health. | 13 Pro Max bar drains to ≈22 H EST. ("BACK MARKET MIN. 80% HEALTH"). |
| 8 | payoff | Seventeen e, two to one. | 17e lifts and spins; 13 Pro Max dims. Score 2–1. |
| 9 | cta | Would you buy old, or new? | Comment card + subscribe press; "PART 2 = YOUR MATCHUP · COMMENT IT + SUBSCRIBE"; phones settle back to the frame-0 line-up (loop). |

Hook (yt-script sweep, 21 formulas + iterations, docs/hooks_sweep.txt): best two:
- 100 — "Both cost you $599, but one is 5 years old. Before round 1, which would you buy, and which would you never?" (clunky when spoken)
- 96 — "Both cost you $599, but one is 5 years old. Before round 1, which one would you risk it on?"
Chosen spoken form is the tightened 96 line (fits the first ~4 s at 130 wpm): "Both cost five ninety-nine. One is five years old. Which would you buy?" — plain comparison, matches the title in the first sentence, no shopping-shame wording.

claude-youtube /youtube script, Shorts mode: Grab = line 1–3 (0–4 s); Promise = "three rounds" scoreboard on screen from 3.5 s; Stakes = the price tags; pattern interrupt every 2–3 s (tag slam, name tags, scoreboard, spin, launch race, spin, push, bars, drain, lift); re-hook at ~60% = "Round three decides it" + the "New, the old one wins" twist; CTA after the payoff only.

## Retention-risk map (channel data: "A $20K PC?" 2lQrRq2rlj8 — steepest loss 0–30 %, weakest vs similar Shorts at ~25 % ≈ 6–7 s)
- 0–1 s: phones already moving, tags slam on frame 0. ✅
- 5–8 s (weak window): round 1 lands its result at ~7.5 s with a score tick. ✅
- 13–15 s: score 1–1 + "Round three decides it" re-hook. ✅
- 17–20 s: twist (bar drains) — a reason to stay to the end. ✅

## ✅ checks
| Check | Status |
|---|---|
| Measurable result at frame 0 (price tags, both visible) | ✅ |
| Open loop by ~5 s ("Which would you buy?" + scoreboard 0–0) | ✅ |
| Surprise is news (new 13 Pro Max WINS battery; used one loses) | ✅ |
| Running number (scoreboard, bar race) | ✅ |
| Payoff at 75–90 % ("Seventeen e, two to one" ≈ 80 %) | ✅ |
| Items 2–4 words, ~2 s each | ✅ |
| Talk to the viewer after the payoff ("Would you buy old, or new?") | ✅ |
| Subscribe press + Part 2 = viewer's matchup | ✅ |
| Last frame = frame-0 line-up | ✅ |
| Every number in FACTS.md | ✅ |
