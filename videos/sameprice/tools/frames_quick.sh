#!/bin/bash
# 3D-only frames without motion blur: tools/frames_quick.sh 0.1,6,12 [outdir]
cd "$(dirname "$0")/.." && NOMB=1 node tools/frames.cjs "$1" "${2:-shots}"
