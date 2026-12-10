# PACKAGING: "Same price. One is 5 years old."
Short, about 28 s. iPhone 17e (new, $599) vs a used iPhone 13 Pro Max ($596, Back Market). Three rounds; the 17e wins 2–1. Every number is in FACTS.md.

## 1. yt-viral + vidIQ outliers (before the angle was fixed)
- Top outliers in the niche are old-vs-new phone face-offs where the viewer has to pick a side: "Are Newer Phones Just A Scam?" (about 2M views, 27× its channel's median) and "iPhone 6 vs 18 Pro Max" (about 922K, 291×).
- What they share: one plain comparison the viewer already has an opinion on, settled on screen.
- How this video uses it: "same price" makes the comparison fair, the scoreboard keeps it open, and the result (2–1, with the battery twist) gives viewers something to argue about in the comments.
- Risk: the channel's last 10 Shorts are all PC builds, and this is its first phone video.

## 2. Hook (yt-script, 21 formulas: docs/hooks_sweep.txt) + script (claude-youtube /youtube script, Shorts mode)
- Best scored line: 96, "Both cost you $599, but one is 5 years old. Before round 1, which one would you risk it on?" It runs about 6 s spoken, too long for a hook that has to land in the first 4 s.
- Used (spoken): "Both cost five ninety-nine. One is five years old. Which would you buy?" hookscore: **61 WORKABLE** (specificity 90, brevity 100, weakest: ADDRESS).
- One-word fix if you re-voice: "Both cost **you** five ninety-nine…" scores 72 STRONG.
- Full beat table and retention-risk map: SCRIPT.md.

## 3. Title + thumbnail (yt-package, `title.py`)
| # | Title | Thumbnail text | Lint |
|---|---|---|---|
| **Pick** | **Same price. One is 5 years old.** (31 chars) | **$599 / 2021 vs 2026** | 100/100: fits the mobile cut, has a figure, no duplicate words |
| Alt 1 | iPhone 17e vs 13 Pro Max: same price (36) | $599 / WHICH ONE? | 100/100 |
| Alt 2 | Is a used 13 Pro Max better than 17e? (37) | $599 EACH | 100/100: open question |

Thumbnail: `thumbnail/thumbnail_1080x1920.png`. It shows both backs (Sierra Blue triple camera vs white single camera) with their price tags, "$599" huge and "2021 vs 2026" in peach. It reads at 360×640.

## 4. Description + search (yt-seo)
Queries it should win: **iphone 17e vs 13 pro max** · **used iphone vs new iphone same price** · **is the iphone 17e worth it**

```
iPhone 17e vs a used iPhone 13 Pro Max: both cost about $599 today. Speed, zoom and battery, three rounds, one winner.
New $599 (Apple, 256 GB) vs used $596 (Back Market, 512 GB, Excellent), prices checked Dec 10, 2026.

Part 1 of "Same price": Part 2 is YOUR matchup. Comment two devices that cost the same.

Sources: Geekbench 6 single-core (≈3,590 vs ≈2,350); Apple tech specs (13 Pro Max 77 mm 3× telephoto; 17e single 48 MP camera, 2× crop; video playback 28 h vs 26 h); Back Market battery minimum 80% (the ≈22 h figure is an estimate: 28 h × 80%). The app race on screen illustrates the benchmark gap; it is not a measured launch test.

3D models (CC BY 4.0, Sketchfab): "Apple iPhone 13 Pro Max" by DatSketch; "apple iphone 16e" by Maroi Mister Let Me Think Official 3D Studio (same body as the 17e).
Workbench props: Poly Haven (CC0). Sounds: Mixkit (free licence), SoundWeaver (MIT), Karabiner click (CC0).

#iphone17e #iphone13promax #shorts
```
Tags (disambiguation only): iphone 17e, iphone 13 pro max, iphone 17e vs 13 pro max, used iphone, refurbished iphone, back market, iphone battery health, iphone camera zoom, geekbench, budget iphone, old flagship vs new budget, technerd

## 5. Comments (yt-comment)
**Pinned (your line, plus the honest twist and the series ask):**
```
Old flagship > new budget. Fight me 👇 Put a fresh battery in the 13 Pro Max and it wins 2–1. Part 2 is YOUR matchup: comment two things that cost the same, and the most-liked one gets made next.
```
Ready replies (under 30 words each):
1. "Just replace the battery?" → `Then the 13 Pro Max wins round 3: Apple rates it 28 h vs 26 h new. Add the battery cost to its $596 and it's no longer the same price.`
2. "Why 512 GB?" → `That's the 13 Pro Max that costs $596 at Back Market right now. The 256 GB is $465, which is much cheaper than the 17e.`
3. "Software updates?" → `Fair point: the 17e gets years more iOS updates. That's a 4th round we didn't score. Old or new for you?`
Triage on posting day: answer questions (next topics), thank and fix real corrections, heart the good ones, skip bait. Pin the question most people ask; until one appears, pin the line above.

## 6. Plan (yt-plan)
| Day | Format | Working title | Promise | Exists |
|---|---|---|---|---|
| Thu Dec 10 / Fri Dec 11 | Short (this) | Same price. One is 5 years old. | Old flagship vs new budget, settled in 28 s | Done, render it |
| Sat Dec 12 → Mon Dec 14 | Reply to the first 30–50 comments | n/a | Choose Part 2 from the most-liked matchup | Pinned comment |
| **Thu Dec 17** | Short: Part 2 | "Same price" Part 2: YOUR matchup | The top comment's two devices, same three rounds | This project (swap the models + FACTS) |
| Between them | Short (anchor niche) | Your usual PC build | Keeps the PC audience fed if the phone test underperforms | n/a |
About 1 evening to render + post this one; Part 2 is about one session if it's two phones again. If the week goes wrong, drop the extra PC Short first, not Part 2: the subscribe press promised it.

## Posting checklist (paste-ready)
- [ ] Re-check both prices on posting day (Apple $599 · Back Market 13 Pro Max 512 GB Excellent ≈$596)
- [ ] Render, merge SFX (HANDOVER.md), watch once with sound
- [ ] Title: Same price. One is 5 years old.
- [ ] Description + tags from §4
- [ ] Thumbnail: thumbnail/thumbnail_1080x1920.png (Short's edit screen → thumbnail → camera roll)
- [ ] Pin the comment from §5
- [ ] Reply to the first 30–50 comments; choose Part 2 by Mon Dec 14; post it by Thu Dec 17
