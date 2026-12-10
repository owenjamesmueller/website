#!/usr/bin/env python3
"""Build a sound-effects library from Openverse (api.openverse.org: CC-licensed audio, mostly Freesound).
  python3 tools/openverse_sfx.py [out_dir=sfx/ov] [per_query=3]
Searches each palette folder's queries (commercial-use licences only: CC0 first, then CC BY; never NC/ND),
keeps short clean hits, downloads the HQ preview, converts to 48 kHz WAV with the lead-in silence trimmed and the peak
normalised to -1 dBFS, and writes <out>/<folder>/ov-<freesoundid>-<slug>.wav + <out>/CREDITS.md + <out>/credits.json.
CC BY files must be credited in the video description: CREDITS.md has the lines ready to paste.
The folders match the 3dpeachworld palette (whoosh, swish, snap, tap, ui, counter, payoff, impact, power), so
mix_sfx.py works with SFX_LIB=<out> (palette.json is copied in)."""
import json, os, re, subprocess, sys, shutil, pathlib, urllib.parse

OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "sfx/ov")
PER = int(sys.argv[2]) if len(sys.argv) > 2 else 3
# folder: (queries, max duration ms, min duration ms)
WANT = {   # this video: one real recorded sound per item's moment
    "wheel":   (["ipod click wheel", "scroll wheel click", "mouse wheel scroll", "ratchet click small", "clicking wheel"], 2500, 60),
    "flip":    (["flip phone open", "flip phone close", "cell phone flip", "phone snap shut", "mobile phone open close"], 2000, 60),
    "hinge":   (["nintendo ds", "game console open", "plastic hinge click", "compact case open", "plastic lid open"], 2000, 60),
    "switch":  (["slide switch", "power switch click", "toggle switch", "handheld console button", "game console button"], 1200, 30),
    "cloth":   (["cloth whoosh", "fabric pull", "sheet pull", "cloth swish", "fabric rustle"], 2500, 250),
    "payoff":  (["soft chime", "warm chime", "glockenspiel", "bell ding", "success chime"], 3000, 300),
    "snap":    (["plastic click", "latch click", "plastic snap", "button click", "switch click"], 1200, 30),
    "tap":     (["tap wood", "plastic on wood", "small knock", "object set down"], 900, 30),
    "swish":   (["swish", "swipe", "quick swoosh", "air swish"], 1200, 120),
    "ui":      (["ui click", "pop", "mouse click", "notification pop"], 1000, 30),
}
API = "https://api.openverse.org/v1/audio/"

def curl(url, out=None):
    args = ["curl", "-sfL", "--retry", "3", "--max-time", "30", url] + (["-o", str(out)] if out else [])
    r = subprocess.run(args, capture_output=True); import time; time.sleep(1.2)   # anonymous API: max 20 results/page, be gentle
    if r.returncode: raise RuntimeError(f"curl {r.returncode} {url}")
    return r.stdout

def search(q):
    qs = urllib.parse.urlencode({"q": q, "license_type": "commercial", "page_size": 20})
    return json.loads(curl(f"{API}?{qs}"))["results"]

def to_wav(src, dst):
    # trim lead-in silence (-50 dB), mono->stereo kept as is, 48 kHz 24-bit, peak to -1 dBFS (two passes: measure, then gain)
    tmp = dst.with_suffix(".tmp.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.005",
                    "-ar", "48000", "-c:a", "pcm_s24le", str(tmp)], check=True)
    vol = subprocess.run(["ffmpeg", "-i", str(tmp), "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = re.search(r"max_volume: (-?[\d.]+) dB", vol); g = -1.0 - float(m.group(1)) if m else 0.0
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-af", f"volume={g:.2f}dB", "-c:a", "pcm_s24le", str(dst)], check=True); tmp.unlink()

def main():
    OUT.mkdir(parents=True, exist_ok=True); credits, seen = [], set()
    cache = OUT / ".src"; cache.mkdir(exist_ok=True)
    for folder, (queries, dmax, dmin) in WANT.items():
        (OUT / folder).mkdir(exist_ok=True); got = 0
        for q in queries:
            if got >= 4: break                                   # enough for this folder
            try: res = search(q)
            except Exception as e: print("search failed", q, e); continue
            BAD = re.compile(r"sword|door|car |car_|gun|shot|scream|voice|speech|laugh|music|song|loop|ambien|field|rain|dog|cat|bird", re.I)
            res = [r for r in res if not BAD.search(r.get("title") or "") and r.get("license") in ("cc0", "by") and r.get("url") and r.get("duration") and dmin <= r["duration"] <= dmax and r["id"] not in seen]
            res.sort(key=lambda r: (r["license"] != "cc0", r["duration"]))          # CC0 first (no credit needed), then the shortest
            n = 0
            for r in res:
                if n >= PER: break
                fsid = re.search(r"/(\d+)_\d+-hq", r["url"]); fsid = fsid.group(1) if fsid else r["id"][:8]
                slug = re.sub(r"[^a-z0-9]+", "_", r["title"].lower()).strip("_")[:40] or "sfx"
                dst = OUT / folder / f"ov-{fsid}-{slug}.wav"
                if not dst.exists():
                    src = cache / (r["id"] + "." + (r.get("filetype") or "mp3"))
                    try: curl(r["url"], src); to_wav(src, dst)
                    except Exception as e: print("skip", r["title"], e); continue
                seen.add(r["id"]); n += 1; got += 1
                credits.append({"file": str(dst.relative_to(OUT)), "title": r["title"], "creator": r.get("creator"), "license": r["license"],
                                "license_version": r.get("license_version"), "license_url": r.get("license_url"), "source": r.get("foreign_landing_url"),
                                "provider": r.get("provider"), "query": q, "duration_ms": r["duration"]})
        print(f"{folder}: {got} files", flush=True); json.dump(credits, open(OUT / "credits.json", "w"), indent=1)   # saved as it goes
    json.dump(credits, open(OUT / "credits.json", "w"), indent=1)
    by = [c for c in credits if c["license"] == "by"]
    lines = ["# Sound credits (Openverse)", "", f"{len(credits)} sounds: {len(credits) - len(by)} CC0 (no credit needed), {len(by)} CC BY (credit required).", "",
             "Paste into the video description (only the CC BY files you actually used need a line):", ""]
    lines += [f"- \"{c['title']}\" by {c['creator']} ({c['source']}), CC BY {c['license_version']}" for c in by]
    lines += ["", "All files:", ""] + [f"- `{c['file']}`: \"{c['title']}\" by {c['creator']}, {c['license'].upper()} {c['license_version']}, {c['source']}" for c in credits]
    open(OUT / "CREDITS.md", "w").write("\n".join(lines) + "\n")
    pal = next(iter(pathlib.Path("/root/.claude/skills").glob("**/3dpeachworld/sfx/palette.json")), None)
    if pal: shutil.copy(pal, OUT / "palette.json")
    shutil.rmtree(cache, ignore_errors=True)
    print("wrote", OUT / "CREDITS.md")

if __name__ == "__main__": main()
