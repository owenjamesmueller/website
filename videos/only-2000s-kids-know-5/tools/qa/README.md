# QA tools (from the "$500 vs $5,000 vs $50,000 PC" Short): run them before anything reaches the user
Copy this folder into the project's `tools/qa/`. Needs Playwright + Chromium (pre-installed in the cloud container) and Python with Pillow (+ numpy/scipy/opencv for photo prep).

Scene contract (add to `main.js` / `world.js`):
- `host.__pose(t)`: everything `render(t)` does except drawing.
- `host.__dbg = { THREE, scene, camera, B /* beats */, BL /* [{ grp, cpu, cool, gpus: [], glass, tubes, gpuCab }] */ }`.
- `buildWorld()` returns `parts: { name: () => Object3D }`, used by the part lab.

| Tool | What it does |
|---|---|
| `harvest_refs.py <part> <review-url> ...` | Pulls the product photos from review pages into `refs/<part>/`. Search for real URLs first; never guess them. |
| `ref_sheet.py <part>` | Builds a numbered contact sheet. Then `keep_refs.py <part> 1,4,7` keeps those indices (the rest go to `refs/_rejected`). |
| `sketchfab_fetch.py search "<model>"` / `get <part> <uid>` | Free models of the exact part: CC-BY and CC0 only; `.glb` into `models/<part>/`, credits into `models/CREDITS.md`. |
| `photo_normal.py in.jpg out_n.png` | Makes a normal map from a maker photo. |
| `partlab.cjs views.json` | One part alone on a studio sweep. With `"ref"`, writes `tools/lab/<name>_vs.jpg` (render left, photo right). A view is `{name, part, az, el, fov, rot:[x,y,z] deg, bg, exp, soft, ref}`. |
| `frames.cjs 0.5,3,9 [outdir]` | 3D-only check frames. `outdir` is relative to `tools/`. |
| `interfere.cjs [t] [tol_mm]` | Overlaps between the parts of each assembled build. Only intended joins may remain. |
| `move_collide.cjs [step] [tol_mm]` | Moving-part collisions over the whole film, minus the assembled overlaps at the `n1` beat. The target is 0. |
