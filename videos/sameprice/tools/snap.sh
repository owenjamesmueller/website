#!/bin/bash
# usage: tools/snap.sh 0.3,5,9 -> contact sheet path + mean luma per frame
cd "$(dirname "$0")/.." && timeout 900 npx hyperframes@0.9.20 snapshot --at "$1" >/dev/null 2>&1
D=$(ls -td .hyperframes/artifacts/snapshots/*/ | head -1)
python3 - "$D" <<'PY'
import sys,glob
from PIL import Image,ImageStat
D=sys.argv[1];fs=sorted(glob.glob(D+'frame-*.png'));W=360;H=640;cols=min(7,len(fs))
s=Image.new('RGB',(W*cols,H*((len(fs)+cols-1)//cols)),'black')
for i,f in enumerate(fs):
  im=Image.open(f).convert('RGB');print(f.split('/')[-1],round(ImageStat.Stat(im.convert('L')).mean[0],1))
  s.paste(im.resize((W,H)),((i%cols)*W,(i//cols)*H))
out='/tmp/sheet_snap.jpg';s.save(out,quality=85);print(out)
PY
