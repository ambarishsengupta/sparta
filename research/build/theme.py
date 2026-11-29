"""Shared look and drawing helpers for every deck (python-pptx). Text and shapes only: no raster images, no embedded fonts."""
import json, pathlib, math
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR, MSO_AUTO_SIZE

ROOT = pathlib.Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'
OUT = ROOT / 'deliverables'
FONT = 'Calibri'
INK, MUTED, BG, WHITE, LINE = '1F2A44', '8A94A6', 'F7F8FA', 'FFFFFF', 'D0D5DD'
QUAD = {'TF': '5E35B1', 'HR': '1E88E5', 'SE': '00897B', 'SD': 'FB8C00'}
PAIN, GAIN = ('FDECEA', 'D32F2F'), ('E8F5E9', '2E7D32')
DISCLOSURE = 'Synthetic research: fictional composite personas and simulated interviews written for the course exercise. Not real participants.'
WARN = []          # text-fit warnings collected while building


def rgb(h):
    return RGBColor.from_string(h.lstrip('#'))


def tint(h, a):
    """Blend colour h with white; a=1 gives h, a=0 gives white."""
    h = h.lstrip('#')
    r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    return '%02X%02X%02X' % tuple(int(255 - (255 - v) * a) for v in (r, g, b))


def load(name):
    return json.loads((DATA / name).read_text(encoding='utf-8'))


def new_prs():
    p = Presentation()
    p.slide_width, p.slide_height = Inches(13.333), Inches(7.5)
    return p


def slide(prs, bg=BG):
    s = prs.slides.add_slide(prs.slide_layouts[6])
    f = s.background.fill
    f.solid()
    f.fore_color.rgb = rgb(bg)
    return s


def rect(s, x, y, w, h, fill=WHITE, line=None, radius=0.08, lw=0.75, shape=None):
    shp = s.shapes.add_shape(shape or (MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE), Inches(x), Inches(y), Inches(w), Inches(h))
    if radius and (shape is None) and min(w, h) > 0:
        shp.adjustments[0] = min(0.5, radius / min(w, h))
    if fill:
        shp.fill.solid(); shp.fill.fore_color.rgb = rgb(fill)
    else:
        shp.fill.background()
    if line:
        shp.line.color.rgb = rgb(line); shp.line.width = Pt(lw)
    else:
        shp.line.fill.background()
    shp.shadow.inherit = False
    return shp


def est_lines(text, w_in, size):
    """Rough line count of text in a box w_in wide at size pt (Calibri averages about 0.49 em per character)."""
    cpl = max(1, int(w_in * 72 / (size * 0.49)))
    n = 0
    for para in str(text).split('\n'):
        words, cur, lines = para.split(' '), 0, 1
        for wd in words:
            L = len(wd) + (1 if cur else 0)
            if cur + L > cpl and cur:
                lines += 1; cur = len(wd)
            else:
                cur += L
        n += lines
    return n


def need_h(paras, w_in, size, gap=0.0):
    return sum(est_lines(t, w_in, size) * size * 1.2 / 72 + gap for t in paras)


def text(s, x, y, w, h, t, size=11, bold=False, color=INK, align='l', anchor='t', italic=False, font=FONT, check=True, name=None):
    tb = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True; tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.margin_left = tf.margin_right = Inches(0.04); tf.margin_top = tf.margin_bottom = Inches(0.02)
    tf.vertical_anchor = {'t': MSO_ANCHOR.TOP, 'm': MSO_ANCHOR.MIDDLE, 'b': MSO_ANCHOR.BOTTOM}[anchor]
    lines = t if isinstance(t, list) else [t]
    for i, ln in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = {'l': PP_ALIGN.LEFT, 'c': PP_ALIGN.CENTER, 'r': PP_ALIGN.RIGHT}[align]
        r = p.add_run(); r.text = str(ln)
        f = r.font; f.size = Pt(size); f.bold = bold; f.italic = italic; f.name = font; f.color.rgb = rgb(color)
    if check and need_h([str(l) for l in lines], w - 0.08, size) > h + 0.02:
        WARN.append(f'overflow? "{str(lines[0])[:40]}" needs {need_h([str(l) for l in lines], w - 0.08, size):.2f}in, has {h:.2f}in')
    return tb


def rich(s, x, y, w, h, paras, size=10, color=INK, gap=3, bullet=None, check=True, anchor='t'):
    """paras: list of items; each item is a str or a list of (text, {bold, color, size, italic}) runs."""
    tb = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True; tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.margin_left = tf.margin_right = Inches(0.04); tf.margin_top = tf.margin_bottom = Inches(0.02)
    tf.vertical_anchor = {'t': MSO_ANCHOR.TOP, 'm': MSO_ANCHOR.MIDDLE}[anchor]
    plain = []
    for i, item in enumerate(paras):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.space_after = Pt(gap)
        runs = [(item, {})] if isinstance(item, str) else item
        if bullet:
            runs = [(bullet + ' ', {'color': MUTED})] + list(runs)
        plain.append(''.join(r[0] for r in runs))
        for t, o in runs:
            r = p.add_run(); r.text = t
            f = r.font; f.name = FONT; f.size = Pt(o.get('size', size)); f.bold = o.get('bold', False); f.italic = o.get('italic', False)
            f.color.rgb = rgb(o.get('color', color))
    if check and need_h(plain, w - 0.08, size, gap / 72) > h + 0.02:
        WARN.append(f'overflow? "{plain[0][:40]}" needs {need_h(plain, w - 0.08, size, gap / 72):.2f}in, has {h:.2f}in')
    return tb


def pill(s, x, y, w, h, t, fill, color=WHITE, size=9, bold=True):
    rect(s, x, y, w, h, fill=fill, radius=h / 2)
    text(s, x, y, w, h, t, size=size, bold=bold, color=color, align='c', anchor='m', check=False)


def header_band(s, title, sub='', pill_text='', pill_fill='5E35B1', h=0.75):
    rect(s, 0, 0, 13.333, h, fill=INK, radius=0)
    text(s, 0.4, 0.07, 9.2, 0.4, title, size=20, bold=True, color=WHITE, anchor='m')
    if sub:
        text(s, 0.4, 0.43, 9.8, 0.28, sub, size=10, color='C9D1E3', check=False)
    if pill_text:
        pill(s, 10.4, 0.2, 2.55, 0.34, pill_text, pill_fill, size=10)


def footer(s, trace='', page=None, disclosure=True):
    y = 7.17
    if disclosure:
        text(s, 0.4, y, 8.6, 0.26, DISCLOSURE, size=7, color=MUTED, check=False)
    if trace:
        text(s, 7.2, y, 5.3, 0.26, trace, size=7, color=MUTED, align='r', check=False)
    if page:
        text(s, 12.5, y, 0.5, 0.26, str(page), size=8, color=MUTED, align='r', check=False)


def line(s, x1, y1, x2, y2, color=LINE, w=0.75, dash=False):
    c = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    c.line.color.rgb = rgb(color); c.line.width = Pt(w)
    if dash:
        from pptx.enum.dml import MSO_LINE
        c.line.dash_style = MSO_LINE.DASH
    return c


def arrow(s, x, y, w, h, fill, t='', size=10, color=WHITE, shape=MSO_SHAPE.CHEVRON):
    shp = rect(s, x, y, w, h, fill=fill, radius=0, shape=shape)
    if t:
        text(s, x + h * 0.25, y, w - h * 0.5, h, t, size=size, bold=True, color=color, align='c', anchor='m', check=False)
    return shp


def card(s, x, y, w, h, accent, head='', prompt='', fill=WHITE):
    rect(s, x, y, w, h, fill=fill, line=LINE, radius=0.08)
    rect(s, x, y + 0.06, 0.06, h - 0.12, fill=accent, radius=0.03)
    if head:
        text(s, x + 0.16, y + 0.06, w - 0.3, 0.3, head, size=13, bold=True, color=accent, check=False)
    if prompt:
        text(s, x + 0.16, y + 0.34, w - 0.3, 0.22, prompt, size=9, color=MUTED, italic=True, check=False)


def sticky(s, x, y, w, h, t, fill, ref='', size=8.5):
    rect(s, x, y, w, h, fill=fill, line=None, radius=0.05)
    text(s, x + 0.03, y + 0.02, w - 0.06, h - 0.2, t, size=size, color=INK)
    if ref:
        text(s, x + 0.03, y + h - 0.18, w - 0.06, 0.16, ref, size=6, color='6B7280', check=False)


def notes(s, t):
    s.notes_slide.notes_text_frame.text = t


def save(prs, name):
    OUT.mkdir(exist_ok=True)
    path = OUT / name
    prs.save(path)
    kb = path.stat().st_size / 1024
    print(f'{name}: {len(prs.slides)} slides, {kb:.0f} KB, warnings so far: {len(WARN)}')
    return path


def flush_warnings():
    for w in WARN:
        print('  WARN', w)
    WARN.clear()
