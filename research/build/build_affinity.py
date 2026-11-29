"""Deck 04: affinity maps. Break the problem down (notes -> clusters -> themes -> problem tree), then synthesise (insights, HMW, matrix, tensions)."""
import sys, pathlib, collections
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from theme import *
from rtm_lib import compute, group_of, GROUPS

rows, X = compute()
AFF, OBS, PERS, CL = X['aff'], X['obs'], X['pers'], X['clusters']
SEG = {s['id']: s for s in load('segments.json')}
THEMES = {t['id']: t for t in AFF['themes']}
CODES = {c['id']: c for c in load('codebook.json')}
page = [0]


def pg():
    page[0] += 1
    return page[0]


def seg_of(o):
    return PERS[OBS[o]['persona']]['segment']


def short(t, n):
    t = t.replace('“', '"').replace('”', '"')
    return t if len(t) <= n else t[:n - 1].rsplit(' ', 1)[0] + '…'


def pick(c, k):
    """Choose k notes for display: interview notes first, one per persona, spread over segments."""
    ids = sorted(c['obs'], key=lambda o: (OBS[o]['source'] == 'persona', o))
    seen, out = set(), []
    for o in ids:
        p = OBS[o]['persona']
        if p in seen:
            continue
        seen.add(p); out.append(o)
        if len(out) == k:
            break
    for o in ids:                    # fewer distinct personas than k: fill up with further notes
        if len(out) >= k:
            break
        if o not in out:
            out.append(o)
    return out


def cover(prs):
    s = slide(prs, INK)
    text(s, 0.8, 2.0, 11.5, 0.9, 'Sparta affinity maps', size=44, bold=True, color=WHITE, check=False)
    text(s, 0.8, 3.0, 11.5, 0.5, 'The problem broken down, then synthesised', size=20, color='C9D1E3', check=False)
    text(s, 0.8, 4.2, 11.5, 0.6, DISCLOSURE, size=12, color='F4B860', check=False)
    text(s, 0.8, 5.0, 11.5, 0.4, 'Deliverable 04 · traces to research/deliverables/07-RTM.md', size=11, color='8A94A6', check=False)
    pg()


def method(prs):
    s = slide(prs); header_band(s, 'Method: bottom-up affinity diagramming', 'Notes → clusters → themes → problem tree → insights → how-might-we', 'Method')
    n_idi = sum(1 for o in OBS.values() if o['source'] != 'persona'); n_p = len(OBS) - n_idi
    steps = [(f'{len(OBS)}', 'notes', f'{n_idi} from 12 interviews and {n_p} from persona profiles'), (f"{len(AFF['clusters'])}", 'clusters', 'every note sits in exactly one cluster, by its primary code'),
             (f"{len(AFF['themes'])}", 'themes', '7 consumer, 3 vendor'), ('6', 'problem branches', f"{sum(1 for p in AFF['problem_tree'] if p['id'].count('.'))} root causes"),
             (f"{len(AFF['insights'])}", 'insights', 'each with a how-might-we and evidence')]
    for i, (n, l, d) in enumerate(steps):
        x = 0.45 + i * 2.52
        arrow(s, x, 1.1, 2.45, 1.2, ['1E88E5', '00897B', '8E24AA', 'FB8C00', '5E35B1'][i], '', shape=MSO_SHAPE.PENTAGON)
        text(s, x + 0.1, 1.15, 1.9, 0.6, n, size=30, bold=True, color=WHITE, check=False)
        text(s, x + 0.1, 1.72, 2.0, 0.5, l, size=12, bold=True, color=WHITE, check=False)
        text(s, x, 2.4, 2.4, 0.9, d, size=10, color=INK)
    rich(s, 0.5, 3.6, 12.2, 3.3, [[('How the notes were made', {'bold': True})],
         'Each interview log ends with a table of coded observations: a short quote or behaviour, one or more codes from the codebook (45 codes), the emotion and the implication. Persona profiles add one or two notes each for the 45 personas who were not interviewed.',
         [('How the clusters were made', {'bold': True})], 'Every code belongs to one cluster. A note goes to the cluster of its first (primary) code, so each note is in exactly one place and the count per cluster is auditable.',
         [('How the synthesis was made', {'bold': True})], 'Clusters were grouped into themes; the problem was split into branches and root causes; each insight reads "we saw … because … so …", carries a how-might-we and lists the clusters behind it and the decisions it supports.',
         [('Sticky-note colours', {'bold': True})]], size=11, gap=5)
    for i, sg in enumerate(SEG.values()):
        pill(s, 0.5 + i * 1.75, 6.55, 1.65, 0.3, sg['id'] + ' ' + sg['short'][:14], sg['colour'], size=8)
    footer(s, '', pg())


def wall(prs):
    s = slide(prs); header_band(s, 'The note wall at a glance', f'{len(OBS)} notes by theme and segment', 'Overview')
    mx = max(sum(1 for c in t['clusters'] for o in CL[c]['obs']) for t in THEMES.values())
    for i, t in enumerate(THEMES.values()):
        y = 1.0 + i * 0.6
        text(s, 0.4, y, 4.7, 0.5, f"{t['id']} {t['title']}", size=10.5, bold=True, color=t['colour'], anchor='m', check=False)
        cnt = collections.Counter(seg_of(o) for c in t['clusters'] for o in CL[c]['obs'])
        x = 5.2
        for sg in SEG:
            w = cnt[sg] / mx * 6.5
            if w > 0:
                rect(s, x, y + 0.08, w, 0.34, fill=SEG[sg]['colour'], radius=0)
                if w > 0.3:
                    text(s, x, y + 0.08, w, 0.34, str(cnt[sg]), size=8, bold=True, color=WHITE, align='c', anchor='m', check=False)
            x += w
        text(s, x + 0.1, y, 0.8, 0.5, str(sum(cnt.values())), size=11, bold=True, anchor='m', check=False)
    for i, sg in enumerate(SEG.values()):
        pill(s, 0.5 + i * 1.75, 7.0 - 0.02, 1.65, 0.0 + 0.001, '', sg['colour'], size=1) if False else None
    y = 7.0
    for i, sg in enumerate(SEG.values()):
        rect(s, 5.2 + i * 1.1, 7.02, 0.18, 0.14, fill=sg['colour'], radius=0)
        text(s, 5.42 + i * 1.1, 6.97, 0.9, 0.22, sg['id'], size=8, check=False)
    footer(s, 'Evidence: data/observations.json, data/affinity.json', pg(), disclosure=False)
    text(s, 0.4, 7.17, 4.6, 0.26, 'Synthetic research. Not real participants.', size=7, color=MUTED, check=False)


def theme_slides(prs, groups):
    for ids in groups:
        ts = [THEMES[i] for i in ids]
        t = {'id': ' + '.join(x['id'] for x in ts), 'title': ' · '.join(x['title'] for x in ts) if len(ts) == 1 else 'Trust and actionability', 'colour': ts[0]['colour'], 'vendor': ts[0]['vendor']}
        cls = [CL[c] for x in ts for c in x['clusters']]
        s = slide(prs)
        n_obs = sum(len(c['obs']) for c in cls)
        header_band(s, f"{t['id']} · {t['title']}"[:70], f'{len(cls)} clusters · {n_obs} notes', 'Vendor side' if t['vendor'] else 'Consumer side', t['colour'])
        cw = min(3.1, 12.55 / len(cls)); k = 4
        gap = 0.1
        for i, c in enumerate(cls):
            x = 0.4 + i * (cw + 0.05 * (len(cls) < 5))
            rect(s, x, 0.95, cw - gap, 0.75, fill=t['colour'], radius=0.06)
            text(s, x + 0.05, 0.97, cw - gap - 0.1, 0.5, f"{c['id']} {c['title']}", size=10.5, bold=True, color=WHITE, anchor='m')
            text(s, x + 0.05, 1.45, cw - gap - 0.1, 0.22, f"{len(c['obs'])} notes · {' '.join(c['codes'])}", size=7.5, color='E6E9F2', check=False)
            for j, o in enumerate(pick(c, k)):
                ob = OBS[o]; p = PERS[ob['persona']]
                sticky(s, x, 1.8 + j * 1.06, cw - gap, 1.0, short(ob['text'], 105 if cw > 2.6 else 90), tint(SEG[p['segment']]['colour'], 0.3), f"{o} · {p['segment']} {p['tier']}", size=8.5)
            rest = len(c['obs']) - k
            if rest > 0:
                text(s, x, 1.8 + k * 1.06, cw - gap, 0.25, f"+ {rest} more notes", size=8, color=MUTED, italic=True, check=False)
            text(s, x, 1.8 + k * 1.06 + (0.25 if rest > 0 else 0), cw - gap, 0.6, short(c['summary'], 120), size=8.5, italic=True, color='4A5568', check=False)
        footer(s, 'Evidence: ' + ', '.join(c['id'] for c in cls), pg())


def tree(prs):
    PB = AFF['problem_tree']
    s = slide(prs); header_band(s, 'The problem, broken down', 'Root problem → six branches → root causes → evidence clusters', 'Problem tree')
    root = PB[0]
    rect(s, 2.2, 0.92, 8.9, 0.6, fill=INK, radius=0.08)
    text(s, 2.3, 0.92, 8.7, 0.6, root['title'], size=11, bold=True, color=WHITE, align='c', anchor='m')
    br = [p for p in PB if p['parent'] == 'PB-0']
    cols = ['1E88E5', '8E24AA', '00897B', 'FB8C00', '5E35B1', '455A64']
    bw = 2.0
    line(s, 6.65, 1.52, 6.65, 1.7, color=MUTED, w=1.25)
    line(s, 0.35 + bw / 2, 1.7, 0.35 + 5 * (bw + 0.1) + bw / 2, 1.7, color=MUTED, w=1.25)
    for i, b in enumerate(br):
        x = 0.35 + i * (bw + 0.1)
        line(s, x + bw / 2, 1.7, x + bw / 2, 1.85, color=MUTED, w=1.25)
        rect(s, x, 1.85, bw, 0.72, fill=cols[i], radius=0.06)
        text(s, x + 0.04, 1.85, bw - 0.08, 0.72, f"{b['id']} {b['title']}", size=9.5, bold=True, color=WHITE, align='c', anchor='m')
        causes = [p for p in PB if p['parent'] == b['id']]
        for j, c in enumerate(causes):
            y = 2.75 + j * 1.0
            line(s, x + 0.12, 2.57 if j == 0 else y - 0.05, x + 0.12, y + 0.4, color=cols[i], w=1)
            rect(s, x + 0.12, y, bw - 0.12, 0.92, fill=WHITE, line=cols[i], radius=0.06)
            n = sum(len(CL[a]['obs']) for a in c['af'])
            rich(s, x + 0.16, y + 0.02, bw - 0.2, 0.9, [[(f"{c['id']} ", {'bold': True, 'color': cols[i]}), (c['title'], {})], [(', '.join(c['af']) + f' · {n} notes', {'size': 7, 'color': MUTED})]], size=8.5, gap=1)
    footer(s, 'Evidence: AF clusters in data/affinity.json', pg())


def ev_counts(i):
    cl = i['af']
    ob = {o for c in cl for o in CL[c]['obs']}
    pp = {OBS[o]['persona'] for o in ob}
    idis = {OBS[o]['source'] for o in ob if OBS[o]['source'] != 'persona'}
    return len(ob), len(pp), sorted(idis)


def insight_slides(prs, vendor):
    ins = [i for i in AFF['insights'] if i['vendor'] == vendor]
    for k in range(0, len(ins), 4):
        s = slide(prs)
        header_band(s, 'Synthesis: insights' + (' (vendor side)' if vendor else ''), f"{ins[k]['id']} to {ins[min(k + 3, len(ins) - 1)]['id']}", 'Synthesis', '455A64' if vendor else '5E35B1')
        for j, i in enumerate(ins[k:k + 4]):
            x = 0.35 + (j % 2) * 6.35; y = 0.9 + (j // 2) * 3.13
            rect(s, x, y, 6.25, 3.05, fill=WHITE, line=LINE, radius=0.1)
            rect(s, x, y, 0.08, 3.05, fill='455A64' if vendor else '5E35B1', radius=0)
            n, np_, idis = ev_counts(i)
            text(s, x + 0.2, y + 0.06, 5.9, 0.5, f"{i['id']} · {i['title']}", size=12.5, bold=True, color=INK)
            rich(s, x + 0.2, y + 0.6, 5.95, 1.7, [[('We saw ', {'bold': True, 'color': '5E35B1'}), (i['we_saw'], {})], [('because ', {'bold': True, 'color': '1E88E5'}), (i['because'], {})], [('so ', {'bold': True, 'color': '00897B'}), (i['so'], {})],
                 [('HMW: ', {'bold': True, 'color': 'FB8C00'}), (i['hmw'], {'italic': True})]], size=11.5, gap=4)
            rich(s, x + 0.2, y + 2.35, 5.95, 0.65, [[('Evidence: ', {'bold': True}), (f"{', '.join(i['af'])} · {n} notes · {np_} personas · {', '.join(idis)}", {})], [('Decisions: ', {'bold': True}), (' '.join(i['decisions']), {})]], size=8, color='4A5568', gap=2)
        footer(s, 'Evidence: data/affinity.json', pg())


def matrix(prs):
    ins = AFF['insights']
    s = slide(prs); header_band(s, 'Insight to product opportunity', 'How many decisions of each kind every insight supports', 'Matrix')
    x0, y0, rh = 4.6, 1.0, 0.235
    for j, g in enumerate(GROUPS[:5]):
        rect(s, x0 + j * 1.6, y0, 1.55, 0.4, fill=INK, radius=0.04)
        text(s, x0 + j * 1.6, y0, 1.55, 0.4, g, size=8.5, bold=True, color=WHITE, align='c', anchor='m', check=False)
    for i, ins_ in enumerate(ins):
        y = y0 + 0.45 + i * rh
        text(s, 0.35, y, 4.2, rh, f"{ins_['id']} {short(ins_['title'], 52)}", size=7.5, anchor='m', check=False)
        cnt = collections.Counter(group_of(d) for d in ins_['decisions'])
        for j, g in enumerate(GROUPS[:5]):
            if cnt[g]:
                a = min(1.0, 0.25 + 0.2 * cnt[g])
                rect(s, x0 + j * 1.6 + 0.02, y + 0.02, 1.51, rh - 0.04, fill=tint('5E35B1' if not ins_['vendor'] else '455A64', a), radius=0.03)
                text(s, x0 + j * 1.6, y, 1.55, rh, str(cnt[g]), size=8, bold=True, color=WHITE if a > 0.55 else INK, align='c', anchor='m', check=False)
    footer(s, 'Computed from insight.decisions in data/affinity.json', pg())


def tensions(prs):
    s = slide(prs); header_band(s, 'Tensions the pilot accepts', 'Needs the research found that the pilot scope deliberately does not meet (codes C-30 to C-37)', 'Tensions', 'D32F2F')
    ds = {r['id']: r for r in rows}
    PUSH = {'C-30': 'DL-01', 'C-31': 'BR-07', 'C-32': 'BR-16', 'C-33': 'BRD 4.2 (no resale)', 'C-34': 'FDD 5 (no laundry state)', 'C-35': 'BRD 4.2 (no email import) · BR-06', 'C-36': 'BR-13 · AD-1', 'C-37': 'BRD 4.2 (no inspiration)'}
    NOTE = {'C-30': 'Backlog: Hindi and one regional language first', 'C-31': 'Handled: brand optional, manual entry (BR-04)', 'C-32': 'Accepted: invitation-only (legal)', 'C-33': 'Backlog: archive status exists; listing does not',
            'C-34': 'Backlog: laundry state attribute', 'C-35': 'Backlog: SMS and email receipt import', 'C-36': 'Accepted: PWA with install guidance', 'C-37': 'Backlog: after the pilot'}
    cnt = collections.Counter(c for p in PERS.values() for c in p['codes'])
    nobs = collections.Counter(c for o in OBS.values() for c in o['codes'])
    heads = ['Code', 'Need', 'Personas', 'Notes', 'Pushes against', 'Status']
    xs = [0.4, 1.3, 5.6, 6.7, 7.6, 10.4]; ws = [0.9, 4.3, 1.1, 0.9, 2.8, 2.6]
    for h, x, w in zip(heads, xs, ws):
        text(s, x, 1.0, w, 0.3, h, size=10, bold=True, color=MUTED, check=False)
    for i, c in enumerate(['C-%d' % n for n in range(30, 38)]):
        y = 1.4 + i * 0.65
        rect(s, 0.35, y - 0.04, 12.6, 0.6, fill=WHITE, line=LINE, radius=0.05)
        for v, x, w in zip([c, CODES[c]['definition'], str(cnt[c]), str(nobs[c]), PUSH[c], NOTE[c]], xs, ws):
            text(s, x, y, w, 0.52, v, size=9.5, bold=(v == c), anchor='m', check=False)
    footer(s, 'Evidence: codebook and observations', pg())


def main():
    prs = new_prs()
    cover(prs); method(prs); wall(prs)
    theme_slides(prs, [[t] for t in THEMES if not THEMES[t]['vendor']])
    theme_slides(prs, [['THV-1'], ['THV-2', 'THV-3']])
    tree(prs)
    insight_slides(prs, False); insight_slides(prs, True)
    matrix(prs); tensions(prs)
    save(prs, '04-Affinity-Maps.pptx'); flush_warnings()


if __name__ == '__main__':
    main()
