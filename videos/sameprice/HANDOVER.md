# HANDOVER: "Same price. One is 5 years old."
28.3 s · 1080×1920 · 60 fps · iPhone 17e ($599 new) vs used iPhone 13 Pro Max ($596). The 17e wins 2–1.

## Do these in order (on your Mac)
1. Download `sameprice-render.zip` (the SFX track is inside it) and `thumbnail_1080x1920.png` from the download page.
2. Unzip, then render (takes a while; Node 18+ needed): `cd ~/Downloads && unzip -o sameprice-render.zip`, then `cd ~/Downloads/sameprice && npm run render`
3. Copy the SFX next to the render: `cp ~/Downloads/sameprice/sfx/sameprice_sfx.wav ~/Downloads/sameprice/renders/`
4. Merge the voice and SFX (the ffmpeg line is on the download page). If ffmpeg is missing, check `which ffmpeg` first.
5. Watch `sameprice_final.mp4` once with sound. Listen-only check before rendering: `sameprice_preview.wav` (voice + SFX).
6. **Re-check both prices** (Apple $599 · Back Market 13 Pro Max 512 GB Excellent ≈ $596). If Back Market moved by more than ~$20, tell me and I'll change the tag.
7. Post with the title, description and tags from PACKAGING.md §3–4.
8. Thumbnail: the Short's edit screen in the YouTube app → thumbnail → camera roll → `thumbnail_1080x1920.png`.
9. Pin the comment from PACKAGING.md §5, then reply to the first 30–50 comments.
10. By Mon Dec 14, choose Part 2 from the most-liked matchup; post it by Thu Dec 17.

## What's in the project
- 3D: two CC-BY Sketchfab phone models (credits in the description), our own screen drawings, the workbench set (Poly Haven CC0 props).
- Checks run here: hyperframes lint (2 accepted warnings), safe zone 0 outside, phone collision check 0, look audit 0 flags, every number in FACTS.md / FACTCHECK.md.
- Sounds: `sfx/sameprice_sfx.wav` (87 cues, about 7 LU under the voice), timed to `assets/beats.js`.
- Download renamed to `sameprice-render (1).zip`? Find it with `ls -lt ~/Downloads | grep sameprice`.
