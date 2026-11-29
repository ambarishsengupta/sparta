"""Deck 06: value chain analysis (Indian apparel industry chain; Porter chain for Sparta)."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from theme import *

VC = load('value_chain.json')
ACT = {a['id']: a for a in VC['activities']}
page = [0]


def pg():
    page[0] += 1
    return page[0]


def industry(prs):
    s = slide(prs); header_band(s, 'The Indian apparel chain and where information is lost', 'Fibre to wardrobe to resale, with the vendor personas and Sparta\'s demand signal marked', 'Industry chain', '455A64')
    cols = ['607D8B', '546E7A', '455A64', '37474F', '5E35B1', '8E24AA']
    ids = ['VC-I1', 'VC-I2', 'VC-I3', 'VC-I4', 'VC-I5', 'VC-I6']
    w = 2.12
    for i, k in enumerate(ids):
        a = ACT[k]; x = 0.35 + i * (w + 0.02)
        arrow(s, x, 1.05, w + 0.15, 1.15, cols[i], '', shape=MSO_SHAPE.PENTAGON if i == 0 else MSO_SHAPE.CHEVRON)
        text(s, x + 0.3, 1.1, w - 0.5, 1.05, a['name'].split(' (')[0], size=10, bold=True, color=WHITE, align='c', anchor='m', check=False)
        rect(s, x, 2.4, w - 0.05, 1.5, fill=PAIN[0], line=PAIN[1], radius=0.06)
        rich(s, x + 0.05, 2.43, w - 0.15, 1.45, [[('Information lost', {'bold': True, 'color': PAIN[1]})], a['advantage'].replace('Information lost: ', '')], size=9.5, gap=2)
        rect(s, x, 4.1, w - 0.05, 1.5, fill=GAIN[0], line=GAIN[1], radius=0.06)
        ret = a['vendor_value'] or a['consumer_value'] or 'Not served'
        rich(s, x + 0.05, 4.13, w - 0.15, 1.45, [[('What Sparta returns', {'bold': True, 'color': GAIN[1]})], ret], size=9.5, gap=2)
    arrow(s, 5.0, 5.85, 5.3, 0.6, 'FB8C00', 'Demand signal back to makers and sellers (BR-30, BR-31)', size=10, shape=MSO_SHAPE.LEFT_ARROW)
    text(s, 0.4, 6.55, 12.5, 0.5, 'Vendor personas: P-V03 (manufacturer, Surat), P-V01 (brand, Bengaluru), P-V02 (retailer, Lucknow). Evidence: IDI-11, IDI-12, P-V03.', size=10, color='4A5568')
    footer(s, 'Traces to: INSV-01 INSV-02 INSV-03 → BO-2 BO-3 BR-30 BR-31', pg())


def porter(prs):
    s = slide(prs); header_band(s, 'Sparta\'s value chain', 'A two-sided data platform: Porter\'s support and primary activities', 'Value chain', '5E35B1')
    sup = [a for a in VC['activities'] if a['group'] == 'Support']
    for i, a in enumerate(sup):
        rect(s, 0.4, 1.0 + i * 0.85, 10.8, 0.75, fill=tint('5E35B1', 0.18 + 0.05 * i), radius=0.05)
        rich(s, 0.55, 1.03 + i * 0.85, 10.5, 0.7, [[(f"{a['id']} {a['name']}: ", {'bold': True}), (a['what'], {})], [(f"Decisions: {' '.join(a['decisions'][:8])}", {'size': 8, 'color': '4A5568'})]], size=10, gap=1)
    prim = [a for a in VC['activities'] if a['group'] == 'Primary']
    for i, a in enumerate(prim):
        x = 0.4 + i * 2.17
        arrow(s, x, 4.55, 2.4, 1.0, '5E35B1', '', shape=MSO_SHAPE.PENTAGON)
        text(s, x + 0.1, 4.58, 2.0, 0.95, a['name'], size=10, bold=True, color=WHITE, align='c', anchor='m', check=False)
        rect(s, x, 5.65, 2.15, 1.4, fill=WHITE, line=LINE, radius=0.05)
        text(s, x + 0.05, 5.67, 2.05, 1.35, a['what'], size=8.5, check=True)
    arrow(s, 11.3, 1.0, 1.75, 4.55, 'FB8C00', '', shape=MSO_SHAPE.PENTAGON)
    text(s, 11.45, 2.3, 1.3, 2.0, ['MARGIN', 'Trust', '+', 'insight'], size=14, bold=True, color=WHITE, align='c', anchor='m', check=False)
    footer(s, 'Traces to: BR-30 BR-31 BR-26 BR-52 AD-1 to AD-12 BR-42', pg())


def table(prs, title, group, accent):
    acts = [a for a in VC['activities'] if a['group'] == group]
    s = slide(prs); header_band(s, title, 'Value for consumers and vendors, cost driver, source of advantage, linked canvas items and decisions', group, accent)
    heads = [('Activity', 0.35, 1.9), ('Consumer value', 2.3, 2.3), ('Vendor value', 4.65, 2.2), ('Cost driver', 6.9, 1.8), ('Advantage', 8.75, 1.7), ('Canvas items', 10.5, 1.2), ('Decisions', 11.75, 1.3)]
    for h, x, w in heads:
        text(s, x, 0.88, w, 0.26, h, size=9, bold=True, color=MUTED, check=False)
    rh = min(1.2, 5.9 / len(acts))
    for i, a in enumerate(acts):
        y = 1.18 + i * rh
        rect(s, 0.3, y, 12.75, rh - 0.06, fill=WHITE, line=LINE, radius=0.04)
        vals = [(f"{a['id']} {a['name']}", 0.35, 1.9, True), (a['consumer_value'], 2.3, 2.3, False), (a['vendor_value'], 4.65, 2.2, False), (a['cost_driver'], 6.9, 1.8, False), (a['advantage'], 8.75, 1.7, False),
                (' '.join(a['vpc']), 10.5, 1.2, False), (' '.join(a['decisions'][:9]) + ('…' if len(a['decisions']) > 9 else ''), 11.75, 1.3, False)]
        for v, x, w, b in vals:
            text(s, x, y + 0.02, w, rh - 0.1, v, size=8.5 if x < 10 else 7.5, bold=b, anchor='m', check=False)
    footer(s, 'Evidence: data/value_chain.json', pg())


def leaks(prs):
    s = slide(prs); header_band(s, 'Where value leaks, and the response', 'Risks from the BRD register mapped to the chain', 'Leaks', 'D32F2F')
    for i, l in enumerate(VC['leaks']):
        y = 1.0 + i * 1.18
        rect(s, 0.4, y, 12.55, 1.08, fill=WHITE, line=LINE, radius=0.08)
        pill(s, 0.55, y + 0.12, 1.2, 0.3, l['risk'], 'D32F2F', size=10)
        rich(s, 1.95, y + 0.08, 10.8, 1.0, [[(l['where'], {'bold': True, 'size': 12})], [('Response: ', {'bold': True}), (l['response'], {})], [('Decisions: ' + l['decisions'], {'size': 9, 'color': MUTED})]], size=10.5, gap=2)
    footer(s, 'Evidence: BRD section 13', pg())


def conclusion(prs):
    s = slide(prs); header_band(s, 'Conclusion: what differentiates and what is parity', 'Trace each activity to the decisions behind it', 'Conclusion', '5E35B1')
    for i, (k, col, t) in enumerate((('differentiating', GAIN[1], 'Differentiating'), ('parity', '455A64', 'Parity or constraint'))):
        x = 0.4 + i * 6.35
        rect(s, x, 1.0, 6.2, 4.2, fill=WHITE, line=LINE, radius=0.1)
        rect(s, x, 1.0, 6.2, 0.12, fill=col, radius=0)
        text(s, x + 0.2, 1.2, 5.8, 0.4, t, size=15, bold=True, color=col, check=False)
        rich(s, x + 0.2, 1.75, 5.8, 3.4, [[(f"{ACT[a]['id']} {ACT[a]['name']}", {'bold': True})] + [(f"  {' '.join(ACT[a]['decisions'][:6])}", {'size': 8, 'color': MUTED})] for a in VC['conclusion'][k]], size=11, gap=7)
    rect(s, 0.4, 5.4, 12.15, 1.5, fill=tint('5E35B1', 0.12), radius=0.08)
    text(s, 0.6, 5.5, 11.8, 1.3, VC['conclusion']['text'], size=13, color=INK)
    footer(s, 'Traces to: BO-2 BR-26 BR-28 BR-30 BR-31 BR-42 AD-10', pg())


def main():
    prs = new_prs()
    s = slide(prs, INK)
    text(s, 0.8, 2.0, 11.5, 0.9, 'Sparta value chain analysis', size=40, bold=True, color=WHITE, check=False)
    text(s, 0.8, 3.0, 11.5, 0.5, 'The Indian apparel chain, and Sparta\'s own value chain', size=20, color='C9D1E3', check=False)
    text(s, 0.8, 4.2, 11.5, 0.6, DISCLOSURE, size=12, color='F4B860', check=False)
    text(s, 0.8, 5.0, 11.5, 0.4, 'Deliverable 06 · traces to research/deliverables/07-RTM.md', size=11, color='8A94A6', check=False)
    pg()
    industry(prs); porter(prs)
    table(prs, 'Primary activities', 'Primary', '5E35B1'); table(prs, 'Support activities', 'Support', '455A64')
    leaks(prs); conclusion(prs)
    save(prs, '06-Value-Chain.pptx'); flush_warnings()


if __name__ == '__main__':
    main()
