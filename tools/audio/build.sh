#!/usr/bin/env bash
# Sounds, voices and announcer from nothing: render, encode, check. Music is imported with music.mjs.
# usage: tools/audio/build.sh [block ...]   without a block: everything but speech (see sfx/blocks)
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/sfx"
for t in node ffmpeg flite espeak-ng; do command -v "$t" >/dev/null || { echo "missing program: $t" >&2; exit 1; }; done
blocks=("$@")
# slow ones first, so that the four processes are busy until the end
[ ${#blocks[@]} -gt 0 ] || blocks=(crowd parts comedy system hits move ui air_snow sequel)
printf '%s\n' "${blocks[@]}" | xargs -P 4 -I{} nice -n 10 node render.js {}
nice -n 10 node encode.js
nice -n 10 node check.js
