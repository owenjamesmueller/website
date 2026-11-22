#!/usr/bin/env python3
"""One-step retime from the voice transcript (written fresh for this project).
Reads docs/words.json (Scribe words, pauses already spliced in) + docs/timing_plan.json (beat -> first word index; caption groups).
Writes assets/beats.js, docs/groups.json, every data-duration in index.html + compositions/*.html, the captions (tools/gen_captions.py)
and, unless --no-sfx, the SFX mix (sfx/mix_sfx.py)."""
import json, re, sys, subprocess
from pathlib import Path
root = Path(__file__).resolve().parent.parent
plan = json.loads((root / "docs/timing_plan.json").read_text())
W = [w for w in json.loads((root / "docs/words.json").read_text()) if w["text"].strip() and not w["text"].startswith("[")]
tr, te = plan.get("trim", 0.0), plan.get("tempo", 1.0)
S = lambda i: round((W[i]["start"] - tr) / te, 3); E = lambda i: round((W[i]["end"] - tr) / te, 3)
DUR = round(E(len(W) - 1) + plan.get("tail", 0.4), 2)
B = {"DUR": DUR, "hook": 0.0, **{k: S(i) for k, i in plan["beats"].items()}}
(root / "assets/beats.js").write_text("// Beat table (seconds) from assets/voice.wav via tools/retime.py\nwindow.BEATS = " + json.dumps(B, indent=1) + ";\n")
groups = [[S(idx[0]), E(last), toks, key, [S(i) for i in idx]] for toks, idx, key, last in plan["groups"]]
(root / "docs/groups.json").write_text(json.dumps({"DUR": DUR, "groups": groups}, indent=1))
for f in [root / "index.html", *(root / "compositions").glob("*.html")]:
    if f.exists(): f.write_text(re.sub(r'data-duration="\d+(\.\d+)?"', f'data-duration="{DUR}"', f.read_text()))
subprocess.run([sys.executable, str(root / "tools/gen_captions.py")], check=True)
if "--no-sfx" not in sys.argv and (root / "sfx/mix_sfx.py").exists(): subprocess.run([sys.executable, "mix_sfx.py"], cwd=root / "sfx", check=True)
print(json.dumps(B))
