"""Assigns every observation to exactly one affinity cluster by its primary (first) code; writes obs lists into data/affinity.json."""
import json, pathlib, collections
ROOT = pathlib.Path(__file__).resolve().parents[1]
aff = json.loads((ROOT / 'data/affinity.json').read_text())
obs = json.loads((ROOT / 'data/observations.json').read_text())
by_code = {}
for c in aff['clusters']:
    c['obs'] = []
    for k in c['codes']:
        by_code[k] = c
for o in obs:
    by_code[o['codes'][0]]['obs'].append(o['id'])
    o['cluster'] = by_code[o['codes'][0]]['id']
(ROOT / 'data/affinity.json').write_text(json.dumps(aff, indent=1, ensure_ascii=False))
(ROOT / 'data/observations.json').write_text(json.dumps(obs, indent=1, ensure_ascii=False))
print({c['id']: len(c['obs']) for c in aff['clusters']})
