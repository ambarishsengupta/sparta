"""Checks V1 to V11 of PLAN.md (as amended in section 14). Exit 1 on any failure."""
import sys, re, json, glob, pathlib, collections
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from rtm_lib import compute, evidence_ok, ROOT

rows, X = compute()
PERS, OBS, INS, CL, DEC = X['pers'], X['obs'], X['ins'], X['clusters'], X['dec']
AFF = X['aff']
FR = json.loads((ROOT / 'data/sample_frame.json').read_text())
CODES = {c['id']: c for c in json.loads((ROOT / 'data/codebook.json').read_text())}
FAIL = []


def chk(name, ok, detail=''):
    print(('PASS ' if ok else 'FAIL ') + name + (f': {detail}' if detail and not ok else ''))
    if not ok:
        FAIL.append(name)


cons = [p for p in PERS.values() if p['segment'] != 'SV']
vend = [p for p in PERS.values() if p['segment'] == 'SV']
# V1
ids = sorted(PERS)
chk('V1 57 personas (54 consumer, 3 vendor), unique, synthetic', len(cons) == 54 and len(vend) == 3 and len(ids) == 57 and all(p['synthetic'] is True for p in PERS.values())
    and [p for p in ids if p.startswith('P-C')] == ['P-C%02d' % i for i in range(1, 55)] and [p for p in ids if p.startswith('P-V')] == ['P-V01', 'P-V02', 'P-V03'])
# V2
cc = collections.Counter(p['city'] for p in cons)
quota = {c: n for t in FR['consumer_quota'].values() for c, n in t.items()}
tiers = collections.Counter(p['tier'] for p in cons)
split_ok = all(sum(1 for p in cons if p['segment'] == s and p['tier'] == 'T1') == v[0] and sum(1 for p in cons if p['segment'] == s and p['tier'] == 'T2') == v[1] for s, v in FR['segment_tier_split'].items())
chk('V2 quotas: 32 T1 / 22 T2, city counts, 9 per segment, tier split, all adult men', tiers['T1'] == 32 and tiers['T2'] == 22 and dict(cc) == quota and split_ok
    and all(sum(1 for p in cons if p['segment'] == s) == 9 for s in FR['segment_tier_split']) and all(p['age'] >= 18 and p['gender'] == 'man' for p in cons), f'{tiers} {dict(cc) == quota} {split_ok}')
# V3
idis = sorted(ROOT.glob('idi/IDI-*.md'))
mix = collections.Counter()
good = len(idis) == 12
for f in idis:
    t = f.read_text(encoding='utf-8')
    pid = re.search(r'\| Persona \| (P-[CV]\d+) \|', t).group(1)
    mix[(PERS[pid]['segment'], PERS[pid]['tier'])] += 1
    n = len(re.findall(r'^\| OBS-', t, re.M))
    ok = len(t.split()) >= 1400 and n >= 20 and 'Synthetic research' in t and PERS[pid].get('interviewed') == f.stem
    if not ok:
        print('   ', f.stem, len(t.split()), n)
    good &= ok
t1 = sum(v for (s, t), v in mix.items() if t == 'T1'); t2 = sum(v for (s, t), v in mix.items() if t == 'T2')
chk('V3 12 IDIs: 6 T1 / 6 T2, 10 consumer + 2 vendor, >=1400 words, >=20 observations, disclosure', good and t1 == 6 and t2 == 6 and sum(v for (s, t), v in mix.items() if s == 'SV') == 2, f'{t1} {t2}')
# V4 references
bad = []
for p in PERS.values():
    bad += [(p['id'], c) for c in p['codes'] if c not in CODES]
for o in OBS.values():
    bad += [(o['id'], c) for c in o['codes'] if c not in CODES]
    if o['persona'] not in PERS: bad.append((o['id'], o['persona']))
for i in INS.values():
    bad += [(i['id'], d) for d in i['decisions'] if d not in DEC]
    bad += [(i['id'], a) for a in i['af'] if a not in CL]
for t in AFF['themes']:
    bad += [(t['id'], c) for c in t['clusters'] if c not in CL]
for m in X['em']['maps']:
    bad += [(m['id'], d) for d in m['decisions'] if d not in DEC] + [(m['id'], i) for i in m['insights'] if i not in INS]
    for z in m['zones'].values():
        for b in z:
            for tok in b['ev'].split():
                if not ((tok.startswith('IDI-') and (ROOT / f'idi/{tok}.md').exists()) or tok in PERS):
                    bad.append((m['id'], tok))
ALL_VPC = {}
for cv in X['vpc']['canvases']:
    for blk in cv['blocks'].values():
        for it in blk:
            ALL_VPC[it['id']] = it
for it in ALL_VPC.values():
    bad += [(it['id'], d) for d in it['decisions'] if d not in DEC] + [(it['id'], i) for i in it['insights'] if i not in INS]
    bad += [(it['id'], r) for r in it.get('relieves', []) + it.get('creates', []) + ([it['via']] if 'via' in it else []) if r not in ALL_VPC]
for a in X['vc']['activities']:
    bad += [(a['id'], d) for d in a['decisions'] if d not in DEC] + [(a['id'], i) for i in a['insights'] if i not in INS] + [(a['id'], v) for v in a['vpc'] if v not in ALL_VPC]
for lk in X['vc']['leaks']:
    bad += [(lk['where'], d) for d in lk['decisions'].split() if d not in DEC]
chk('V4 every referenced ID resolves', not bad, str(bad[:8]))
# V5
inc = collections.Counter(o for c in CL.values() for o in c['obs'])
th_of = collections.Counter(c for t in AFF['themes'] for c in t['clusters'])
chk('V5 every note in exactly one cluster; every cluster in exactly one theme; every insight cites a cluster with >=3 notes',
    set(inc) == set(OBS) and all(v == 1 for v in inc.values()) and set(th_of) == set(CL) and all(v == 1 for v in th_of.values())
    and all(i['af'] and sum(len(CL[a]['obs']) for a in i['af']) >= 3 for i in INS.values()))
# V6 V7
gaps = [r['id'] for r in rows if not evidence_ok(r)]
chk('V6/V7 every decision meets its evidence rule (Constraint: note names a source)', not gaps, str(gaps))
chk('V7b Constraint notes name a document', all(re.search(r'BRD|HLD|FDD|CR-001|legal|LICENSE|X-CR1|OI-|ANCP', r['note']) for r in rows if r['driver'] == 'Constraint'))
# V8
pc = collections.Counter(c for p in PERS.values() for c in p['codes'])
low = []
for c, d in CODES.items():
    need = 2 if (d['tension'] or d['side'] == 'vendor') else 3
    if pc[c] < need:
        low.append((c, pc[c]))
chk('V8 codes appear in enough personas (3; tension and vendor codes 2)', not low, str(low))
# V9
bad9 = []
for m in X['em']['maps']:
    ids_ = {t for z in m['zones'].values() for b in z for t in b['ev'].split() if t.startswith('IDI-')}
    if len(ids_) < 2: bad9.append((m['id'], 'idis'))
    for k, z in m['zones'].items():
        if not 5 <= len(z) <= 6: bad9.append((m['id'], k, len(z)))
        for b in z:
            if not b['ev'].strip() or len(b['text']) > 90: bad9.append((m['id'], k, b['text'][:30]))
chk('V9 empathy maps: 5-6 bullets per zone, each with evidence and <=90 chars, >=2 IDI refs', not bad9 and len(X['em']['maps']) == 7, str(bad9[:5]))
# V10
cited = {p for r in rows for p in r['personas']} | {t for m in X['em']['maps'] for z in m['zones'].values() for b in z for t in b['ev'].split() if t in PERS}
idi_dec = {f.stem: sum(1 for r in rows if f.stem in r['idis']) for f in idis}
chk('V10 every persona cited downstream; every IDI supports >=5 decisions', set(PERS) <= cited and all(v >= 5 for v in idi_dec.values()), f'{set(PERS) - cited} {idi_dec}')
# V11
viol = []
for f in ROOT.rglob('*'):
    if not f.is_file() or 'out' in f.relative_to(ROOT).parts[:1]:
        continue
    if f.suffix in ('.csv', '.xlsx', '.xls', '.log', '.tsv'):
        viol.append(str(f))
    if f.stat().st_size > 1_000_000:
        viol.append(str(f) + ' >1MB')
    if f.suffix in ('.json', '.md', '.py'):
        t = f.read_text(encoding='utf-8')
        if len({m for m in re.findall(r'(?<![0-9])0[1-9][0-9]{8}(?![0-9])', t) if not m.startswith('099')}) >= 3:
            viol.append(str(f) + ' article-id pattern')
        if f.suffix in ('.json',) or f.parent.name == 'idi':
            if re.search(r'[\w.]+@[\w.]+\.\w+', t):
                viol.append(str(f) + ' email-like text')
chk('V11 repository safety (no csv/xlsx/log, files <=1MB, no id patterns or emails)', not viol, str(viol[:5]))
print('\nFAILED: ' + ', '.join(FAIL) if FAIL else '\nALL CHECKS PASSED')
sys.exit(1 if FAIL else 0)
