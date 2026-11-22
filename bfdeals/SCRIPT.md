# SCRIPT — "Don't buy a GPU this Black Friday" (real vs fake deals, all-white build)

73 words, 32.4 s, voice ~133 wpm (natural words). Voice prompt spells every number and model as spoken (see VOICE.md).

| # | Beat (s) | Caption | Spoken | Picture |
|---|---|---|---|---|
| 1 | hook 0.0 | Don't buy a / graphics card / this Black Friday. | Don't buy a graphics card this Black Friday. | Frame 0: exploded all-white build floating around the Y70, RGB + LCD on, fans spinning, push-in. Hook card "Don't buy the GPU." · RTX 5080 · $999 AT LAUNCH · **$2,199 NOW** |
| 2 | loop open 2.7 | What's a real deal, / and what's fake. | Here's what's a real deal, and what's fake. | Parts sweep out one by one; "$0 SAVED · REAL DEALS ONLY" meter appears |
| 3 | case 5.4 | HYTE Y70. / Wait for $180. | HYTE Y seventy. Wait for one-eighty. | Panoramic glass slides on; label $219.99 · WAIT FOR $180 |
| 4 | board 8.6 | Strix B850. / $50 off. | Strix B eight-fifty. Fifty off. | Board flies in, I/O slides into the rear, seats. ~~$289.99~~ $239.99 · DEAL; meter +$50 |
| 5 | cpu 11.4 | Ryzen 9800X3D. / Lowest in a year. | Ryzen ninety-eight hundred X three D. Lowest in a year. | Close-up: lever out, plate up, CPU drops, plate down, lever locks. ~~$469.99~~ $399.99; meter +$70 |
| 6 | CTA 15.4 (47 %) | Comment your budget. / I'll build it next. | Comment your budget. I'll build it next. | CTA card + subscribe button pressed → SUBSCRIBED |
| 7 | aio 17.8 | Kraken Elite. / $60 off. | Kraken Elite. Sixty off. | AIO flies in, pump on the CPU, radiator up top. ~~$299.99~~ $239.99; meter +$60 |
| 8 | ram 20.0 | Dominator RAM? / Skip it. | Dominator RAM? Skip it. | Two sticks drop in, latches click. $694.99 · SKIP |
| 9 | psu 22.2 | Corsair Shift. / $40 off. | Corsair Shift. Forty off. | Rear view: PSU slides in, cables route. ~~$169.99~~ $129.99; meter $220 |
| 10 | gpu 24.7 | And the RTX 5080? | And the R T X fifty-eighty? | Riser routes; GPU glides in, holds fans-to-camera, turns, seats |
| 11 | payoff 26.9 (83 %) | $2,199. / Launch price? / $999. | Twenty-one ninety-nine. Launch price? Nine ninety-nine. | Payoff card: **$2,199** → LAUNCH $999 · +120 % · NOT A DEAL; verdict spec sheet; REAL DEALS SAVE $220 · GPU +$1,200 |
| 12 | loop 30.7 | So whatever you do… | So whatever you do… | Glass back on, power on, RGB snaps on, burst back into the exploded view → frame 0 "Don't buy…" |

## Checks
| Check | ✅ |
|---|---|
| Frame 0 = moving, lit exploded view + a side-picking claim spoken first ("Don't buy a graphics card…") | ✅ |
| Muted test: hook card reads alone ("Don't buy the GPU." + $999 → $2,199) | ✅ |
| Specific open loop by ~5 s ("what's a real deal, and what's fake") with a live savings meter | ✅ |
| Items 2–4 words + a one-word verdict, recognisable names, no superlatives beyond "lowest in a year" | ✅ |
| Talks to the viewer at ~47 % + Part 2 = the viewer's budget | ✅ |
| Subscribe button pressed on screen right after the spoken CTA | ✅ |
| Payoff as a concrete number at ~83 % ($2,199 vs $999), before/after on the card | ✅ |
| No filler after the payoff; loop line runs mid-sentence into frame 0 | ✅ |
| End card "PART 2 = YOUR BUDGET · COMMENT IT + SUBSCRIBE", gone before the last frame | ✅ |
| Safe zone (tools/safezone.cjs) | ✅ SAFE ZONE OK |
| Collisions (tools/collide.cjs) / clearance (tools/clearance.cjs) | ✅ only bounding-box false positives left (rotated glass pane, rotating load plate, RAM entering its own latches) |

## To post
- **Title (≤ 50):** `Don't buy a GPU this Black Friday ($2,199?!)` (44)
- **Description first line:** `Part 1 of "real deals only" — comment your budget for Part 2.`
- **Pinned comment:** `Part 2 is YOUR budget. Comment it - the most-liked one gets built next with real deals only, and I'll pin your name on it. Subscribe so you see it drop.`
- Reply to the first 30–50 comments; make Part 2 within a week from the top comment.
