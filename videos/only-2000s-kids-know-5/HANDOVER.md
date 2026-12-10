# HANDOVER — "Only 2000s kids know #5"

22.43 s · 1080×1920 · 60 fps. The video renders on your Mac from the three.js page; the sound effects are a separate file you merge after the render.

## What's in the zip
- `only-2000s-kids-know-5/` — the render project (index.html, compositions/, assets/ incl. voice, models, set props).
- `only-2000s-kids-know-5/only-2000s-kids-know-5_sfx.wav` — the sound-effects track (real recordings, timed to the animation).
- `only-2000s-kids-know-5/only-2000s-kids-know-5_preview.wav` — voice + sound effects, to listen before you render.
- `only-2000s-kids-know-5/thumbnail/thumb.jpg` — the 1080×1920 thumbnail.
- `only-2000s-kids-know-5/stills/` — check frames from this build.
- `PACKAGING.md` (title, description, tags, pinned comment, replies, plan), `SCRIPT.md`, `FACTS.md`, `FACTCHECK.md`.

## Steps, in order
1. Unzip in Downloads:

```
cd ~/Downloads && unzip -o only-2000s-kids-know-5-render.zip
```

2. Render (one command, ~20–40 min on a MacBook):

```
cd ~/Downloads/only-2000s-kids-know-5 && npm run render
```

3. Move the sound file next to the render:

```
mv -f ~/Downloads/only-2000s-kids-know-5/only-2000s-kids-know-5_sfx.wav ~/Downloads/only-2000s-kids-know-5/renders/
```

4. Merge voice + sound effects into the final file (check `which ffmpeg` first; if it's missing: `brew install ffmpeg`):

```
cd ~/Downloads/only-2000s-kids-know-5/renders && ffmpeg -y -i only-2000s-kids-know-5.mp4 -i only-2000s-kids-know-5_sfx.wav -filter_complex "[0:a][1:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.89:level=false[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 320k only-2000s-kids-know-5_final.mp4
```

5. Watch it:

```
open ~/Downloads/only-2000s-kids-know-5/renders/only-2000s-kids-know-5_final.mp4
```

6. Post (PACKAGING.md has everything to paste): title **Only 2000s kids know #5**, the description and tags, then the thumbnail (YouTube app → the Short → Edit → thumbnail → camera roll → `thumbnail/thumb.jpg`).
7. Pin: **I had the Razr. Which one were you? 👇 Part 2 is YOUR gadget, the most-liked one gets made next.** Reply to the first 30–50 comments (ready replies in PACKAGING.md).
8. Thursday Dec 17: Part 2 from the most-liked gadget in the comments.

If a download got renamed (`… (1).wav`), find it with `ls -lt ~/Downloads | grep sfx`.
If you want me to check your render, send a small copy: `ffmpeg -i only-2000s-kids-know-5.mp4 -c:v libx264 -crf 24 -preset slow -c:a aac -b:a 160k only-2000s-kids-know-5_small.mp4`.
