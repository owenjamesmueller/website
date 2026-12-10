# PACKAGING — "Only 2000s kids know #5"

Channel: technerd (@the_tech_nerd_official). vidIQ credits spent on this video: **20** (5 outliers + 3 × 5 title scores). Balance before: 70.

## 1. yt-viral (+ vidIQ outliers, Shorts, "only 2000s kids remember this tech")
Shared structure of the outliers: an **identity gate** ("only 2000s kids…", "do you remember…") + a **question the viewer answers in the comments**, 15–30 s long. This video uses both: the gate is the title and first line, the question is the CTA, and #5 is hidden so the gate can only be passed by watching to the end.

## 2. Hook (yt-script, 21 formulas, `hookscore.py`) and script (claude-youtube `/youtube script`, Shorts rules)
All 21 lines are in `docs/hooks.txt`. Top two after pushing:
| Line | hookscore | Formula |
|---|---|---|
| "You lose your 2000s card if you never had #5. But which one did you have before 2007?" | **96 STRONG** | The Question |
| "Only 2000s kids know #5. You lose your 2000s card if you never had it. But which one?" | 86 STRONG | The Question |

**Chosen for frame 0 and the first spoken line: your line, "Only 2000s kids know #5."** It scores only 35 on the heuristic (no "you", no stakes word), but it is the title word for word (hook rule 1: match the title in the first sentence), it is the proven outlier format, and the open loop is carried by the picture: #5 is visibly hidden under a cloth and the card says "#5 IS UNDER THE CLOTH". If you want to A/B the stronger line, the 96 line fits as a pinned-comment opener or a second upload's hook (needs a new voice take, ~210 ElevenLabs credits).
Script: see SCRIPT.md (claude-youtube Shorts rules: visual change ≤ 3.4 s, payoff at 83 %, CTA after the payoff, last frame = frame 0).

## 3. Title + thumbnail (yt-package `title.py` + vidIQ score_title, Shorts)
| # | Title | Thumbnail text | title.py | vidIQ |
|---|---|---|---|---|
| **Pick** | **Only 2000s kids know #5** | **I HAD THIS?** | 100/100 | 88 |
| Alt 1 | Did you have all 5 of these? | ONLY 2000s KIDS | 100/100 | 91 |
| Alt 2 | If you had #5, you're a real 2000s kid | WHO REMEMBERS? | 94 (thumb "I HAD THIS?" repeats "had") | 90 |

The pick stays your title: it matches the spoken hook exactly, and the alternates only beat it by 2–3 vidIQ points (within noise). Alt 1 is the one to swap to if the Short stalls in the first 48 h. Thumbnail: `thumbnail/thumb.jpg` (the cabinet with #5 under the cloth, "I HAD THIS?" — tells what the title doesn't: it's about owning them).

## 4. Description, tags, queries (yt-seo)
Queries it should win: **"only 2000s kids know"**, **"2000s tech nostalgia"**, **"zune vs ipod"**.

```
Only 2000s kids know #5 👀 iPod, Razr, DS Lite, PSP… and the one everybody forgot. Which one did YOU have?
2000s tech nostalgia countdown: 5 gadgets from 2004–2006, one shelf.

#1 iPod (5th gen, 2005) · #2 Motorola Razr V3 (2004) · #3 Nintendo DS Lite (2006) · #4 Sony PSP (2005) · #5 Microsoft Zune (2006)

Part 2 is YOUR gadget: comment it, the most-liked one gets made next. Subscribe so you see it drop.

#2000s #nostalgia #shorts

3D models (CC BY, sketchfab.com): "Sony PSP-1000 FREE" by F358 (Denis) · "Nintendo DS Lite" by zombitt · "Ipod - mp3 player" by Stgo Design · "Motorola RAZR V3" by PaulaHumanesDonoso. Zune modelled by technerd. Workbench props: Poly Haven (CC0).
Sounds: Mixkit, Freesound (CC0), Wikimedia Commons (CC0).
```
(No CC BY sound is used, so no sound credit lines are needed; the full list is in `sfx/SFX_CREDITS.md`.)

Tags (disambiguation only): only 2000s kids know, 2000s nostalgia, 2000s tech, zune, microsoft zune, ipod video, ipod 5th generation, motorola razr, razr v3, nintendo ds lite, psp, psp 1000, early 2000s, nostalgia, tech nostalgia

## 5. Comments (yt-comment)
**Pin (your line, kept as you wrote it, plus the Part 2 hook):**
```
I had the Razr. Which one were you? 👇 Part 2 is YOUR gadget, the most-liked one gets made next.
```
Ready replies:
- "PSP came out in 2004!" → `Both right: Japan got it Dec 2004, the US in March 2005. The plate uses the US date.`
- "I had a Zune!!" → `A real one. Brown, black or white? Brown was the one everyone remembers.`
- "You forgot the [Game Boy / BlackBerry / Sidekick]!" → `That's a Part 2 pick. Drop it as its own comment so people can like it, most likes wins.`

Reply to the first 30–50 comments in the first hours; heart every "I had #X" comment.

## 6. Plan (yt-plan)
Assumed (not confirmed, no analytics shared): ~6 h of making time this week; Shorts post best in the evening.
| Day | Format | Working title | Promise | Exists |
|---|---|---|---|---|
| Fri Dec 11 2026 | Short (anchor) | Only 2000s kids know #5 | the forgotten #5 | this project |
| Mon Dec 14 | read comments | — | pick the most-liked gadget | pinned comment |
| Thu Dec 17 2026 | Short (Part 2) | Only 2000s kids know #5 (Part 2: YOUR picks) | the top comment's gadget, credited by name | this engine + cabinet |
If the week goes wrong, drop nothing but delay Part 2 to the weekend; never skip replying to comments on day one.

## Posting checklist
1. Render + merge sound (HANDOVER.md).
2. Title: Only 2000s kids know #5. Description + tags above.
3. Thumbnail: thumbnail/thumb.jpg (YouTube app → the Short → Edit → thumbnail → camera roll; if your account lacks Shorts thumbnails, frame 0 does the job).
4. Pin the comment; reply to the first 30–50.
5. Thursday Dec 17: Part 2 from the most-liked gadget.
