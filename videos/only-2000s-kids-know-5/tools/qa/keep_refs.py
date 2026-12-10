#!/usr/bin/env python3
"""Keep only the listed contact-sheet indices of refs/<part>/ (sheet order = sorted filenames, charts excluded); others move to refs/_rejected/<part>/.
usage: python3 tools/keep_refs.py <part> 1,5,6,..."""
import sys, os, glob, shutil
part, keep = sys.argv[1], {int(x) for x in sys.argv[2].split(',')}
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'refs', part); rej = os.path.join(d, '..', '_rejected', part); os.makedirs(rej, exist_ok=True)
fs = [f for f in sorted(glob.glob(d + '/*')) if not f.endswith(('.chart', '_sheet.jpg'))]
for i, f in enumerate(fs):
    if i not in keep:
        t = os.path.join(rej, os.path.basename(f))
        if os.path.exists(t): os.remove(t)
        shutil.move(f, rej)
for f in glob.glob(d + "/*.chart"):
    t = os.path.join(rej, os.path.basename(f))
    if os.path.exists(t): os.remove(t)
    shutil.move(f, rej)
print(part, 'kept', len([f for f in glob.glob(d + '/*') if not f.endswith('_sheet.jpg')]))
