#!/usr/bin/env python3
"""Parse the Sparta Outfit Guide text into apps/web/lib/demo-guide-looks.ts (no-login demo only).

Usage:  python3 -I workflow/demo/guide/parse_guide.py <guide.txt> <out.ts>

<guide.txt> is the text extracted from the guide PDF by workflow/demo/guide/extract_text.swift (Swift PDFKit).
Python 3 standard library only. Exits non-zero when a look or piece cannot be read, or when the look count is not 250.

What the text gives us, and what it does not:
  * a look starts with "<ID> / <title>" followed by "<SETTING> / <ACTIVITY> | <temperature> / <conditions>";
    the season badge is the line just before the title; "ITEMS: a / b / c" ends the look and is the authority for its pieces.
  * the slot headers on a look page are out of order in the extracted text, so a piece's slot is NEVER read from its position there.
    It comes from the item index header "<code> / <SLOT>" (flagships: "<code> / <SLOT> / FLAGSHIP").
  * the item index body lines can belong to a neighbouring entry, so a piece's name is read from the look pages, not from the index.
"""
import re
import sys

EXPECTED_LOOKS = 250
SEASON_WORD = {'SUMMER': 'Summer', 'FALL': 'Autumn', 'WINTER': 'Winter'}  # the guide's FALL is the app's Autumn
SLOT_OF_HEADER = {'TOPWEAR': 'top', 'BOTTOMWEAR': 'bottom', 'OVERWEAR': 'layer', 'FOOTWEAR': 'footwear', 'ACCESSORIES': 'accessory'}

# Colour names -> sRGB. These are APPROXIMATE values chosen by name, NOT measured from the guide's photographs
# (the photographs are not used anywhere). Keys are lower case; the longest key that starts a piece name wins.
COLOURS = {
    'white': (244, 244, 240), 'off-white': (237, 232, 220), 'ivory': (240, 234, 214), 'cream': (239, 230, 207), 'ecru': (217, 207, 180),
    'oat': (216, 201, 174), 'oatmeal': (207, 193, 165), 'sand': (205, 187, 154), 'stone blue': (141, 163, 181), 'pale blue': (183, 205, 224),
    'light grey': (200, 200, 200), 'cohen black': (17, 17, 17), 'sand-blue': (170, 185, 190), 'grey': (138, 138, 138), 'charcoal': (63, 63, 68), 'graphite': (74, 77, 82), 'anthracite': (47, 50, 55),
    'gunmetal': (75, 82, 88), 'iron': (90, 95, 99), 'black': (17, 17, 17), 'washed-black': (58, 58, 58),
    'navy': (27, 42, 74), 'dark navy': (20, 32, 58), 'ink navy': (29, 43, 69), 'ink': (30, 42, 63),
    'petrol blue': (42, 85, 104), 'petrol': (42, 85, 104), 'admiral blue': (43, 76, 126), 'blue': (63, 111, 176),
    'indigo': (46, 63, 110), 'dark indigo': (32, 48, 90), 'dark': (40, 50, 79),
    'olive': (107, 107, 58), 'pine green': (47, 74, 58), 'ash green': (154, 165, 147), 'lichen green': (168, 176, 138), 'green': (79, 122, 79),
    'brown': (107, 74, 48), 'tan': (179, 139, 93), 'walnut': (92, 64, 51), 'hickory': (139, 107, 74), 'tobacco': (122, 90, 58),
    'coffee': (75, 52, 38), 'cocoa': (106, 74, 58), 'chocolate': (74, 46, 34), 'mahogany': (90, 42, 34), 'camel': (181, 138, 86),
    'wine': (107, 30, 46), 'burgundy': (107, 31, 43), 'taupe': (139, 125, 107), 'orange': (217, 119, 43), 'peach': (240, 183, 154),
    'red': (179, 38, 46), 'yellow': (230, 190, 50), 'yellow-black': (150, 125, 30),
    'striped': (111, 125, 147), 'muted': (120, 130, 140), 'honey': (196, 150, 70), 'wheat': (222, 184, 125),
    'grey melange': (150, 150, 152), 'black-white': (110, 110, 110), 'white-black': (110, 110, 110), 'stonewash blue': (110, 135, 170),
}

# The 20 flagship pieces: printed on the guide's pages 3 to 6 as brand / name / colour, and wrapped over several lines in the text,
# so they are listed here by code. Every name below is checked against the guide text, so a typo stops the script.
# Pieces the guide prints without a colour (Ray-Ban Wayfarer, Birkenstock Arizona, Red Wing 875, Barbour Bedale, Burberry Kensington,
# Schott Perfecto) get the colour the product is known by, chosen by name (approximate, like every colour here).
FLAGSHIPS = {
    'S101': ('Onitsuka Tiger TAI-CHI-REB / yellow-black', 'yellow-black'),
    'S102': ('Ray-Ban Original Wayfarer RB2140', 'black'),
    'S103': ('Birkenstock Arizona double-strap sandals', 'tan'),
    'S104': ('Adidas Samba OG / white-black', 'white-black'),
    'S105': ('Sunspel Riviera polo / stone blue', 'stone blue'),
    'S106': ('Lacoste Original L.12.12 polo / white', 'white'),
    'F101': ('TOM FORD Grain Leather Zip Biker / black', 'black'),
    'F102': ('Barbour Classic Bedale waxed jacket', 'olive'),
    'F103': ("Levi's 501 Original / stonewash blue", 'stonewash blue'),
    'F104': ('Schott NYC 618 Perfecto leather jacket', 'black'),
    'F105': ('Converse Chuck 70 high top / black', 'black'),
    'F106': ('G.H.BASS Larson Weejuns penny loafer / wine', 'wine'),
    'F107': ('Dr. Martens 1460 Smooth leather boots / black', 'black'),
    'W101': ('Burberry Kensington Heritage trench / honey', 'honey'),
    'W102': ('The North Face 1996 Retro Nuptse jacket / black', 'black'),
    'W103': ('Gloverall Original Monty duffle coat / navy', 'navy'),
    'W104': ('Red Wing 875 Classic Moc boots', 'wheat'),
    'W105': ('Timberland Premium 6-inch boots / wheat', 'wheat'),
    'W106': ('Uniqlo Ultra Light Down jacket / black', 'black'),
    'W107': ('Acne Studios Fringe wool scarf / grey melange', 'grey melange'),
}
# Pieces whose printed name starts with no colour word (gym-brand product names). Colour chosen by name from the product, approximate.
NO_COLOUR_IN_NAME = {
    'F015': 'navy', 'F018': 'black', 'F019': 'black', 'F017': 'black', 'F121': 'black', 'F122': 'navy', 'F124': 'black', 'F012': 'black',
    'F123': 'grey', 'F120': 'grey', 'F011': 'black', 'S120': 'black', 'S121': 'black', 'S122': 'grey', 'S123': 'white', 'S124': 'olive', 'W121': 'charcoal', 'W122': 'ecru',
    'W123': 'grey', 'W124': 'grey', 'R002': 'striped', 'R013': 'muted', 'F007': 'petrol',
}
# Keywords for the slot cross-check, as in the brief (a reading of the name only; the index slot always wins).
# Hoodies and cardigans are left out on purpose: the guide files some as topwear and some as overwear.
SLOT_WORDS = [
    ('footwear', r'\b(shoes?|sneakers?|loafers?|boots?|sandals?|trainers?)\b'),
    ('accessory', r'\b(belt|watch|cap|sunglasses|bag|tote|scarf|tie|beanie)\b'),
    ('bottom', r'\b(shorts?|trousers|chinos|jeans|pants?|joggers?|sweatpants?)\b'),
    ('layer', r'\b(jacket|blazer|coat|overshirt|parka|bomber|trench)\b'),
    ('top', r'\b(tee|shirt|polo|sweater|henley|crewneck|knit|roll neck|half-zip|merino|tank)\b'),
]
SPORT_WORDS = r'\b(performance|running|distance|interval|session|output|recover|foundation|tactical|training|metcon|journey|swim)\b'


def colour_of(code, name):
    """Return (colourName, rgb) or (None, None) when the name has no colour in the table."""
    if code in FLAGSHIPS:
        key = FLAGSHIPS[code][1]
        return key, COLOURS[key]
    low = name.lower()
    best = None
    for key in COLOURS:
        if (low == key or low.startswith(key + ' ')) and (best is None or len(key) > len(best)):
            best = key
    trailing = re.search(r' - ([a-z ]+)$', low)  # 'Interval training trousers - light grey'
    if best is None and trailing and trailing.group(1) in COLOURS:
        return trailing.group(1), COLOURS[trailing.group(1)]
    if best is None and code in NO_COLOUR_IN_NAME:
        best = NO_COLOUR_IN_NAME[code]
        return best, COLOURS[best]
    if best is None:
        return None, None
    return name[:len(best)], COLOURS[best]


def sub_type_of(name):
    """A SubType from @sparta/taxonomy by keyword, or None when none fits (sunglasses)."""
    n = name.lower()
    has = lambda p: re.search(p, n) is not None
    sport = has(SPORT_WORDS)
    if has(r'sunglasses|wayfarer|gloves'): return None  # nothing in the taxonomy fits
    if has(r'\bbelt\b'): return 'Belt'
    if has(r'\bwatch\b'): return 'Watch'
    if has(r'\bcap\b|beanie'): return 'Cap'
    if has(r'\bscarf\b'): return 'Scarf'
    if has(r'\btie\b'): return 'Tie'
    if has(r'\b(tote|bag|backpack)\b'): return 'Bag'
    if has(r'sandals?'): return 'Sandals'
    if has(r'boots?|chelsea'): return 'Boots'
    if has(r'loafers?|oxford shoes|derby|dress shoes|monk'): return 'Formal shoes'
    if has(r'shoes?|sneakers?|trainers?|samba|chuck|tai-chi|runner'): return 'Sneakers'
    if has(r'blazer'): return 'Blazer'
    if has(r'coaches jacket'): return 'Track jacket'
    if has(r'coat\b|\btrench\b|duffle'): return 'Coat'
    if has(r'jacket|bomber|overshirt|parka|nuptse|biker|perfecto|shell|windbreaker|blouson'): return 'Jacket'
    if has(r'hoodie'): return 'Hoodie'
    if has(r'cardigan'): return 'Cardigan'
    if has(r'\bpolo\b'): return 'Polo'
    if has(r'jeans|\b501\b'): return 'Jeans'
    if has(r'chinos'): return 'Chinos'
    if has(r'sweatpants?'): return 'Joggers'
    if has(r'joggers?'): return 'Track pants' if sport else 'Joggers'
    if has(r'shorts?'): return 'Sports shorts' if sport else 'Shorts'
    if has(r'trousers|\bpants?\b'): return 'Track pants' if sport and not has(r'chino|wool|linen|twill') and not has(r'\bkurt\b') else 'Trousers'
    if has(r'sweater|crewneck|merino|knit|roll neck|half-zip|jumper|fleece|cashmere|lambswool'): return 'Sweater'
    if has(r'\btee\b|t-shirt|\btank\b'): return 'Sports T-shirt' if sport else 'T-shirt'
    if has(r'henley'): return 'T-shirt'
    if has(r'shirt|button-down'): return 'Sports T-shirt' if sport else 'Shirt'
    return None


def slot_by_keyword(name):
    n = name.lower()
    for slot, pattern in SLOT_WORDS:
        if re.search(pattern, n):
            return slot
    return None


def fail(message):
    print('ERROR: ' + message, file=sys.stderr)
    sys.exit(1)


def read_slots(lines):
    """Item index headers: '<code> / <SLOT>' or '<code> / <SLOT> / FLAGSHIP'. Returns code -> slot; stops on a conflict."""
    slots = {}
    flagship = set()
    head = re.compile(r'^(?:[A-Z+]+ / ITEM INDEX )?([SFWR]\d{3}) / (TOPWEAR|BOTTOMWEAR|OVERWEAR|FOOTWEAR|ACCESSORIES)( / FLAGSHIP)?$')
    for line in lines:
        m = head.match(line.strip())
        if not m:
            continue
        slot = SLOT_OF_HEADER[m.group(2)]
        if slots.get(m.group(1), slot) != slot:
            fail('slot conflict in the item index for ' + m.group(1))
        slots[m.group(1)] = slot
        if m.group(3):
            flagship.add(m.group(1))
    return slots, flagship


def read_looks(lines):
    """Walk the text; each look runs from its title line to its ITEMS line."""
    title = re.compile(r'^((?:SU|FA|WI)\d{2}) / (.+)$')
    setting = re.compile(r'^([A-Z][A-Z ]*?)(?: / ([A-Z][A-Z0-9 \-&/]*?))? \| (.+)$')  # a few looks print no activity
    badge = re.compile(r'^(SUMMER|FALL|WINTER)(\+(SUMMER|FALL|WINTER))*$')
    piece = re.compile(r'^([SFWR]\d{3}) / (.+)$')
    stop = re.compile(r'^(TOPWEAR|BOTTOMWEAR|OVERWEAR|FOOTWEAR|ACCESSORIES)\b|^HOW TO WEAR IT|^ITEMS:|^[SFWR]\d{3} / |^(SUMMER|FALL|WINTER)\b')
    looks = []
    names = {}
    i = 0
    while i < len(lines):
        t = title.match(lines[i].strip())
        s = setting.match(lines[i + 1].strip()) if t and i + 1 < len(lines) else None
        if not (t and s):
            i += 1
            continue
        if i == 0 or not badge.match(lines[i - 1].strip()):
            fail('no season badge before ' + t.group(1))
        seasons = [SEASON_WORD[w] for w in lines[i - 1].strip().split('+')]
        j = i + 2
        found = {}
        items = None
        while j < len(lines):
            line = lines[j].strip()
            if line.startswith('ITEMS:'):
                items = [c.strip() for c in line[len('ITEMS:'):].split('/')]
                break
            p = piece.match(line)
            if p and not re.match(r'^(TOPWEAR|BOTTOMWEAR|OVERWEAR|FOOTWEAR|ACCESSORIES|FLAGSHIP)\b', p.group(2)):
                text = p.group(2)
                k = j + 1
                while k < len(lines) and not stop.match(lines[k].strip()) and lines[k].strip():  # a wrapped name continues on the next line
                    text += ' ' + lines[k].strip()
                    k += 1
                found[p.group(1)] = text
            j += 1
        if items is None:
            fail('no ITEMS line for ' + t.group(1))
        for code in items:
            if code not in found:
                fail('%s lists %s but the look page has no such piece line' % (t.group(1), code))
            old = names.get(code)
            if old is None or len(found[code]) > len(old):
                names[code] = found[code]  # the longest wording wins when a name wraps differently on another page
        looks.append({'id': t.group(1), 'title': t.group(2).strip(), 'setting': s.group(1), 'activity': s.group(2) or '', 'temperature': s.group(3).strip(),
                      'seasons': seasons, 'pieces': items})
        i = j + 1
    return looks, names


def ts_str(v):
    return "'" + v.replace('\\', '\\\\').replace("'", "\\'") + "'"


def main():
    if len(sys.argv) != 3:
        fail('usage: parse_guide.py <guide.txt> <out.ts>')
    with open(sys.argv[1], encoding='utf-8') as f:
        text = f.read()
    lines = text.split('\n')
    slots, flagship = read_slots(lines)
    looks, names = read_looks(lines)

    problems = []
    if set(FLAGSHIPS) != flagship:
        problems.append('flagship codes differ: table %s, index %s' % (sorted(set(FLAGSHIPS) ^ flagship), ''))
    flat = re.sub(r'\s+', ' ', text)
    for code, (name, _) in FLAGSHIPS.items():
        for part in name.split(' / ')[0].replace('/', ' ').split(' ')[:3]:
            if part not in flat:
                problems.append('flagship %s: %r not in the guide text' % (code, part))
    per_season = {'SU': 0, 'FA': 0, 'WI': 0}
    per_setting = {}
    for look in looks:
        per_season[look['id'][:2]] += 1
        per_setting[look['setting']] = per_setting.get(look['setting'], 0) + 1
    pieces = {}
    null_sub, no_colour, disagree = [], [], []
    seen = set()
    for look in looks:
        for code in look['pieces']:
            if code in seen:
                continue
            seen.add(code)
            name = FLAGSHIPS[code][0] if code in FLAGSHIPS else names[code]
            if code not in slots:
                problems.append('piece %s has no slot header in the item index' % code)
                continue
            colour_name, rgb = colour_of(code, name)
            if colour_name is None:
                no_colour.append((code, name))
                continue
            sub = sub_type_of(name)
            if sub is None:
                null_sub.append((code, name))
            guess = slot_by_keyword(name)
            if guess is not None and guess != slots[code]:
                disagree.append((code, name, slots[code], guess))
            pieces[code] = {'code': code, 'slot': slots[code], 'name': name, 'colourName': colour_name, 'rgb': rgb, 'subType': sub}

    print('looks: %d (summer %d, fall %d, winter %d)' % (len(looks), per_season['SU'], per_season['FA'], per_season['WI']))
    print('looks per setting: ' + ', '.join('%s %d' % kv for kv in sorted(per_setting.items())))
    print('distinct pieces: %d' % len(pieces))
    print('pieces with a null sub-type: %d' % len(null_sub))
    for code, name in null_sub:
        print('  null sub-type: %s / %s' % (code, name))
    print('pieces whose colour name is not in the table: %d' % len(no_colour))
    for code, name in no_colour:
        print('  no colour: %s / %s' % (code, name))
    print('slot disagreements (index slot used): %d' % len(disagree))
    for code, name, used, guess in disagree:
        print('  %s / %s: index says %s, name reads as %s' % (code, name, used, guess))

    if len(looks) != EXPECTED_LOOKS:
        problems.append('expected %d looks, read %d' % (EXPECTED_LOOKS, len(looks)))
    if no_colour:
        problems.append('%d pieces have no colour in the table' % len(no_colour))
    for p in problems:
        print('ERROR: ' + p, file=sys.stderr)
    if problems:
        sys.exit(1)

    out = []
    out.append('// GENERATED FILE. Do not edit by hand.')
    out.append('// Written by workflow/demo/guide/parse_guide.py from the text of the Sparta Outfit Guide (extracted by workflow/demo/guide/extract_text.swift).')
    out.append('// Regenerate: python3 -I workflow/demo/guide/parse_guide.py <guide.txt> apps/web/lib/demo-guide-looks.ts')
    out.append('// Colours (rgb) are approximate sRGB values chosen by colour NAME, not measured from the guide photographs; no guide photograph is used anywhere.')
    out.append("import type { Slot } from '@sparta/rules';")
    out.append("import type { SubType } from '@sparta/taxonomy';")
    out.append('')
    out.append('export interface GuidePiece { code: string; slot: Slot; name: string; colourName: string; rgb: readonly [number, number, number]; subType: SubType | null }')
    out.append("export type GuideSeason = 'Summer' | 'Autumn' | 'Winter';")
    out.append('export interface GuideLook { id: string; title: string; setting: string; activity: string; seasons: readonly GuideSeason[]; temperature: string; pieces: readonly string[] }')
    out.append('')
    out.append('export const GUIDE_PIECES: Readonly<Record<string, GuidePiece>> = {')
    for code in sorted(pieces):
        p = pieces[code]
        sub = 'null' if p['subType'] is None else ts_str(p['subType'])
        out.append('  %s: { code: %s, slot: %s, name: %s, colourName: %s, rgb: [%d, %d, %d], subType: %s },' % (
            ts_str(code), ts_str(code), ts_str(p['slot']), ts_str(p['name']), ts_str(p['colourName']), p['rgb'][0], p['rgb'][1], p['rgb'][2], sub))
    out.append('};')
    out.append('')
    out.append('export const GUIDE_LOOKS: readonly GuideLook[] = [')
    for l in looks:
        out.append('  { id: %s, title: %s, setting: %s, activity: %s, seasons: [%s], temperature: %s, pieces: [%s] },' % (
            ts_str(l['id']), ts_str(l['title']), ts_str(l['setting']), ts_str(l['activity']), ', '.join(ts_str(s) for s in l['seasons']),
            ts_str(l['temperature']), ', '.join(ts_str(c) for c in l['pieces'])))
    out.append('];')
    out.append('')
    with open(sys.argv[2], 'w', encoding='utf-8') as f:
        f.write('\n'.join(out))
    print('wrote %s (%d looks, %d pieces)' % (sys.argv[2], len(looks), len(pieces)))


main()
