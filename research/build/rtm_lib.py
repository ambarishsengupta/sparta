"""Computes the traceability from the JSON evidence lists. Nothing here is typed by hand."""
import json, pathlib, collections

ROOT = pathlib.Path(__file__).resolve().parents[1]
D = ROOT / 'data'


def jl(name, default=None):
    p = D / name
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else default


def compute():
    dec = {d['id']: d for d in jl('decisions.json')}
    obs = {o['id']: o for o in jl('observations.json')}
    aff = jl('affinity.json')
    clusters = {c['id']: c for c in aff['clusters']}
    theme_of = {cl: t['id'] for t in aff['themes'] for cl in t['clusters']}
    ins = {i['id']: i for i in aff['insights']}
    pers = {}
    import glob
    for f in glob.glob(str(D / 'personas/S*.json')) + [str(D / 'personas/SV.json')]:
        for p in json.loads(open(f, encoding='utf-8').read()):
            pers[p['id']] = p
    em, vpc, vc = jl('empathy.json', {'maps': []}), jl('vpc.json', {}), jl('value_chain.json', {'activities': []})
    # downstream items citing insights / decisions
    items = collections.defaultdict(lambda: {'EM': set(), 'VPC': set(), 'VC': set()})
    for m in em.get('maps', []):
        for d in m.get('decisions', []):
            items[d]['EM'].add(m['id'])
    for canvas in vpc.get('canvases', []):
        for blk in canvas['blocks'].values():
            for it in blk:
                for d in it.get('decisions', []):
                    items[d]['VPC'].add(it['id'])
    for a in vc.get('activities', []):
        for d in a.get('decisions', []):
            items[d]['VC'].add(a['id'])
    for lk in vc.get('leaks', []):
        for d in lk['decisions'].split():
            items[d]['VC'].add('leak:' + lk['where'])
    rows = []
    for did, d in dec.items():
        cited = [i for i in ins.values() if did in i['decisions']]
        cl = sorted({c for i in cited for c in i['af']})
        ob = sorted({o for c in cl for o in clusters[c]['obs']})
        idis = sorted({obs[o]['source'] for o in ob if obs[o]['source'] != 'persona'})
        pp = sorted({obs[o]['persona'] for o in ob})
        segs = sorted({pers[p]['segment'] for p in pp})
        tiers = sorted({pers[p]['tier'] for p in pp})
        rows.append({**d, 'insights': sorted(i['id'] for i in cited), 'themes': sorted({theme_of[c] for c in cl}), 'clusters': cl, 'obs_n': len(ob),
                     'idis': idis, 'personas': pp, 'segments': segs, 'tiers': tiers,
                     'EM': sorted(items[did]['EM']), 'VPC': sorted(items[did]['VPC']), 'VC': sorted(items[did]['VC'])})
    return rows, {'dec': dec, 'obs': obs, 'aff': aff, 'clusters': clusters, 'ins': ins, 'pers': pers, 'em': em, 'vpc': vpc, 'vc': vc}


def evidence_ok(r):
    """Plan V6 / V7: the rule a decision must meet."""
    if r['driver'] == 'Constraint':
        return bool(r['note'].strip())
    if not r['insights']:
        return False
    if r['driver'] == 'Vendor':
        return bool({'IDI-11', 'IDI-12'} & set(r['idis']))
    return bool(r['idis']) or (len(r['personas']) >= 3 and len(r['segments']) >= 2)


if __name__ == '__main__':
    rows, _ = compute()
    bad = [r['id'] for r in rows if not evidence_ok(r)]
    print('rows', len(rows), 'gaps', bad)
    print(collections.Counter(r['driver'] for r in rows))


GROUPS = ['Consumer features', 'Privacy and consent', 'Vendor', 'Engine', 'Platform', 'Out of sample (CR-001)']


def group_of(i):
    k, n = i.split('-')[0], i.split('-')[1]
    if k == 'CR1':
        return GROUPS[5]
    n = int(n) if n.isdigit() else 0
    if k == 'BR':
        if n in (33, 35) or 20 <= n <= 29:
            return GROUPS[1]
        if 30 <= n <= 36:
            return GROUPS[2]
        if n >= 50:
            return GROUPS[3]
        if n in (1, 12, 13, 16, 17) or 40 <= n <= 45:
            return GROUPS[4]
        return GROUPS[0]
    table = {'BO': {1: 4, 2: 2, 3: 2, 4: 0, 5: 4, 6: 3},
             'DL': {1: 4, 2: 4, 3: 1, 4: 1, 5: 4, 6: 1, 7: 4, 8: 2, 9: 3, 10: 3, 11: 4, 12: 4, 13: 4, 14: 4, 15: 4, 16: 1, 17: 3, 18: 4},
             'AD': {1: 4, 2: 4, 3: 4, 4: 4, 5: 4, 6: 3, 7: 4, 8: 4, 9: 3, 10: 3, 11: 3, 12: 3},
             'SC': {1: 4, 2: 4, 3: 1, 4: 0, 5: 2, 6: 2, 7: 1, 8: 3, 9: 3, 10: 3},
             'RK': {1: 0, 2: 0, 3: 1, 4: 1, 5: 4, 6: 2, 7: 1, 8: 3, 9: 3, 10: 3, 11: 3}}
    return GROUPS[table[k][n]]
