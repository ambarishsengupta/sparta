"""Phase 1: parse the BRD, FDD, HLD and CR-001 tables into research/data/decisions.json (skeleton).
Driver, notes and evidence are added later by classify() below and by the RTM build."""
import json, re, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
D = ROOT / 'docs'


def rows(path, start_pat, end_pat=None):
    """Table rows (list of cell lists) between a heading matching start_pat and the next heading matching end_pat."""
    txt = (D / path).read_text(encoding='utf-8').split('\n')
    on, out = False, []
    for ln in txt:
        if re.match(start_pat, ln):
            on = True
            continue
        if on and end_pat and re.match(end_pat, ln):
            break
        if on and ln.startswith('|') and not re.match(r'^\|[\s\-|]+\|$', ln):
            out.append([c.strip() for c in ln.strip().strip('|').split('|')])
    return out


def clean(s):
    return re.sub(r'\s+', ' ', s.replace('**', '').replace('`', '')).strip()


def main():
    dec = []

    def add(i, stmt, doc, sec, pri=''):
        dec.append({'id': i, 'statement': clean(stmt), 'source_doc': doc, 'source_section': sec, 'priority': pri,
                    'frs': [], 'driver': None, 'note': '', 'fit': None})

    for r in rows('BRD.md', r'^## 3\.', r'^## 4\.'):
        if r[0].startswith('BO-'):
            add(r[0], r[1], 'BRD', '3')
    for r in rows('BRD.md', r'^## 7\.', r'^## 8\.'):
        if re.match(r'BR-\d\d$', r[0]):
            add(r[0], r[1], 'BRD', '7', r[2])
    for n, r in enumerate([r for r in rows('BRD.md', r'^## 14\.', r'^### Difference') if r[0] != 'Decision'], 1):
        add(f'DL-{n:02d}', r[0], 'BRD', '14 (decisions log)')
    for n, r in enumerate([r for r in rows('BRD.md', r'^## 11\.', r'^## 12\.') if r[0] != 'Area'], 1):
        add(f'SC-{n:02d}', f'{r[0]}: {r[1]} ({r[2]})', 'BRD', '11 (success criteria)')
    for r in rows('BRD.md', r'^## 13\.', r'^## 14\.'):
        if r[0].startswith('RK-'):
            add(r[0], f'{r[1]} Mitigation: {r[2]}', 'BRD', '13')
    for r in rows('HLD.md', r'^## 13\.', r'^## 14\.'):
        if r[0].startswith('AD-'):
            add(r[0], f'{r[1]} (instead of: {r[2]}). Reason: {r[3]}', 'HLD', '13')
    for r in rows('CR-001-womenswear.md', r'^## 2\.', r'^## 3\.'):
        if re.match(r'D\d+$', r[0]):
            add('CR1-' + r[0], f'{r[1]}: {r[2]}', 'CR-001', '2')
    # FDD: every FR row names the BR(s) it traces to
    byid = {d['id']: d for d in dec}
    for line in (D / 'FDD.md').read_text(encoding='utf-8').split('\n'):
        m = re.match(r'^\| (FR-\d+[a-z]?) \|', line)
        if not m:
            continue
        for br in set(re.findall(r'BR-\d\d', line)):
            if br in byid and m.group(1) not in byid[br]['frs']:
                byid[br]['frs'].append(m.group(1))
    return dec


if __name__ == '__main__':
    dec = main()
    out = ROOT / 'research/data/decisions.json'
    old = {}
    if out.exists():
        old = {d['id']: d for d in json.loads(out.read_text())}
    for d in dec:       # keep hand-set fields when re-running
        for k in ('driver', 'note', 'fit'):
            if old.get(d['id'], {}).get(k):
                d[k] = old[d['id']][k]
    out.write_text(json.dumps(dec, indent=1, ensure_ascii=False))
    from collections import Counter
    print(len(dec), Counter(d['id'].split('-')[0] for d in dec), 'BR with FRs:', sum(1 for d in dec if d['frs']))
