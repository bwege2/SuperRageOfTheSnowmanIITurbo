#!/usr/bin/env bash
# Builds the game and packs it for itch.io (HTML game, index.html at the top level). Uploads nothing.
set -euo pipefail
cd "$(dirname "$0")/.."
npx tsc --noEmit
npx vite build --outDir .work/dist --emptyOutDir --logLevel warn
mkdir -p release; rm -f release/super-rage-of-the-snowman-2.zip
(cd .work/dist && zip -q -9 -r ../../release/super-rage-of-the-snowman-2.zip . -x '*.map')
python3 - <<'P'
import os, re, zipfile
z = zipfile.ZipFile('release/super-rage-of-the-snowman-2.zip'); n = [i for i in z.infolist() if not i.is_dir()]
size = os.path.getsize('release/super-rage-of-the-snowman-2.zip') / 1e6; big = max(n, key=lambda i: i.file_size)
html = z.read('index.html').decode(); bad = re.findall(r'(?:src|href)="(/[^"]*|https?://[^"]*)"', html)
mail = [i.filename for i in n if i.filename.endswith(('.js', '.html', '.css', '.json')) and re.search(rb'[\w.+-]+@(?!example)[\w-]+\.(?:org|com|de|net)\b', z.read(i))]
print(f'{len(n)} files (itch allows 1000), {size:.1f} MB packed (500 allowed), largest {big.filename} {big.file_size/1e6:.1f} MB (200 allowed)')
import json
lock = json.load(open('package-lock.json'))['packages']; need = []
def walk(deps):
    for d in deps:
        if d not in need: need.append(d); walk(lock['node_modules/' + d].get('dependencies', {}))
walk(lock['']['dependencies']); texts = z.read('THIRD_PARTY_LICENSES.txt').decode(); missing = [d for d in need if f'\n{d} {lock["node_modules/" + d]["version"]} (' not in texts]
own = z.read('LICENSE.md') == open('LICENSE.md', 'rb').read()
print(f'license texts of {len(need)} foreign parts:', f'MISSING {missing}' if missing else 'all there', '| license of the game:', 'there' if own else 'WRONG')
assert own and not missing
print('absolute paths in index.html:', bad or 'none'); print('files with something like a mail address:', mail or 'none')
assert 'index.html' in [i.filename for i in n] and not bad and len(n) < 1000 and size < 500
P
echo "release/super-rage-of-the-snowman-2.zip is ready. Nothing was uploaded."
