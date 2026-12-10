#!/usr/bin/env python3
"""Retime the whole film from a real voice take, in one step.
Inputs: docs/words.json (ElevenLabs Scribe words of the RAW take: [{text,start,end}], [tags] are skipped)
        docs/timing_plan.json (which word starts each beat, caption groups as word indices; see its _how)
Does:   t = (t_raw - trim) / tempo -> assets/beats.js, docs/groups.json (with per-word times), data-duration in every HTML file,
        compositions/captions.html (tools/gen_captions.py) and, unless --no-sfx, the SFX track (sfx/mix_sfx.py reads beats.js).
Make assets/voice.wav with the same trim/tempo first:
  ffmpeg -y -ss TRIM -i raw_take.mp3 -af "atempo=TEMPO,loudnorm=I=-16:TP=-1.5:LRA=11" -ar 48000 -ac 1 assets/voice.wav"""
import json, re, sys, subprocess
from pathlib import Path
root = Path(__file__).resolve().parent.parent
plan = json.loads((root / "docs/timing_plan.json").read_text())
W = [w for w in json.loads((root / "docs/words.json").read_text()) if w.get("type", "word") == "word" and w["text"].strip() and not w["text"].startswith("[")]
tr, te = plan.get("trim", 0.0), plan.get("tempo", 1.0)
S = lambda i: round((W[i]["start"] - tr) / te, 3); E = lambda i: round((W[i]["end"] - tr) / te, 3)
DUR = round((W[-1]["end"] - tr) / te + plan.get("tail", 0.35), 2)
groups, wt = [], []
for toks, idx, key, last in plan["groups"]:
    groups.append([S(idx[0]), E(last), toks, key]); wt.append([S(i) for i in idx])
(root / "docs/groups.json").write_text(json.dumps({"DUR": DUR, "groups": groups, "wt": wt}, indent=1))
B = {"DUR": DUR, "hook": 0.0, **{k: S(i) for k, i in plan["beats"].items()}}
(root / "assets/beats.js").write_text(f"// One timing table (seconds), from assets/voice.wav via tools/retime.py (trim {tr}, tempo {te}).\nwindow.BEATS = " + json.dumps(B, indent=1) + ";\n")
for f in ["index.html", *[str(p.relative_to(root)) for p in (root / "compositions").glob("*.html")]]:
    p = root / f; s = p.read_text(); p.write_text(re.sub(r'data-duration="\d+(\.\d+)?"', f'data-duration="{DUR}"', s))
subprocess.run([sys.executable, str(root / "tools/gen_captions.py")], check=True)
if "--no-sfx" not in sys.argv: subprocess.run([sys.executable, "mix_sfx.py"], cwd=root / "sfx", check=True)
print("DUR", DUR); print(json.dumps(B))
