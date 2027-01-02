"""Render textures for the factions film, from OFFICIAL v0.7.2 release faces.

Uses the introduction's method: each released face is enlarged 3x and only the fine detail
lost at release resolution is added back, from the original repository painting, inside its
illustration window. Trackers, references, Deeds and sealed or completed reverses are the
released faces enlarged. Nothing is redrawn.   usage: prepare_textures.py <repo> <cache> <out>
"""
import sys, pathlib, numpy as np, cv2
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2]/'intro'/'src'))
import prepare_textures as P
repo, cache, out, A, K = P.repo, P.cache, P.out, P.A, P.K
F, R = cache/'supplementals/fronts', cache/'supplementals/reverses'
art = lambda p: P.rd(next(q for q in (repo/A).glob(p + '.*') if q.suffix in ('.png', '.jpg')))
def plain(n, im):
    b = cv2.resize(im, None, fx=K, fy=K, interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
    P.save(n, np.clip(b + .5*(b - cv2.GaussianBlur(b, (0,0), 2.2)), 0, 255).astype(np.uint8))
def rich(n, face, a, patch):
    im, v = P.enhance(face, art(a), patch); print(n, round(float(v), 3)); P.save(n, im)
job = sys.argv[4] if len(sys.argv) > 4 else 'all'; want = lambda j: job in ('all', j)
CARDS = {'military': {'invasion': 160, 'give-chase': 157}, 'financiers': {'capital-gains': 214, 'compound-interest': 215, 'speculation': 224},
  'intelligence': {'spies': 240, 'assassins': 228, 'reconnaissance': 236}, 'mystics': {'dark-omens': 246, 'fate-s-toll': 247, 'grave-ward': 248, 'necromancy': 250},
  'inquisition': {'accusation': 258, 'confession': 262}}
if want('cards'):
    for f, cs in CARDS.items():
        for n, tid in cs.items(): rich('card-' + n, P.cell('Card_Manifest.json', tid), f'{f}/{n}', (50,80,350,250))
TERR = {'poisonous-gas': 'Poisonous Gas', 'garrison': 'Garrison', 'ruined-storehouse': 'Ruined Storehouse', 'field-hospital': 'Field Hospital', 'high-ground': 'High Ground',
  'old-battlefield': 'Old Battlefield', 'training-grounds': 'Training Grounds', 'toll-bridge': 'Toll Bridge', 'arena-spoils-of-war': 'Arena: Spoils of War', 'arena-grand-melee': 'Arena: Grand Melee'}
if want('terr'):
    import json; ids = {c['name']: c['ttsCardId'] for s in json.loads((cache/'Territory_Manifest.json').read_text())['sheets'] for c in s['cards']}
    for n, name in TERR.items(): rich('terr-' + n, cv2.rotate(P.cell('Territory_Manifest.json', ids[name]), cv2.ROTATE_90_COUNTERCLOCKWISE), 'territories/' + n, (60,70,500,160))
if want('comp'):
    for n in ['blood', 'consecration', 'crossing', 'echoes', 'equivalence', 'shattering']:
        rich('rite-' + n, P.rd(F/f'mystics-rite-{n}.png'), f'mystics/rites-and-rituals/rite-of-{n}', (50,110,350,240)); plain('done-' + n, P.rd(R/f'mystics-rite-{n}.png'))
    rich('ritual', P.rd(F/'mystics-ritual-of-ascension.png'), 'mystics/rites-and-rituals/ritual-of-ascension', (50,105,350,210)); plain('ritual-back', P.rd(R/'mystics-ritual-of-ascension.png'))
if want('prop'):
    for n in ['ultimatum', 'de-escalation', 'capitulation', 'open-channels', 'mutual-disarmament', 'prisoner-exchange', 'rebuilding-pact', 'orderly-withdrawal', 'diplomatic-recognition']:
        f = P.rd(F/f'diplomats-proposal-{n}.png')
        try: rich('prop-' + n, f, 'diplomats/proposals/' + n, (50,110,350,240))
        except StopIteration: print(n, 'no separate painting: released face as is'); plain('prop-' + n, f)
        plain('treaty-' + n, P.rd(R/f'diplomats-proposal-{n}.png'))
    for n, p in {'deed': F/'financiers-deed.png', 'ledger': F/'financiers-capital-ledger.png', 'ref-financiers': F/'financiers-reference.png', 'ref-missions': F/'intelligence-mission-reference.png',
      'ref-operations': F/'intelligence-operations-reference.png', 'ref-mystics': F/'mystics-reference.png', 'ref-doctrine': F/'inquisition-doctrine-reference.png', 'ref-purge': F/'inquisition-purge-reference.png', 'ref-diplomats': F/'diplomats-reference.png',
      'trk-command': cache/'supplementals/trackers/military-command-tracker.png', 'trk-influence': cache/'supplementals/trackers/diplomats-influence-tracker.png', 'trk-capital': cache/'supplementals/trackers/financiers-capital-limit-tracker.png',
      'trk-intel': cache/'supplementals/trackers/intelligence-intel-tracker.png', 'trk-progress': cache/'supplementals/trackers/intelligence-operation-progress-tracker.png', 'trk-conviction': cache/'supplementals/trackers/inquisition-conviction-tracker.png'}.items(): plain(n, P.rd(p))
