"""Deck 01 (personas) and out/personas.xlsx."""
import sys, glob, json, collections
sys.path.insert(0, str(__import__('pathlib').Path(__file__).parent))
from theme import *

SEG = {s['id']: s for s in load('segments.json')}
FRAME = load('sample_frame.json')
CODES = {c['id']: c for c in load('codebook.json')}


def personas():
    out = []
    for f in sorted(glob.glob(str(DATA / 'personas' / 'S*.json'))):
        out += json.loads(open(f, encoding='utf-8').read())
    return out


def initials(n):
    p = n.replace("'", '').split()
    return (p[0][0] + p[-1][0]).upper()


def persona_card(s, p, x, y, w, h):
    seg = SEG[p['segment']]
    col = seg['colour']
    rect(s, x, y, w, h, fill=WHITE, line=LINE, radius=0.1)
    rect(s, x, y, w, 0.62, fill=tint(col, 0.18), radius=0.1)
    rect(s, x, y + 0.3, w, 0.32, fill=tint(col, 0.18), radius=0)
    c = rect(s, x + 0.12, y + 0.08, 0.5, 0.5, fill=col, radius=0.25, shape=MSO_SHAPE.OVAL)
    text(s, x + 0.12, y + 0.08, 0.5, 0.5, initials(p['name']), size=14, bold=True, color=WHITE, align='c', anchor='m', check=False)
    text(s, x + 0.72, y + 0.05, w - 2.1, 0.3, f"{p['name']}, {p['age']}", size=13, bold=True, color=INK, check=False)
    text(s, x + 0.72, y + 0.33, w - 0.9, 0.26, f"{p['occupation']} · {p['city']} ({p['tier']})", size=9, color='4A5568', check=False)
    pill(s, x + w - 1.35, y + 0.1, 1.25, 0.24, p['id'] + (' · ' + p['interviewed'] if p.get('interviewed') else ''), col, size=8)
    text(s, x + 0.12, y + 0.68, w - 0.24, 0.42, '“' + p['quote'].strip('"') + '”', size=10, italic=True, color=INK)
    colw = (w - 0.36) / 2
    rich(s, x + 0.12, y + 1.12, colw, 1.0, [[('Goals', {'bold': True, 'color': col})]] + p['goals'][:3], size=8.5, gap=1, bullet=None)
    rich(s, x + 0.24 + colw, y + 1.12, colw, 1.0, [[('Frustrations', {'bold': True, 'color': 'D32F2F'})]] + [f['text'] for f in p['frustrations']], size=8.5, gap=1)
    r = p['concept_reaction']
    prof = f"{', '.join(p['shopping']['channels'][:3])} · spend INR {p['shopping']['monthly_spend_inr']}/mo · {p['tech']['os']}, {p['tech']['phone']}"
    rich(s, x + 0.12, y + 2.1, w - 0.24, 0.5, [[('Shops & phone: ', {'bold': True}), (prof, {})],
         [('Privacy: ', {'bold': True}), (f"{p['privacy']['westin']}; sharing {p['privacy']['share_with_brands']} ({p['privacy']['condition']})", {})]], size=8, gap=1)
    rich(s, x + 0.12, y + 2.56, w - 0.24, 0.48, [[('On Sparta: ', {'bold': True, 'color': col}), (f"would use: {r['would_use']}. Likes: {'; '.join(r['likes'])}. Dislikes: {'; '.join(r['dislikes'])}.", {})],
         [(' '.join(p['codes']), {'size': 6.5, 'color': MUTED})]], size=8, gap=1)


def vendor_card(s, p, x, y, w, h):
    col = SEG['SV']['colour']
    rect(s, x, y, w, h, fill=WHITE, line=LINE, radius=0.1)
    rect(s, x, y, w, 0.9, fill=tint(col, 0.2), radius=0.1)
    rect(s, x, y + 0.5, w, 0.4, fill=tint(col, 0.2), radius=0)
    rect(s, x + 0.12, y + 0.12, 0.62, 0.62, fill=col, radius=0.3, shape=MSO_SHAPE.OVAL)
    text(s, x + 0.12, y + 0.12, 0.62, 0.62, initials(p['name']), size=16, bold=True, color=WHITE, align='c', anchor='m', check=False)
    text(s, x + 0.85, y + 0.08, w - 1.0, 0.3, f"{p['name']}, {p['age']}", size=14, bold=True, check=False)
    text(s, x + 0.85, y + 0.38, w - 1.0, 0.5, f"{p['role']}, {p['company']} · {p['city']} ({p['tier']})", size=9, color='4A5568', check=False)
    pill(s, x + w - 1.35, y + 0.95, 1.25, 0.22, p['id'] + (' · ' + p['interviewed'] if p.get('interviewed') else ' · profile only'), col, size=7.5)
    text(s, x + 0.12, y + 0.98, w - 1.5, 0.5, '“' + p['quote'].strip('"') + '”', size=10, italic=True)
    B = [[('Company: ', {'bold': True}), (f"{p['company_type']}, {p['annual_revenue_band']}", {})],
         [('Channels: ', {'bold': True}), (', '.join(p['channels']), {})],
         [('Planning: ', {'bold': True}), (p['planning_cycle'], {})],
         [('Data today: ', {'bold': True}), (', '.join(p['current_data_sources']), {})],
         [('KPIs: ', {'bold': True}), (', '.join(p['kpis']), {})],
         [('Goals', {'bold': True, 'color': col})] + [], *p['goals'],
         [('Frustrations', {'bold': True, 'color': 'D32F2F'})], *[f['text'] for f in p['frustrations']],
         [('Objections: ', {'bold': True}), ('; '.join(p['objections']), {})],
         [('On Sparta: ', {'bold': True, 'color': col}), (f"would use: {p['concept_reaction']['would_use']}. Likes: {'; '.join(p['concept_reaction']['likes'])}. Dislikes: {'; '.join(p['concept_reaction']['dislikes'])}.", {})],
         [(' '.join(p['codes']), {'size': 6.5, 'color': MUTED})]]
    rich(s, x + 0.12, y + 1.45, w - 0.24, h - 1.5, B, size=8.5, gap=2)


def segment_summary(s, sg, ps):
    col = SEG[sg]['colour']
    cnt = collections.Counter(c for p in ps for c in p['codes'])
    tier = collections.Counter(p['tier'] for p in ps)
    use = collections.Counter(p['concept_reaction']['would_use'] for p in ps)
    iv = [p['interviewed'] for p in ps if p.get('interviewed')]
    rect(s, 6.7, 0.88, 6.25, 3.05, fill=WHITE, line=LINE, radius=0.1)
    rect(s, 6.7, 0.88, 6.25, 0.1, fill=col, radius=0)
    text(s, 6.85, 1.02, 6.0, 0.3, f"{sg} at a glance", size=14, bold=True, color=col, check=False)
    rich(s, 6.85, 1.4, 5.95, 2.5, [f"{len(ps)} personas: {tier['T1']} in Tier 1 and {tier['T2']} in Tier 2 cities.", f"Would use Sparta: yes {use['yes']}, maybe {use['maybe']}, no {use['no']}.",
         'Interviewed: ' + (', '.join(iv) if iv else 'none') + '.', [('Segment voice: ', {'bold': True}), ('\u201c' + SEG[sg]['one_liner'] + '\u201d', {'italic': True})],
         [('Basis: ', {'bold': True}), (SEG[sg]['basis'], {})], 'The most common codes are charted below; every code is defined in data/codebook.json.'], size=10.5, gap=5)
    rect(s, 0.35, 4.01, 12.6, 3.05, fill=WHITE, line=LINE, radius=0.1)
    text(s, 0.5, 4.08, 8, 0.3, f"Most common needs, pains and attitudes in {sg} (personas carrying each code)", size=11, bold=True, color=INK, check=False)
    top = cnt.most_common(10)
    for i, (c, n) in enumerate(top):
        xx = 0.5 + (i // 5) * 6.3; yy = 4.45 + (i % 5) * 0.52
        text(s, xx, yy, 3.0, 0.4, f"{c} {CODES[c]['label']}", size=9.5, anchor='m', check=False)
        rect(s, xx + 3.05, yy + 0.08, 0.28 * n, 0.24, fill=col, radius=0.04)
        text(s, xx + 3.1 + 0.28 * n, yy, 0.5, 0.4, str(n), size=9.5, bold=True, anchor='m', check=False)


def main():
    P = personas()
    prs = new_prs()
    # cover
    s = slide(prs, INK)
    text(s, 0.8, 2.2, 11.5, 0.9, 'Sparta user personas', size=44, bold=True, color=WHITE, check=False)
    text(s, 0.8, 3.2, 11.5, 0.5, '57 personas from Indian Tier 1 and Tier 2 cities: 54 consumers, 3 vendors', size=20, color='C9D1E3', check=False)
    text(s, 0.8, 4.4, 11.5, 0.6, DISCLOSURE, size=12, color='F4B860', check=False)
    text(s, 0.8, 5.2, 11.5, 0.4, 'Deliverable 01 of the Sparta research pack · traces to research/deliverables/07-RTM.md', size=11, color='8A94A6', check=False)
    # sample frame
    s = slide(prs); header_band(s, 'Sample frame: who and where', 'Tier 1 = X cities, Tier 2 = Y cities (7th CPC HRA classification)', '54 consumers · 3 vendors')
    cons = [p for p in P if p['segment'] != 'SV']
    byc = collections.Counter(p['city'] for p in cons)
    for ti, (tier, cities) in enumerate(FRAME['consumer_quota'].items()):
        x0 = 0.45 + ti * 4.3
        n = sum(byc[c] for c in cities)
        rect(s, x0, 1.0, 4.1, 0.5, fill=('1F2A44' if tier == 'T1' else '5E35B1'), radius=0.08)
        text(s, x0 + 0.1, 1.0, 3.9, 0.5, f"{tier}: {n} consumers, {len(cities)} cities", size=14, bold=True, color=WHITE, anchor='m', check=False)
        for i, c in enumerate(cities):
            yy = 1.62 + i * 0.4
            text(s, x0 + 0.1, yy, 2.0, 0.34, c, size=11, anchor='m', check=False)
            rect(s, x0 + 1.9, yy + 0.07, 0.22 * byc[c], 0.2, fill=('1F2A44' if tier == 'T1' else '5E35B1'), radius=0.04)
            text(s, x0 + 1.95 + 0.22 * byc[c], yy, 0.5, 0.34, str(byc[c]), size=10, bold=True, anchor='m', check=False)
    x0 = 8.9
    rect(s, x0, 1.0, 4.0, 0.5, fill='455A64', radius=0.08)
    text(s, x0 + 0.1, 1.0, 3.8, 0.5, 'Vendors: 3 (1 T1, 2 T2)', size=14, bold=True, color=WHITE, anchor='m', check=False)
    for i, p in enumerate([p for p in P if p['segment'] == 'SV']):
        text(s, x0 + 0.1, 1.62 + i * 0.62, 3.8, 0.6, [f"{p['id']} {p['city']} ({p['tier']})", p['company_type']], size=10, check=False)
    rich(s, x0, 3.7, 4.0, 3.0, [[('Method', {'bold': True})], 'Quotas fixed in sample_frame.json before any persona was written.', 'Consumers: men aged 19 to 55 (BRD v1.4 audience; owner decision of 2026-11-29: no women in this sample).',
         '12 of the 57 personas have a full interview log (IDI-01 to IDI-12); 6 interviews in T1 and 6 in T2.', 'Every persona is fictional.'], size=10, gap=4)
    footer(s, 'Sample frame: data/sample_frame.json', 2)
    # segments
    s = slide(prs); header_band(s, 'Seven segments', 'Six consumer segments of nine personas each, plus vendors', '57 personas')
    n = 0
    for i, sg in enumerate(SEG.values()):
        x = 0.4 + (i % 4) * 3.15; y = 1.0 + (i // 4) * 3.05
        ps = [p for p in P if p['segment'] == sg['id']]
        t1 = sum(1 for p in ps if p['tier'] == 'T1')
        rect(s, x, y, 3.0, 2.9, fill=WHITE, line=LINE, radius=0.1)
        rect(s, x, y, 3.0, 0.12, fill=sg['colour'], radius=0)
        text(s, x + 0.1, y + 0.18, 2.8, 0.55, f"{sg['id']} · {sg['short']}", size=13, bold=True, color=sg['colour'], check=False)
        rich(s, x + 0.1, y + 0.7, 2.8, 2.1, [f"{len(ps)} personas ({t1} T1, {len(ps) - t1} T2) · ages {sg['age']}", [('Why: ', {'bold': True}), (sg['basis'], {})], '“' + sg['one_liner'] + '”', f"{sg['persona_ids']}"], size=9, gap=4)
    footer(s, 'Segments: data/segments.json', 3)
    pg = 4
    for sg in [x for x in SEG if x not in ('SV',)]:
        ps = [p for p in P if p['segment'] == sg]
        for k in range(0, 9, 4):
            chunk = ps[k:k + 4]
            s = slide(prs)
            header_band(s, f"{sg} · {SEG[sg]['name']}", f"Personas {chunk[0]['id']} to {chunk[-1]['id']}", f"{len(ps)} personas", SEG[sg]['colour'])
            for j, p in enumerate(chunk):
                persona_card(s, p, 0.35 + (j % 2) * 6.35, 0.88 + (j // 2) * 3.13, 6.25, 3.05)
            if k == 8:
                segment_summary(s, sg, ps)
            footer(s, 'Evidence: personas feed OBS-P-xxx notes in data/observations.json', pg); pg += 1
    vs = [p for p in P if p['segment'] == 'SV']
    s = slide(prs); header_band(s, 'SV · Vendors', 'Merchandiser, retailer and manufacturer (BR-30 to BR-36)', '3 personas', SEG['SV']['colour'])
    for j, p in enumerate(vs):
        vendor_card(s, p, 0.35 + j * 4.2, 0.88, 4.1, 6.2)
    footer(s, 'Evidence: P-V01 to P-V03', pg)
    save(prs, '01-Personas.pptx'); flush_warnings()
    # xlsx export (git-ignored)
    import openpyxl
    from openpyxl.styles import Font, Alignment, PatternFill
    wb = openpyxl.Workbook(); ws = wb.active; ws.title = 'Personas'
    cols = ['id', 'segment', 'name', 'age', 'gender', 'city', 'tier', 'state', 'occupation', 'income_band_inr_month', 'household', 'languages', 'channels', 'monthly_spend_inr', 'os', 'phone', 'privacy', 'quote', 'goals', 'frustrations', 'would_use', 'codes', 'interviewed']
    ws.append(cols)
    for p in P:
        sh, te, pr = p.get('shopping', {}), p.get('tech', {}), p.get('privacy', {})
        ws.append([p['id'], p['segment'], p['name'], p['age'], p['gender'], p['city'], p['tier'], p['state'], p.get('occupation', p.get('role')), p.get('income_band_inr_month', p.get('annual_revenue_band')),
                   p.get('household', p.get('company')), ', '.join(p['languages']), ', '.join(sh.get('channels', p.get('channels', []))), sh.get('monthly_spend_inr', ''), te.get('os', ''), te.get('phone', ''),
                   f"{pr.get('westin')}; {pr.get('share_with_brands')}; {pr.get('condition')}", p['quote'], '; '.join(p['goals']), '; '.join(f['text'] for f in p['frustrations']),
                   p['concept_reaction']['would_use'], ' '.join(p['codes']), p.get('interviewed') or ''])
    for c in ws[1]:
        c.font = Font(bold=True, color='FFFFFF'); c.fill = PatternFill('solid', fgColor='1F2A44')
    ws.freeze_panes = 'D2'; ws.auto_filter.ref = ws.dimensions
    for col, w in zip('ABCDEFGHIJKLMNOPQRSTUVW', [8, 8, 18, 5, 7, 12, 5, 14, 28, 16, 28, 18, 30, 10, 8, 22, 40, 50, 50, 60, 9, 40, 10]):
        ws.column_dimensions[col].width = w
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.alignment = Alignment(wrap_text=True, vertical='top')
    (ROOT / 'out').mkdir(exist_ok=True); wb.save(ROOT / 'out' / 'personas.xlsx'); print('out/personas.xlsx written')


if __name__ == '__main__':
    main()
