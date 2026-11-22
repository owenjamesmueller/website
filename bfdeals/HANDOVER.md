# Handover — "Don't buy a GPU this Black Friday" (bfdeals)

Everything here was built fresh for this video (no engine). Do these in order on your Mac:

1. **Unzip** `bfdeals-render.zip` into Downloads.
2. **Render** (about 10–20 min): `cd ~/Downloads/bfdeals && npm run render` → `renders/bfdeals.mp4`.
3. **Move the sound effects** into the renders folder: `mv -f ~/Downloads/bfdeals_sfx.wav ~/Downloads/bfdeals/renders/`
   (if the download got renamed, find it with `ls -lt ~/Downloads | grep sfx`).
4. **Merge** voice + SFX (needs ffmpeg: check with `which ffmpeg`), then open the final file.
5. **Listen first if you like:** `bfdeals_preview.wav` is voice + SFX without the picture.
6. **Re-check prices on posting day** (FACTS.md has sources and confidence). Most likely to move:
   - 9800X3D $399.99 needs Newegg code BFF36, which reportedly ends Nov 24;
   - Kraken Elite $239.99 and RM850x Shift $129.99 are low confidence;
   - RTX 5080 $2,199 is the cheapest new card on Newegg.

   If one changed, edit the label plates in `index.html`, the rows in `compositions/cards.html` and `SAVE` in `compositions/tracker.html`. The spoken numbers would then need a new voice line.
7. **Post** with the title, description line and pinned comment from SCRIPT.md. Reply to the first 30–50 comments.
8. **Thumbnail:** `bfdeals_thumb.jpg`. In the YouTube app: the Short's edit screen → thumbnail → camera roll. If custom Shorts thumbnails aren't available on your account, frame 0 is built to do the same job.
9. **Part 2:** build the top-voted budget within a week, "real deals only".
10. **No API keys were pasted in chat this time**, so there's nothing to revoke.
