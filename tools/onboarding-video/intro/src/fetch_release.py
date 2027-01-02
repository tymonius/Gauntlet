"""Download the official release assets used by the film and verify each SHA-256. usage: fetch_release.py <dir> [all]   ("all" adds every faction component, for the factions film)"""
import json, hashlib, subprocess, pathlib, sys
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); BASE = 'https://github.com/tymonius/Gauntlet/releases/download/v0.7.2/'
def get(name, dest):
    if not dest.exists(): dest.parent.mkdir(parents=True, exist_ok=True); subprocess.run(['curl', '-L', '--fail', '-sS', '--retry', '2', '-o', str(dest)+'.part', BASE+name], check=True); pathlib.Path(str(dest)+'.part').rename(dest)
for n in ('Release_Assets', 'Mod', 'Card_Manifest', 'Territory_Manifest'): get(f'Gauntlet_v0.7.2_TTS_{n}.json', out/f'{n}.json')
m = json.loads((out/'Release_Assets.json').read_text()); assert m['gameVersion'] == 'v0.7.2'
S = 'supplementals/'; extra = {S+'fronts/universal-reference.png', S+'fronts/diplomats-reference.png', S+'reverses/diplomats-proposal-de-escalation.png'}; k = 0
for a in m['assets']:
    f = a['sourceFile']
    if f.startswith(('environment/', 'sheets/', 'backs/', 'territory-sheets/', 'leaders/', S+'trackers/')) or f in extra or (len(sys.argv) > 2 and f.startswith(S)):
        get(a['releaseAsset'], out/f); assert hashlib.sha256((out/f).read_bytes()).hexdigest() == a['sha256'], f; k += 1
print(k, 'official assets verified')
