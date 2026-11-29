"""Deck 03: seven empathy maps (6 consumer segments, 1 vendor) in the owner's template structure, redrawn."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from theme import *

SEG = {s['id']: s for s in load('segments.json')}
EM = load('empathy.json')['maps']
Q = {'TF': ('Think & Feel', 'What occupies their mind?'), 'HR': ('Hear', 'What do others say to them?'), 'SE': ('See', 'What do they see around them?'), 'SD': ('Say & Do', 'What do they say and do?')}


def bullets(s, x, y, w, h, items, size, col):
    paras = [[(it['text'], {}), ('   ' + it['ev'], {'size': 7, 'color': MUTED})] for it in items]
    rich(s, x, y, w, h, paras, size=size, gap=3, bullet='•')


def head(s, cx, cy, d, col):
    rect(s, cx - d * 0.62, cy - d * 0.08, d * 0.16, d * 0.3, fill=tint(col, 0.35), radius=0, shape=MSO_SHAPE.OVAL)      # ear
    rect(s, cx + d * 0.46, cy - d * 0.02, d * 0.2, d * 0.12, fill=tint(col, 0.35), radius=0, shape=MSO_SHAPE.OVAL)     # nose
    f = rect(s, cx - d / 2, cy - d / 2, d, d, fill=tint(col, 0.22), line=col, radius=0, shape=MSO_SHAPE.SMILEY_FACE, lw=1.5)


def map_slide(prs, m, page):
    seg = SEG[m['segment']]; col = seg['colour']
    s = slide(prs)
    header_band(s, f"{m['id']} · {seg['name']}", f"{m['n_personas']} personas · {', '.join(m['idis'])} · {m['city_mix']}", seg['short'], col)
    line(s, 0.35, 0.9, 12.98, 5.4, color='E1E5EC', w=1); line(s, 12.98, 0.9, 0.35, 5.4, color='E1E5EC', w=1)       # the template's X
    zones = m['zones']
    L = {'HR': (0.35, 0.9, 3.1, 4.5), 'SE': (9.88, 0.9, 3.1, 4.5), 'TF': (3.55, 0.9, 6.23, 1.7), 'SD': (3.55, 3.7, 6.23, 1.7)}
    for k, (x, y, w, h) in L.items():
        card(s, x, y, w, h, QUAD[k], Q[k][0], Q[k][1])
        bullets(s, x + 0.16, y + 0.6, w - 0.28, h - 0.65, zones[k], 12 if k in ('HR', 'SE') else 10, QUAD[k])
    head(s, 6.665, 3.15, 0.8, col)
    text(s, 3.65, 2.68, 2.35, 0.9, [m['persona_name'], m['tag']], size=11, bold=True, color=col, align='r', check=False)
    text(s, 7.4, 2.68, 2.3, 0.95, m['quote'], size=9.5, italic=True, color=INK, check=True)
    for k, (fill, acc, label, x) in {'PN': (PAIN[0], PAIN[1], 'Pain', 0.35), 'GN': (GAIN[0], GAIN[1], 'Gain', 6.78)}.items():
        rect(s, x, 5.5, 6.2, 1.6, fill=fill, line=acc, radius=0.08)
        rect(s, x, 5.56, 0.06, 1.48, fill=acc, radius=0.03)
        text(s, x + 0.16, 5.52, 2, 0.3, label, size=13, bold=True, color=acc, check=False)
        bullets(s, x + 0.16, 5.82, 5.95, 1.25, zones[k], 10.5, acc)
    footer(s, 'Traces to: ' + ' '.join(m['insights']) + ' → ' + ' '.join(m['decisions'][:8]) + ('…' if len(m['decisions']) > 8 else ''), page)
    notes(s, f"{m['id']}: evidence per bullet.\n" + '\n'.join(f"{z}: {b['text']} [{b['ev']}]" for z, bl in zones.items() for b in bl) +
          f"\nInsights: {' '.join(m['insights'])}\nDecisions: {' '.join(m['decisions'])}")


def main():
    prs = new_prs()
    s = slide(prs, INK)
    text(s, 0.8, 2.1, 11.5, 0.9, 'Sparta empathy maps', size=44, bold=True, color=WHITE, check=False)
    text(s, 0.8, 3.1, 11.5, 0.5, 'Six consumer types and one vendor type, built from 12 interviews and 57 personas', size=20, color='C9D1E3', check=False)
    text(s, 0.8, 4.3, 11.5, 0.6, DISCLOSURE, size=12, color='F4B860', check=False)
    text(s, 0.8, 5.1, 11.5, 0.4, 'Deliverable 03 · format: Think & Feel, Hear, See, Say & Do, Pain, Gain (owner\'s template, redrawn)', size=11, color='8A94A6', check=False)
    s = slide(prs); header_band(s, 'How to read these maps', 'The owner\'s empathy-map format, redrawn', 'Guide')
    for i, (k, c) in enumerate(QUAD.items()):
        card(s, 0.45 + (i % 2) * 4.2, 1.0 + (i // 2) * 1.55, 4.0, 1.4, c, Q[k][0], Q[k][1])
    rich(s, 9.0, 1.0, 3.9, 3.0, [[('Every bullet ends with its evidence', {'bold': True})], 'IDI-05 = an interview log in research/idi.', 'P-C21 = a persona profile in research/data/personas.', 'Each map lists the insights (INS) and decisions (BR, DL, AD) it supports in the footer; speaker notes list the full evidence.'], size=10.5, gap=6)
    rows = [[m['id'], SEG[m['segment']]['short'], str(m['n_personas']), ', '.join(m['idis']), m['city_mix']] for m in EM]
    y = 4.25
    for j, h in enumerate(['Map', 'Segment', 'Personas', 'Interviews', 'Cities']):
        text(s, [0.45, 1.5, 4.6, 5.8, 10.0][j], y, [1.0, 3.0, 1.1, 4.0, 2.8][j], 0.3, h, size=10, bold=True, color=MUTED, check=False)
    for i, r in enumerate(rows):
        for j, v in enumerate(r):
            text(s, [0.45, 1.5, 4.6, 5.8, 10.0][j], y + 0.3 + i * 0.3, [1.0, 3.0, 1.1, 4.0, 2.8][j], 0.3, v, size=10, check=False)
    footer(s, '', 2)
    for i, m in enumerate(EM):
        map_slide(prs, m, i + 3)
    save(prs, '03-Empathy-Maps.pptx'); flush_warnings()


if __name__ == '__main__':
    main()
