"""Captions and readable script from script.json. usage: captions.py <out_dir> [film_dir]"""
import json, sys, pathlib, re
H = pathlib.Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else pathlib.Path(__file__).resolve().parent.parent; S = json.loads((H/'script.json').read_text()); out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); NAME = S.get('file', 'Gauntlet_Introduction')
cues = []
for l in S['lines']:                                   # split long lines at sentence ends, timed by length
    parts = re.findall(r'[^.?]+[.?]', l['text']); groups = []
    for p in (q.strip() for q in parts):
        if groups and len(groups[-1]) + len(p) < 46: groups[-1] += ' ' + p
        else: groups.append(p)
    if len(groups) == 1 and len(groups[0]) > 80:       # longer than two caption lines: break at the most central comma
        a = groups[0]; c = [i+1 for i, x in enumerate(a) if x == ',']
        if c: k = min(c, key=lambda i: abs(i-len(a)/2)); groups = [a[:k], a[k+1:]]
    tot = sum(map(len, groups)); t = l['at']
    for g in groups: d = l['dur']*len(g)/tot; cues.append([t, t+d, g]); t += d
for i, c in enumerate(cues): c[1] = min(c[1]+.45, cues[i+1][0]-.04 if i+1 < len(cues) else c[1]+1)
def wrap(s):
    if len(s) <= 42: return s
    m = min((i for i, c in enumerate(s) if c == ' '), key=lambda i: abs(i-len(s)/2)); return s[:m]+'\n'+s[m+1:]
def ts(t, c): ms = round(t*1000); return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02}{c}{ms%1000:03}'
(out/f'{NAME}.srt').write_text('\n'.join(f'{i+1}\n{ts(a,",")} --> {ts(b,",")}\n{wrap(s)}\n' for i, (a, b, s) in enumerate(cues)))
(out/f'{NAME}.vtt').write_text('WEBVTT\n\n'+'\n'.join(f'{ts(a,".")} --> {ts(b,".")}\n{wrap(s)}\n' for a, b, s in cues))
print(len(cues), 'cues; fastest %.1f chars/s' % max(len(s)/(b-a) for a, b, s in cues))
v = S['voice']; rows = [f"| {int(l['at']//60)}:{l['at']%60:04.1f} | {l['text']} | {l['picture']} |" for l in S['lines']]
(H/'SCRIPT.md').write_text('\n'.join(['# Narration script', '', f"Generated from `script.json`. Rules version {S['gameVersion']}. Voice: {v['voice']} ({v['engine']}).", '', '| Time | Narration | Picture |', '|---|---|---|', *rows]) + '\n')
