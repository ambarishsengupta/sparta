"""Deck 08: Six Thinking Hats analysis, with the Red / Yellow / Black table. Evidence IDs are checked against the research data."""
import sys, pathlib, collections
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from theme import *
from rtm_lib import compute

rows, X = compute()
DEC, PERS, INS = X['dec'], X['pers'], X['ins']
H = load('six_hats.json')
HAT = {'white': ('White', 'FFFFFF', '4A5568'), 'red': ('Red', 'D32F2F', 'D32F2F'), 'yellow': ('Yellow', 'F9A825', 'B58100'), 'black': ('Black', '263238', '263238'), 'green': ('Green', '2E7D32', '2E7D32'), 'blue': ('Blue', '1E88E5', '1E88E5')}
CODES = {c['id'] for c in load('codebook.json')}
page = [0]


def pg():
    page[0] += 1
    return page[0]


def check():
    bad = []
    for r in H['rows']:
        bad += [d for d in r['decisions'].split() if d not in DEC]
        for k in ('red', 'yellow', 'black'):
            for t, ev in r[k]:
                bad += [e for e in ev.split() if not ((e.startswith('IDI-') and (ROOT / f'idi/{e}.md').exists()) or e in PERS)]
    for g in H['green']:
        bad += [d for d in g[2].split() if d not in DEC] + [i for i in g[3].split() if i not in INS] + ([g[1]] if g[1] not in CODES else [])
    for c in H['blue']['conditions']:
        bad += [d for d in c[1].split() if d not in DEC]
    assert not bad, bad


def cover(prs):
    s = slide(prs, INK)
    text(s, 0.8, 1.6, 11.5, 0.9, 'Six Thinking Hats', size=44, bold=True, color=WHITE, check=False)
    text(s, 0.8, 2.6, 11.5, 0.9, H['question'], size=18, color='C9D1E3')
    for i, (k, (n, c, _)) in enumerate(HAT.items()):
        rect(s, 0.8 + i * 1.9, 4.2, 1.7, 0.7, fill=c, radius=0.35)
        text(s, 0.8 + i * 1.9, 4.2, 1.7, 0.7, n, size=14, bold=True, color=INK if k == 'white' else WHITE, align='c', anchor='m', check=False)
    text(s, 0.8, 5.4, 11.5, 0.6, DISCLOSURE, size=12, color='F4B860', check=False)
    text(s, 0.8, 6.1, 11.5, 0.4, 'Deliverable 08 · every point cites interviews (IDI), personas (P-) and decisions; see 07-RTM.md', size=11, color='8A94A6', check=False)
    pg()


def blue_open(prs):
    s = slide(prs); header_band(s, 'Blue hat: process', 'How the hats were used', 'Blue', HAT['blue'][1])
    rich(s, 0.5, 1.1, 12.2, 5.8, [[('Question', {'bold': True})], H['question'],
         [('Order', {'bold': True})], 'White (facts) → Red, Yellow and Black as a table by topic → Green (ideas) → Blue (verdict and conditions).',
         [('Evidence rule', {'bold': True})], 'Each Red, Yellow and Black point cites at least one interview or persona. Decisions are named by their BRD, DL, AD or RK number.',
         [('Caution', {'bold': True})], 'The evidence is synthetic (fictional personas, simulated interviews) and written by an author who knew the decisions. Treat the verdict as a hypothesis to test with real interviews.'], size=13, gap=8)
    footer(s, '', pg())


def white(prs):
    s = slide(prs); header_band(s, 'White hat: facts', 'What the data says, without opinion', 'White', '4A5568')
    use = collections.Counter(p['concept_reaction']['would_use'] for p in PERS.values() if p['segment'] != 'SV')
    vuse = collections.Counter(p['concept_reaction']['would_use'] for p in PERS.values() if p['segment'] == 'SV')
    fit = collections.Counter(r['fit'] for r in rows); drv = collections.Counter(r['driver'] for r in rows)
    codes = collections.Counter(c for p in PERS.values() for c in p['codes'])
    cb = {c['id']: c['label'] for c in load('codebook.json')}
    top = [c for c, _ in codes.most_common(8)]
    facts = [('54', 'consumer personas', f"would use: yes {use['yes']}, maybe {use['maybe']}, no {use['no']}"), ('3', 'vendor personas', f"would use: yes {vuse['yes']}, maybe {vuse['maybe']}"), ('12', 'interviews', '10 consumers, 2 vendors'),
             (str(fit['Supports']), 'decisions supported', f"{fit['Partially supports']} partly, {fit['Tension (accepted)']} tension, {fit['Out of sample']} out of sample"), (str(drv['Constraint']), 'constraint decisions', 'licence, legal, budget, team, architecture')]
    for i, (n, l, d) in enumerate(facts):
        x = 0.4 + i * 2.55
        rect(s, x, 1.0, 2.45, 1.5, fill=WHITE, line=LINE, radius=0.1)
        text(s, x, 1.05, 2.45, 0.7, n, size=30, bold=True, color='455A64', align='c', check=False)
        text(s, x, 1.75, 2.45, 0.3, l, size=11, bold=True, align='c', check=False)
        text(s, x + 0.05, 2.05, 2.35, 0.45, d, size=8.5, color=MUTED, align='c')
    rich(s, 0.5, 2.8, 6.0, 4.2, [[('Most common needs and pains (personas carrying the code)', {'bold': True})]] + [f"{c} {cb[c]}: {codes[c]}" for c in top], size=11, gap=4)
    rich(s, 6.8, 2.8, 6.0, 4.2, [[('Pilot facts from the BRD', {'bold': True})], 'About 100 users, 3 months, invitation-only, India, English only, men only (CR-001 not built).', 'Anonymised group data shared with vendors; minimum group 10; counts rounded to 5.', 'Free or under about USD 20 a month hosting; open source (GPL-3.0).',
         [('Gaps in the evidence', {'bold': True})], 'No women in the sample; vendor evidence is two interviews and one profile.'], size=11, gap=5)
    footer(s, 'Evidence: data/personas, data/codebook.json, 07-RTM.md', pg())


def table_slides(prs):
    R = H['rows']
    for k in range(0, len(R), 3):
        chunk = R[k:k + 3]
        s = slide(prs); header_band(s, 'Red, Yellow and Black hats: the table', f'Topics {k + 1} to {k + len(chunk)} of {len(R)}; each point cites interviews or personas', 'Red · Yellow · Black', INK)
        xs = [0.3, 2.3, 5.55, 8.8]; ws = [1.95, 3.2, 3.2, 4.2]
        for (n, c, tc), x, w in zip([('', '', ''), HAT['red'], HAT['yellow'], HAT['black']], xs, ws):
            if n:
                rect(s, x, 0.88, w, 0.34, fill=c, radius=0.04)
                text(s, x, 0.88, w, 0.34, {'Red': 'Red: feelings and gut', 'Yellow': 'Yellow: benefits and value', 'Black': 'Black: risks and cautions'}[n], size=11, bold=True, color=WHITE, align='c', anchor='m', check=False)
        rh = 1.85
        for j, r in enumerate(chunk):
            y = 1.3 + j * (rh + 0.05)
            rect(s, xs[0], y, ws[0], rh, fill=INK, radius=0.05)
            rich(s, xs[0] + 0.05, y + 0.05, ws[0] - 0.1, rh - 0.1, [[(r['topic'], {'bold': True, 'color': WHITE, 'size': 11})], [(r['decisions'], {'color': 'C9D1E3', 'size': 7.5})]], size=10, gap=4)
            for kk, x, w in (('red', xs[1], ws[1]), ('yellow', xs[2], ws[2]), ('black', xs[3], ws[3])):
                n, c, tc = HAT[kk]
                rect(s, x, y, w, rh, fill=tint(c, 0.1) if kk != 'black' else 'ECEFF1', line=c, radius=0.05)
                rich(s, x + 0.06, y + 0.05, w - 0.12, rh - 0.1, [[(t, {}), ('  ' + ev, {'size': 7, 'color': MUTED})] for t, ev in r[kk]], size=10.5, gap=4, bullet='•')
        footer(s, 'Decisions in grey; evidence IDs resolve to research/idi and research/data/personas', pg())


def green(prs):
    s = slide(prs); header_band(s, 'Green hat: ideas', 'Options the evidence suggests; none is a pilot decision', 'Green', HAT['green'][1])
    for i, (t, c, d, ins) in enumerate(H['green']):
        x = 0.4 + (i % 2) * 6.35; y = 1.0 + (i // 2) * 1.5
        rect(s, x, y, 6.2, 1.4, fill=tint(HAT['green'][1], 0.1), line=HAT['green'][1], radius=0.08)
        rich(s, x + 0.15, y + 0.08, 5.9, 1.3, [[(t, {'bold': True, 'size': 12})], [(f'Code {c} · insight {ins} · touches {d}', {'size': 8.5, 'color': MUTED})]], size=11, gap=5)
    footer(s, 'Evidence: data/codebook.json, data/affinity.json', pg())


def blue_close(prs):
    s = slide(prs); header_band(s, 'Blue hat: verdict and conditions', 'Hypothesis to test with real interviews', 'Blue', HAT['blue'][1])
    b = H['blue']
    rect(s, 0.4, 1.0, 12.55, 1.2, fill=tint(HAT['blue'][1], 0.12), line=HAT['blue'][1], radius=0.08)
    text(s, 0.6, 1.05, 12.2, 1.1, b['verdict'], size=13, bold=True, anchor='m')
    for i, (t, d) in enumerate(b['conditions']):
        y = 2.4 + i * 0.62
        rect(s, 0.4, y, 12.55, 0.55, fill=WHITE, line=LINE, radius=0.05)
        pill(s, 0.5, y + 0.12, 0.3, 0.3, str(i + 1), HAT['blue'][1], size=10)
        text(s, 0.95, y, 8.3, 0.55, t, size=11, anchor='m', check=False)
        text(s, 9.4, y, 3.5, 0.55, d, size=8.5, color=MUTED, anchor='m', check=False)
    rich(s, 0.5, 5.65, 12.2, 1.4, [[('Next steps', {'bold': True})]] + b['next'], size=11, gap=3, bullet='•')
    footer(s, 'Traces to: 07-RTM.md', pg())


def main():
    check()
    prs = new_prs()
    cover(prs); blue_open(prs); white(prs); table_slides(prs); green(prs); blue_close(prs)
    save(prs, '08-Six-Thinking-Hats.pptx'); flush_warnings()


if __name__ == '__main__':
    main()
