"""Reads the coded-observation tables of the 12 IDI logs plus persona-profile notes -> data/observations.json,
and writes idi/INDEX.md and deliverables/02-IDI-Logs.md."""
import re, json, glob, pathlib, collections

ROOT = pathlib.Path(__file__).resolve().parents[1]
CODES = {c['id']: c for c in json.loads((ROOT / 'data/codebook.json').read_text())}
PERS = {}
for f in sorted(glob.glob(str(ROOT / 'data/personas/S*.json'))) + [str(ROOT / 'data/personas/SV.json')]:
    for p in json.loads(open(f, encoding='utf-8').read()):
        PERS[p['id']] = p


def parse_idi(path):
    txt = path.read_text(encoding='utf-8')
    idi = path.stem
    pid = re.search(r'\| Persona \| (P-[CV]\d+) \|', txt).group(1)
    sec = txt.split('## Coded observations')[1].split('## Researcher summary')[0]
    out = []
    for ln in sec.split('\n'):
        if not ln.startswith('| OBS-'):
            continue
        c = [x.strip() for x in ln.strip().strip('|').split('|')]
        codes = [x.strip() for x in c[3].split(',')]
        for k in codes:
            assert k in CODES, (c[0], k)
        out.append({'id': c[0], 'source': idi, 'persona': pid, 'time': c[1], 'text': c[2], 'codes': codes, 'emotion': c[4], 'implication': c[5]})
    words = len(txt.split())
    return pid, out, words, txt


def main():
    obs, idx, words = [], [], {}
    logs = {}
    for f in sorted((ROOT / 'idi').glob('IDI-*.md')):
        pid, o, w, txt = parse_idi(f)
        obs += o; words[f.stem] = w; logs[f.stem] = (pid, o, txt)
    n_idi = len(obs)
    for pid, p in PERS.items():
        if p.get('interviewed'):
            continue
        for k, fr in enumerate(p['frustrations'][:2], 1):
            obs.append({'id': f"OBS-{pid.replace('-', '')}-{k:02d}", 'source': 'persona', 'persona': pid, 'time': '', 'text': fr['text'],
                        'codes': [fr['code']], 'emotion': '', 'implication': 'From the persona profile (frustration).'})
    ids = [o['id'] for o in obs]
    assert len(ids) == len(set(ids)), 'duplicate OBS id'
    (ROOT / 'data/observations.json').write_text(json.dumps(obs, indent=1, ensure_ascii=False))
    print('observations:', n_idi, 'from IDIs +', len(obs) - n_idi, 'from persona profiles; IDI words:', words)
    # INDEX.md
    L = ['# IDI index', '', '> Synthetic research: fictional composite personas and simulated interviews written for the course exercise. Not real participants.', '',
         'Twelve interviews: 10 consumers (5 in Tier 1, 5 in Tier 2) and 2 vendors (1 Tier 1, 1 Tier 2). Personas were chosen so that between them the interviews cover every consumer segment and every need, pain and attitude code in `data/codebook.json`. `P-V03` was not interviewed and informs the vendor maps from the persona profile only.', '',
         '| IDI | Persona | Segment | City (tier) | Why this persona | OBS | Codes covered |', '| --- | --- | --- | --- | --- | --- | --- |']
    WHY = {'IDI-01': 'Heaviest duplicate-buying pain; low-storage phone; Google sign-in', 'IDI-02': 'T2 student on weak data; Hindi; no bills from local shops', 'IDI-03': 'Fastest decisions, travel, many duplicates; receipts and currency',
           'IDI-04': 'Strongest privacy distrust; wedding season; stitched kurtas', 'IDI-05': 'Classic "nothing to wear"; learns from reasons', 'IDI-06': 'T2 teacher who needs Hindi and plain explanations',
           'IDI-07': 'Textile family; stitched, unbranded festive wardrobe', 'IDI-08': 'Durga Puja planner; wants sharing and inspiration', 'IDI-09': 'Power user who quit his own spreadsheet; condition and unlock',
           'IDI-10': '40+ principal; Marathi, simplicity, verifiable privacy', 'IDI-11': 'D2C merchandiser; ownership and wishlist gaps; coverage', 'IDI-12': 'Small-town retailer on credit; regional, size and season cuts'}
    for k, (pid, o, txt) in logs.items():
        p = PERS[pid]
        cs = sorted({c for r in o for c in r['codes']})
        L.append(f"| [{k}]({k}.md) | {pid} {p['name']} | {p['segment']} | {p['city']} ({p['tier']}) | {WHY[k]} | {len(o)} | {' '.join(cs)} |")
    (ROOT / 'idi/INDEX.md').write_text('\n'.join(L) + '\n')
    # deliverable 02
    D = ['# 02 IDI logs: index and key quotes', '', '> Synthetic research: fictional composite personas and simulated interviews written for the course exercise. Not real participants.', '',
         'The 12 full logs are in [`research/idi`](../idi). Each has a timestamped transcript, a coded-observations table and a researcher summary. This file lists the strongest coded quotes from each so a reader can see the evidence without opening every log. Observation IDs resolve in `data/observations.json` and feed the affinity maps (deliverable 04).', '']
    for k, (pid, o, txt) in logs.items():
        p = PERS[pid]
        D += [f"## {k}: {p['name']}, {p['segment']}, {p['city']} ({p['tier']})", '', f"Persona {pid}. {len(o)} coded observations. Full log: [`idi/{k}.md`](../idi/{k}.md).", '']
        summ = txt.split('## Researcher summary')[1].strip().split('\n')
        pick = [r for r in o if r['text'].startswith(('"', '“')) or '"' in r['text']][:4] or o[:4]
        for r in pick:
            D.append(f"- `{r['id']}` ({', '.join(r['codes'])}): {r['text']}")
        D += [''] + summ + ['']
    (ROOT / 'deliverables/02-IDI-Logs.md').write_text('\n'.join(D) + '\n')


if __name__ == '__main__':
    main()
