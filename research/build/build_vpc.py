"""Deck 05: Value Proposition Canvas (consumer and vendor), fit tables, fit gaps, value statements."""
import sys, pathlib, re
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from theme import *
from rtm_lib import compute

rows, X = compute()
VPC, DEC, INS, CL, OBS, PERS = X['vpc'], X['dec'], X['ins'], X['clusters'], X['obs'], X['pers']
SEG = {s['id']: s for s in load('segments.json')}
page = [0]


def pg():
    page[0] += 1
    return page[0]


def weight(it):
    pp = set()
    for i in it['insights']:
        for c in INS[i]['af']:
            pp |= {OBS[o]['persona'] for o in CL[c]['obs']}
    return len(pp)


def frs_of(decs):
    out = []
    for d in decs:
        for f in DEC.get(d, {}).get('frs', []):
            if f not in out:
                out.append(f)
    out.sort(key=lambda f: (int(re.sub(r'\D', '', f)), f))
    return out


def items_runs(items, size):
    paras = []
    for it in sorted(items, key=lambda x: -weight(x)):
        runs = [(it['short'], {})]
        if len(it['segments']) <= 3 and it['segments'] != ['SV']:
            runs = [(''.join('●' for _ in [0]) + ' ', {'color': SEG[it['segments'][0]]['colour'], 'size': size})] + [(it['short'], {})] + \
                   [(' ' + '●' * 1, {'color': SEG[sg]['colour'], 'size': size}) for sg in it['segments'][1:]]
        paras.append(runs + [('  ' + it['id'], {'size': 6, 'color': MUTED})])
    return paras


def zone(s, x, y, w, h, title, col, items, size=8.5, fill=WHITE):
    rect(s, x, y, w, h, fill=fill, line=col, radius=0.08)
    text(s, x + 0.08, y + 0.04, w - 0.16, 0.28, title, size=11, bold=True, color=col, check=False)
    rich(s, x + 0.1, y + 0.34, w - 0.2, h - 0.38, items_runs(items, size), size=size, gap=2.5, bullet='•')


def canvas(prs, cv):
    b = cv['blocks']; vendor = cv['side'] == 'vendor'
    s = slide(prs)
    header_band(s, cv['title'], 'Value map (left square) fits customer profile (right circle). Dots show the segments that raised the item.', 'Vendor side' if vendor else 'Consumer side', '455A64' if vendor else '5E35B1')
    zone(s, 0.4, 0.9, 2.5, 6.1, 'Products and services', INK, b['services'], 10.5)
    zone(s, 2.95, 0.9, 3.45, 3.0, 'Gain creators', GAIN[1], b['creators'], 10.5, fill=GAIN[0])
    zone(s, 2.95, 3.95, 3.45, 3.05, 'Pain relievers', PAIN[1], b['relievers'], 10.5, fill=PAIN[0])
    rect(s, 6.45, 3.45, 0.3, 1.0, fill='5E35B1' if not vendor else '455A64', radius=0, shape=MSO_SHAPE.RIGHT_ARROW)
    rect(s, 6.75, 0.9, 6.2, 6.1, fill='EEF1F7', line='B8C1D6', radius=0, shape=MSO_SHAPE.OVAL, lw=1.5)
    zone(s, 7.65, 1.8, 1.95, 4.3, 'Customer jobs', INK, b['jobs'], 9.5)
    zone(s, 9.7, 1.8, 2.35, 1.75, 'Gains', GAIN[1], b['gains'], 7.5, fill=GAIN[0])
    zone(s, 9.7, 3.6, 2.35, 2.5, 'Pains', PAIN[1], b['pains'], 7.5, fill=PAIN[0])
    footer(s, 'Evidence: INS / INSV in data/affinity.json; items in data/vpc.json', pg())


def fit_rows(cv, kind):
    b = cv['blocks']; svc = {x['id']: x for x in b['services']}
    out = []
    if kind == 'pains':
        for p in b['pains']:
            rel = [r for r in b['relievers'] if p['id'] in r['relieves']]
            out.append((p, rel))
    else:
        for g in b['gains']:
            cr = [c for c in b['creators'] if g['id'] in c['creates']]
            out.append((g, cr))
    return out, svc


def fit_table(prs, title, cvs_kinds):
    s = slide(prs); header_band(s, title, 'Each pain or gain, the item that answers it, the service it lives in, the decisions and the FDD requirements behind it', 'Fit table', '5E35B1')
    heads = [('Pain or gain', 0.35, 3.3), ('Answered by', 3.7, 3.2), ('Product or service', 6.95, 2.4), ('Decisions', 9.4, 1.9), ('FDD requirements', 11.35, 1.65)]
    for h, x, w in heads:
        text(s, x, 0.88, w, 0.26, h, size=9.5, bold=True, color=MUTED, check=False)
    y = 1.15
    nrows = sum(len(fit_rows(cv, k)[0]) for cv, k in cvs_kinds)
    rh = min(0.62, 5.9 / nrows)
    for cv, k in cvs_kinds:
        rws, svc = fit_rows(cv, k)
        for a, bs in rws:
            col = PAIN[1] if k == 'pains' else GAIN[1]
            rect(s, 0.3, y, 12.75, rh - 0.05, fill=WHITE, line=LINE, radius=0.04)
            rect(s, 0.3, y, 0.06, rh - 0.05, fill=col, radius=0)
            text(s, 0.4, y, 3.25, rh - 0.05, f"{a['id']} {a['text']}", size=8.5, anchor='m', check=False)
            if bs:
                text(s, 3.7, y, 3.2, rh - 0.05, '; '.join(f"{b['id']} {b['short']}" for b in bs), size=8.5, anchor='m', check=False)
                text(s, 6.95, y, 2.4, rh - 0.05, '; '.join(sorted({f"{b['via']} {svc[b['via']]['short']}" for b in bs})), size=8, anchor='m', check=False)
                decs = []
                for b in bs:
                    decs += [d for d in b['decisions'] if d not in decs]
                fr = frs_of(decs)
                text(s, 9.4, y, 1.9, rh - 0.05, ' '.join(decs[:7]) + ('…' if len(decs) > 7 else ''), size=8, anchor='m', check=False)
                text(s, 11.35, y, 1.65, rh - 0.05, ' '.join(fr[:5]) + (f' +{len(fr) - 5}' if len(fr) > 5 else ''), size=7.5, anchor='m', check=False)
            else:
                text(s, 3.7, y, 9.3, rh - 0.05, 'No pain reliever in the pilot: see the fit-gaps slide', size=8.5, italic=True, color='D32F2F', anchor='m', check=False)
            y += rh
    footer(s, 'FDD requirements are inherited from each decision\'s "Traces to" column', pg())


def gaps(prs):
    s = slide(prs); header_band(s, 'Fit gaps', 'Pains and wishes with no answer in the pilot, and why', 'Gaps', 'D32F2F')
    for i, g in enumerate(VPC['gaps']):
        y = 0.95 + i * 1.2
        rect(s, 0.4, y, 12.55, 1.1, fill=WHITE, line=LINE, radius=0.08)
        pill(s, 0.55, y + 0.12, 1.4, 0.3, g['item'], 'D32F2F', size=9)
        pill(s, 0.55, y + 0.55, 1.4, 0.3, g['why'], '455A64', size=9)
        rich(s, 2.15, y + 0.08, 10.7, 1.0, [[(g['what'], {'bold': True})], [('Traces to: ', {'bold': True}), (g['trace'] + ' · ', {}), ('Source: ', {'bold': True}), (g['source'], {})]], size=11, gap=4)
    footer(s, 'Evidence: data/vpc.json gaps; BRD 4.2 and 8', pg())


def statements(prs):
    s = slide(prs); header_band(s, 'Value proposition statements', 'One for consumers and one for vendors', 'Statements', '5E35B1')
    for i, (k, col) in enumerate((('consumer', '5E35B1'), ('vendor', '455A64'))):
        x = 0.4 + i * 6.35
        rect(s, x, 1.0, 6.2, 5.9, fill=WHITE, line=LINE, radius=0.1)
        rect(s, x, 1.0, 6.2, 0.12, fill=col, radius=0)
        text(s, x + 0.2, 1.25, 5.8, 0.4, k.capitalize(), size=16, bold=True, color=col, check=False)
        text(s, x + 0.2, 1.8, 5.8, 3.4, '“' + VPC['statements'][k] + '”', size=14, italic=True)
        ev = {'consumer': 'INS-01 INS-03 INS-04 INS-10 INS-12 INS-15 → BR-02 BR-10 BR-11 BR-50 BR-58 BR-28', 'vendor': 'INSV-01 INSV-02 INSV-03 INSV-04 → BR-30 BR-31 BR-34 BR-26 BO-2'}[k]
        text(s, x + 0.2, 5.9, 5.8, 0.8, 'Traces to: ' + ev, size=9, color=MUTED)
    footer(s, '', pg())


def main():
    prs = new_prs()
    s = slide(prs, INK)
    text(s, 0.8, 2.0, 11.5, 0.9, 'Sparta value proposition canvas', size=40, bold=True, color=WHITE, check=False)
    text(s, 0.8, 3.0, 11.5, 0.5, 'One canvas for consumers and one for vendors, with fit tables', size=20, color='C9D1E3', check=False)
    text(s, 0.8, 4.2, 11.5, 0.6, DISCLOSURE, size=12, color='F4B860', check=False)
    text(s, 0.8, 5.0, 11.5, 0.4, 'Deliverable 05 · every item cites insights (INS) and decisions (BR, DL, AD); see 07-RTM.md', size=11, color='8A94A6', check=False)
    pg()
    C, V = VPC['canvases']
    canvas(prs, C); canvas(prs, V)
    fit_table(prs, 'Consumer fit: pains', [(C, 'pains')])
    fit_table(prs, 'Consumer fit: gains', [(C, 'gains')])
    fit_table(prs, 'Vendor fit: pains and gains', [(V, 'pains'), (V, 'gains')])
    gaps(prs); statements(prs)
    save(prs, '05-Value-Proposition-Canvas.pptx'); flush_warnings()


if __name__ == '__main__':
    main()
