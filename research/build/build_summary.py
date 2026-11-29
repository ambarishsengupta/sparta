"""Deck 00: research-to-product summary, including the trace flow diagram."""
import sys, pathlib, collections
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from theme import *
from rtm_lib import compute, group_of, GROUPS

rows, X = compute()
AFF, OBS, PERS, CL, INS = X['aff'], X['obs'], X['pers'], X['clusters'], X['ins']
SEG = {s['id']: s for s in load('segments.json')}
THEMES = {t['id']: t for t in AFF['themes']}
page = [0]


def pg():
    page[0] += 1
    return page[0]


def title(prs, t, sub):
    s = slide(prs, INK)
    text(s, 0.8, 2.0, 11.5, 0.9, t, size=40, bold=True, color=WHITE, check=False)
    text(s, 0.8, 3.0, 11.5, 0.6, sub, size=20, color='C9D1E3', check=False)
    text(s, 0.8, 4.2, 11.5, 0.6, DISCLOSURE, size=12, color='F4B860', check=False)
    text(s, 0.8, 5.0, 11.5, 0.4, 'Deliverable 00 · index to the research pack in research/README.md', size=11, color='8A94A6', check=False)
    pg()


def approach(prs):
    s = slide(prs); header_band(s, 'Approach: test the decisions against the research', 'Method, scale and honesty about what this evidence is', 'Approach')
    kp = [('57', 'personas', '54 consumers, 3 vendors'), ('18', 'cities', '8 Tier 1, 10 Tier 2'), ('12', 'interviews', '10 consumers, 2 vendors'), ('355', 'coded notes', '265 from interviews'), ('23', 'insights', '18 consumer, 5 vendor'), ('118', 'decisions traced', 'BRD, FDD, HLD, CR-001')]
    for i, (n, l, d) in enumerate(kp):
        x = 0.4 + i * 2.1
        rect(s, x, 1.0, 2.0, 1.5, fill=WHITE, line=LINE, radius=0.1)
        text(s, x, 1.05, 2.0, 0.7, n, size=32, bold=True, color='5E35B1', align='c', check=False)
        text(s, x, 1.75, 2.0, 0.3, l, size=12, bold=True, align='c', check=False)
        text(s, x, 2.05, 2.0, 0.4, d, size=9, color=MUTED, align='c', check=False)
    rich(s, 0.5, 2.8, 12.2, 4.2, [[('What this is', {'bold': True})], 'A design-research pack built from fictional composite personas and simulated interviews, to check every decision in the Sparta BRD, FDD, HLD and CR-001 against user and vendor needs.',
         [('What this is not', {'bold': True})], 'Real fieldwork. The decisions were written first and the research was built to test them, so agreement is easier than in the field. Real interviews are the next step.',
         [('How decisions are treated', {'bold': True})], 'Where a decision comes from a licence, legal, budget or team limit it is marked Constraint, with its source. Where research disagrees with a decision, it is recorded as an accepted tension.',
         [('Scope choice', {'bold': True})], 'All consumers are men, as in BRD v1.4 (owner decision, 2026-11-29). The ten CR-001 (womenswear) rows are marked Out of sample.'], size=12, gap=5)
    footer(s, '', pg())


def frame(prs):
    s = slide(prs); header_band(s, 'The sample frame', '54 consumers in 6 segments across Tier 1 and Tier 2 cities; 3 vendors', 'Sample')
    FR = load('sample_frame.json')
    cons = [p for p in PERS.values() if p['segment'] != 'SV']
    byc = collections.Counter(p['city'] for p in cons)
    for ti, (tier, cities) in enumerate(FR['consumer_quota'].items()):
        for i, (c, _) in enumerate(cities.items()):
            x = 0.5 + ti * 6.3; y = 1.05 + i * 0.5
            text(s, x, y, 1.8, 0.4, c, size=11, anchor='m', check=False)
            for sg in SEG:
                pass
            xx = x + 1.8
            for sg in [k for k in SEG if k != 'SV']:
                n = sum(1 for p in cons if p['city'] == c and p['segment'] == sg)
                if n:
                    rect(s, xx, y + 0.06, 0.3 * n, 0.28, fill=SEG[sg]['colour'], radius=0)
                    xx += 0.3 * n
            text(s, xx + 0.05, y, 0.4, 0.4, str(byc[c]), size=10, bold=True, anchor='m', check=False)
        text(s, 0.5 + ti * 6.3, 0.72, 3, 0.3, tier, size=12, bold=True, color='5E35B1', check=False)
    for i, sg in enumerate([k for k in SEG if k != 'SV']):
        rect(s, 0.5 + i * 2.0, 6.65, 0.2, 0.16, fill=SEG[sg]['colour'], radius=0)
        text(s, 0.75 + i * 2.0, 6.58, 1.7, 0.3, f"{sg} {SEG[sg]['short']}", size=8, check=False)
    footer(s, '', pg())


def segments(prs):
    s = slide(prs); header_band(s, 'Segments at a glance', 'One empathy map per consumer segment and one for vendors (deliverable 03)', 'Segments')
    em = {m['segment']: m for m in X['em']['maps']}
    for i, sg in enumerate(SEG.values()):
        x = 0.4 + (i % 4) * 3.15; y = 1.0 + (i // 4) * 3.0
        m = em[sg['id']]
        rect(s, x, y, 3.0, 2.85, fill=WHITE, line=LINE, radius=0.1); rect(s, x, y, 3.0, 0.12, fill=sg['colour'], radius=0)
        text(s, x + 0.1, y + 0.17, 2.8, 0.5, f"{sg['id']} · {sg['short']}", size=12, bold=True, color=sg['colour'], check=False)
        rich(s, x + 0.1, y + 0.7, 2.8, 2.1, [[('Archetype: ', {'bold': True}), (m['tag'], {})], [('Voice: ', {'bold': True}), (m['quote'].strip('"'), {'italic': True})], [('Top pain: ', {'bold': True}), (m['zones']['PN'][0]['text'], {})], [('Top gain: ', {'bold': True}), (m['zones']['GN'][0]['text'], {})]], size=9.5, gap=4)
    footer(s, '', pg())


def insights(prs):
    s = slide(prs); header_band(s, 'The insights that carry the most evidence', 'Ranked by distinct personas behind them', 'Insights')
    def pers(i):
        return len({OBS[o]['persona'] for c in i['af'] for o in CL[c]['obs']})
    top = sorted(INS.values(), key=lambda i: -pers(i))[:8]
    for k, i in enumerate(top):
        y = 1.0 + k * 0.76
        rect(s, 0.4, y, 12.55, 0.7, fill=WHITE, line=LINE, radius=0.06)
        pill(s, 0.5, y + 0.2, 0.9, 0.3, i['id'], '5E35B1' if not i['vendor'] else '455A64', size=9)
        text(s, 1.55, y, 8.4, 0.7, i['title'], size=12, bold=True, anchor='m', check=False)
        text(s, 10.0, y, 2.9, 0.7, f"{pers(i)} personas · {len(i['decisions'])} decisions", size=10, color=MUTED, anchor='m', check=False)
    footer(s, 'Evidence: data/affinity.json', pg())


def vpc(prs):
    s = slide(prs); header_band(s, 'Value proposition fit in a nutshell', 'Consumer and vendor canvases (deliverable 05)', 'Fit')
    V = X['vpc']
    for i, cv in enumerate(V['canvases']):
        b = cv['blocks']; x = 0.4 + i * 6.35
        rel = sum(1 for p in b['pains'] if any(p['id'] in r['relieves'] for r in b['relievers']))
        gc = sum(1 for g in b['gains'] if any(g['id'] in c['creates'] for c in b['creators']))
        rect(s, x, 1.0, 6.2, 4.3, fill=WHITE, line=LINE, radius=0.1)
        text(s, x + 0.2, 1.1, 5.8, 0.4, cv['title'], size=14, bold=True, color='5E35B1' if i == 0 else '455A64', check=False)
        rich(s, x + 0.2, 1.65, 5.8, 3.5, [f"Pains relieved: {rel} of {len(b['pains'])}", f"Gains created: {gc} of {len(b['gains'])}", f"Jobs: {len(b['jobs'])}; services: {len(b['services'])}", [('Unrelieved: ', {'bold': True}), (', '.join(p['id'] + ' ' + p['short'] for p in b['pains'] if not any(p['id'] in r['relieves'] for r in b['relievers'])) or 'none', {})]], size=12, gap=8)
    text(s, 0.5, 5.5, 12.3, 1.4, V['statements']['consumer'][:260] + '…', size=10.5, italic=True, color='4A5568')
    footer(s, '', pg())


def chain(prs):
    s = slide(prs); header_band(s, 'Value chain conclusion', 'Deliverable 06', 'Value chain')
    c = X['vc']['conclusion']
    rich(s, 0.5, 1.1, 12.2, 5.8, [[('Differentiating: ', {'bold': True, 'color': GAIN[1]}), (', '.join(c['differentiating']), {})], [('Parity or constraint: ', {'bold': True, 'color': '455A64'}), (', '.join(c['parity']), {})], c['text'],
         'Information is lost at every link of the Indian apparel chain: mills, manufacturers and brands see sales but not what men own; marketplaces keep the customer. Sparta returns an ownership and wishlist signal to makers and sellers.'], size=14, gap=12)
    footer(s, '', pg())


def flow(prs):
    s = slide(prs); header_band(s, 'How every product decision traces back', 'Segments → themes → insights → decision groups (line width = evidence weight)', 'Trace')
    cols = {'seg': 0.5, 'th': 3.6, 'ins': 7.0, 'grp': 10.6}
    segs = list(SEG); ths = list(THEMES); ins = sorted(INS, key=lambda i: (i.startswith('INSV'), i)); grp = GROUPS[:5]
    pos = {}
    def place(items, x, w, y0, h, fmt, color):
        step = (h) / len(items)
        for i, k in enumerate(items):
            y = y0 + i * step
            pos[k] = (x, y + step / 2, w)
            rect(s, x, y + 0.02, w, step - 0.04, fill=color(k), radius=0.04)
            text(s, x + 0.03, y, w - 0.06, step, fmt(k), size=7.5 if len(items) > 10 else 9, bold=True, color=WHITE, anchor='m', check=False)
    # lines first
    def seg_theme(sg, t):
        return sum(1 for c in THEMES[t]['clusters'] for o in CL[c]['obs'] if PERS[OBS[o]['persona']]['segment'] == sg)
    lines = []
    place_args = [(segs, 0.5, 2.4, 1.0, 5.9, lambda k: f"{k} {SEG[k]['short']}", lambda k: SEG[k]['colour']), (ths, 3.6, 2.9, 1.0, 5.9, lambda k: f"{k} {THEMES[k]['title'][:34]}", lambda k: THEMES[k]['colour']),
                  (ins, 7.0, 2.8, 1.0, 5.9, lambda k: f"{k} {INS[k]['title'][:34]}", lambda k: '455A64' if k.startswith('INSV') else '5E35B1'), (grp, 10.6, 2.3, 1.0, 5.9, lambda k: k, lambda k: '2E7D32')]
    for a in place_args:
        place(*a)
    for sg in segs:
        for t in ths:
            n = seg_theme(sg, t)
            if n >= 3:
                lines.append((pos[sg][0] + pos[sg][2], pos[sg][1], pos[t][0], pos[t][1], n, SEG[sg]['colour']))
    for i in ins:
        for t in ths:
            n = sum(1 for c in INS[i]['af'] if c in THEMES[t]['clusters'])
            if n:
                lines.append((pos[t][0] + pos[t][2], pos[t][1], pos[i][0], pos[i][1], n * 3, THEMES[t]['colour']))
        cnt = collections.Counter(group_of(d) for d in INS[i]['decisions'])
        for g in grp:
            if cnt[g]:
                lines.append((pos[i][0] + pos[i][2], pos[i][1], pos[g][0], pos[g][1], cnt[g] * 2, '8A94A6'))
    for x1, y1, x2, y2, n, col in lines:
        line(s, x1, y1, x2, y2, color=tint(col, 0.45), w=min(3.5, 0.4 + n * 0.08))
    # re-place boxes on top
    for a in place_args:
        place(*a)
    footer(s, f'{len(rows)} decisions in the RTM: see 07-RTM.md', pg())


def tens(prs):
    s = slide(prs); header_band(s, 'Tensions and backlog', 'What the research asked for that the pilot does not deliver', 'Tensions', 'D32F2F')
    items = [('Language', 'Hindi and regional languages decide whether Tier 2 users and their families can start (C-30)', 'DL-01'), ('Invitation-only', 'Friends, spouses and cousins cannot be invited (C-32)', 'BR-16'),
             ('Locked sharing', 'Accepted only because it is a study with a visible exit (C-14)', 'BR-22 DL-04'), ('Receipts', 'Email, SMS and WhatsApp import is wished (C-35)', 'BR-06'),
             ('Resale and inspiration', 'Adjacent wishes (C-33, C-37)', 'BRD 4.2'), ('Women and shared wardrobes', 'Not in the research sample; CR-001 rows are out of sample', 'CR1-D1 to D10')]
    for i, (a, b, c) in enumerate(items):
        y = 1.0 + i * 0.95
        rect(s, 0.4, y, 12.55, 0.85, fill=WHITE, line=LINE, radius=0.06)
        text(s, 0.6, y, 2.6, 0.85, a, size=13, bold=True, color='D32F2F', anchor='m', check=False)
        text(s, 3.3, y, 7.0, 0.85, b, size=11, anchor='m', check=False)
        text(s, 10.5, y, 2.4, 0.85, c, size=10, color=MUTED, anchor='m', check=False)
    footer(s, 'Evidence: 07-RTM.md sections 5 and 6', pg())


def main():
    prs = new_prs()
    title(prs, 'Sparta: from research to product decisions', 'Personas, interviews, maps, canvas, value chain and a traceability matrix')
    approach(prs); frame(prs); segments(prs); insights(prs); vpc(prs); chain(prs); flow(prs); tens(prs)
    save(prs, '00-Research-to-Product-Summary.pptx'); flush_warnings()


if __name__ == '__main__':
    main()
