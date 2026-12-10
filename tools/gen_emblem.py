#!/usr/bin/env python3
"""Generate the Arcana Intelligence emblem, card art and favicon.

The geometry is traced from the brand sheet. Everything is drawn in a
440 x 600 card-shaped viewBox, in `currentColor` plus three CSS custom
properties so one drawing works on paper and on indigo:

    --em-orbit   the orbit ring / accent strokes
    --em-moon    the crescent
    --em-paper   knock-out fill (joints, hubs)

Run from the repository root:

    python3 tools/gen_emblem.py

It rewrites
    assets/img/emblem.svg      standalone emblem, brand colours
    assets/img/favicon.svg     app-icon variant
and replaces the block between `<!-- sprite:start -->` and
`<!-- sprite:end -->` in index.html.
"""
import math
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
CX, CY = 220.0, 300.0
ACCENT = "style=\"{prop}:var(--em-orbit,#7A67A7)\""


def f(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def star(cx, cy, hx, hy, k=0.08):
    """Four-point star with concave sides; k sets how fat the waist is."""
    pts = [(cx, cy - hy), (cx + hx, cy), (cx, cy + hy), (cx - hx, cy)]
    ctr = [
        (cx + hx * k, cy - hy * k),
        (cx + hx * k, cy + hy * k),
        (cx - hx * k, cy + hy * k),
        (cx - hx * k, cy - hy * k),
    ]
    d = f"M{f(pts[0][0])} {f(pts[0][1])}"
    for i in range(4):
        nx, ny = pts[(i + 1) % 4]
        d += f"Q{f(ctr[i][0])} {f(ctr[i][1])} {f(nx)} {f(ny)}"
    return d + "Z"


def polar(r, deg, cx=CX, cy=CY):
    a = math.radians(deg)
    return cx + r * math.cos(a), cy - r * math.sin(a)


def dot_run(angles, r, cy, radii):
    out = []
    for a, rad in zip(angles, radii):
        x, y = polar(r, a, CX, cy)
        out.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(rad)}"/>')
    return out


ORBIT = (
    "M-164 0A164 50 0 1 0 164 0A164 50 0 1 0 -164 0Z"
    "M-155 1.2A155 45.8 0 1 1 155 -1.2A155 45.8 0 1 1 -155 1.2Z"
)


# --------------------------------------------------------------------------
# Card frame: double border rising to the pole stars, arch, corner fans.
# --------------------------------------------------------------------------
def frame(arch=True):
    g = []
    L, R, T, B = 38, 402, 68, 532
    outer = (
        f"M{L} 271V{T + 13}Q{L} {T} {L + 13} {T}H128C160 {T} 174 46 207 41.5"
        f"M{R} 271V{T + 13}Q{R} {T} {R - 13} {T}H312C280 {T} 266 46 233 41.5"
        f"M{L} 325V{B - 13}Q{L} {B} {L + 13} {B}H128C160 {B} 174 554 207 558.5"
        f"M{R} 325V{B - 13}Q{R} {B} {R - 13} {B}H312C280 {B} 266 554 233 558.5"
    )
    g.append(f'<path d="{outer}" fill="none" stroke="currentColor" stroke-width="3.1" stroke-linecap="round"/>')

    l2, r2, t2, b2 = 52, 388, 82, 518
    inner = (
        f"M{l2} 283V{t2 + 8}Q{l2} {t2} {l2 + 8} {t2}H124C158 {t2} 176 62 211 55.5"
        f"M{r2} 283V{t2 + 8}Q{r2} {t2} {r2 - 8} {t2}H316C282 {t2} 264 62 229 55.5"
        f"M{l2} 313V{b2 - 8}Q{l2} {b2} {l2 + 8} {b2}H124C158 {b2} 176 538 211 544.5"
        f"M{r2} 313V{b2 - 8}Q{r2} {b2} {r2 - 8} {b2}H316C282 {b2} 264 538 229 544.5"
    )
    g.append(f'<path d="{inner}" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>')

    if arch:
        g.append(f'<ellipse cx="{f(CX)}" cy="{f(CY)}" rx="166" ry="244" fill="none" stroke="currentColor" stroke-width="1.1"/>')

    rays = []
    for ox, oy, sx, sy in [(l2 + 3, t2 + 3, 1, 1), (r2 - 3, t2 + 3, -1, 1), (l2 + 3, b2 - 3, 1, -1), (r2 - 3, b2 - 3, -1, -1)]:
        for ang, ln in [(9, 40), (27, 47), (45, 50), (63, 47), (81, 40)]:
            a = math.radians(ang)
            x1, y1 = ox + sx * 4 * math.cos(a), oy + sy * 4 * math.sin(a)
            x2, y2 = ox + sx * ln * math.cos(a), oy + sy * ln * math.sin(a)
            rays.append(f"M{f(x1)} {f(y1)}L{f(x2)} {f(y2)}")
    g.append(f'<path d="{"".join(rays)}" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/>')

    poles = star(CX, 41, 26, 30, 0.075) + star(CX, 559, 26, 30, 0.075) + star(37, 298, 25, 30, 0.075) + star(403, 298, 25, 30, 0.075)
    g.append(f'<path d="{poles}" fill="currentColor"/>')
    return g


def dotted_ring(top=True, bottom=True):
    ring_r, ring_cy = 160, 298
    taper = [0.7, 1.0, 1.25, 1.5]
    d = []
    for side in (1, -1):
        def ang(a, side=side):
            return a if side == 1 else 180 - a
        if top:
            d += dot_run([ang(a) for a in (155.5, 149.5, 143.5, 137.5)], ring_r, ring_cy, taper)
            d += dot_run([ang(a) for a in (122.5, 116.5, 110.5, 104.5)], ring_r, ring_cy, taper[::-1])
            sx, sy = polar(ring_r, ang(130), CX, ring_cy)
            d.append(f'<rect x="{f(sx - 2.6)}" y="{f(sy - 2.6)}" width="5.2" height="5.2" transform="rotate({f(-(ang(130) - 90))} {f(sx)} {f(sy)})"/>')
        if bottom:
            d += dot_run([ang(a) for a in (239, 243.5, 248, 252.5)], ring_r, ring_cy + 2, taper)
    return f'<g fill="currentColor">{"".join(d)}</g>'


# --------------------------------------------------------------------------
# The A-I monogram with its orbit, guiding star and crescent.
# --------------------------------------------------------------------------
A_PATH = (
    "M216 160L222.4 160L344 412.5L304 412.5L203.6 207.5L113.6 412.5L108.4 412.5Z"
    "M77 414V411.4C96 410.6 105 405 111 394L116.5 394C119.5 405 127 410.6 147 411.4V414Z"
    "M281 414V411.4C290 410.6 294.5 405 296.5 394L335 394C339 405 346.5 410.6 366 411.4V414Z"
)
I_PATH = (
    "M184 321H257V324.2C243.5 325 238 328.5 236.5 337V454C238 462.5 243.5 466 257 466.8V470H184V466.8"
    "C197.5 466 203 462.5 204.5 454V337C203 328.5 197.5 325 184 324.2Z"
)
MOON_PATH = "M174 480A46.9 46.9 0 1 0 266 480A47.4 47.4 0 0 1 174 480Z"


def monogram(clip_id="em-front"):
    g = []
    orbit_fill = ACCENT.format(prop="fill")
    g.append(f'<g transform="translate(220 303) rotate(-23)"><path d="{ORBIT}" fill-rule="evenodd" {orbit_fill}/></g>')
    g.append(f'<path d="{A_PATH}" fill="currentColor"/>')
    g.append(
        f'<g transform="translate(220 303) rotate(-23)" clip-path="url(#{clip_id})">'
        f'<path d="{ORBIT}" fill-rule="evenodd" {orbit_fill}/></g>'
    )
    g.append(f'<path d="{I_PATH}" fill="currentColor"/>')
    g.append(f'<path d="{star(CX, 287, 27, 31, 0.085)}" fill="currentColor"/>')
    return g


def emblem():
    g = frame()
    g.append(f'<circle cx="{f(CX)}" cy="296" r="133" fill="none" stroke="currentColor" stroke-width="1.1"/>')
    g.append(dotted_ring())
    guide = star(CX, 110, 3.6, 49, 0.02) + star(CX, 110, 56, 3.0, 0.02)
    g.append(f'<path d="{guide}" fill="currentColor"/>')
    g.append(f'<path d="{star(CX, 110, 14, 14, 0.06)}" fill="currentColor" transform="rotate(45 {f(CX)} 110)"/>')
    g.append(f'<path d="M{f(CX)} 150V162M{f(CX)} 224V262" stroke="currentColor" stroke-width="0.9"/>')
    g += monogram()
    g.append(f'<path d="{MOON_PATH}" style="fill:var(--em-moon,#A9A5BA)"/>')
    g.append(f'<circle cx="{f(CX)}" cy="494.5" r="2.3" fill="currentColor"/>')
    return g


# --------------------------------------------------------------------------
# Card faces. Each is the frame plus one line glyph inside the circle.
# --------------------------------------------------------------------------
LINE = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"'
LINE_ACCENT = 'fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ' + ACCENT.format(prop="stroke")
KNOCK = 'style="fill:var(--em-paper,#F4F2F1)" stroke="currentColor" stroke-width="1.6"'


def card_base():
    g = frame()
    g.append(f'<circle cx="{f(CX)}" cy="296" r="133" fill="none" stroke="currentColor" stroke-width="1.1"/>')
    g.append(dotted_ring(top=True, bottom=True))
    return g


def glyph_magician():
    """I - The Magician: the lemniscate, a raised wand, four tools on the table."""
    g = []
    g.append(
        f'<path d="M220 218C236 196 264 198 264 218C264 238 236 240 220 218C204 196 176 198 176 218C176 238 204 240 220 218Z" {LINE_ACCENT}/>'
    )
    g.append(f'<path d="M220 252V322" {LINE}/>')
    g.append(f'<path d="{star(220, 252, 9, 13, 0.1)}" fill="currentColor"/>')
    # table
    g.append(f'<path d="M140 352H300M152 352V390M288 352V390" {LINE}/>')
    # coin, cup, sword, wand
    g.append(f'<circle cx="163" cy="339" r="9.5" {LINE}/>')
    g.append(f'<path d="{star(163, 339, 4.2, 4.2, 0.12)}" fill="currentColor"/>')
    g.append(f'<path d="M188 322V330A9 9 0 0 0 206 330V322ZM197 339V351M191 351.5H203" {LINE}/>')
    g.append(f'<path d="M246 351V312M240 339H252M246 312L243.5 318M246 312L248.5 318" {LINE}/>')
    g.append(f'<path d="M270 351L286 322" {LINE}/>')
    g.append(f'<circle cx="287.5" cy="319.5" r="2.6" fill="currentColor"/>')
    return g


def glyph_chariot():
    """VII - The Chariot: a wheeled base carrying an articulated arm."""
    g = []
    # wheels
    for wx in (172, 268):
        g.append(f'<circle cx="{wx}" cy="356" r="24" {LINE}/>')
        spokes = "".join(
            f"M{f(wx + 6 * math.cos(math.radians(a)))} {f(356 + 6 * math.sin(math.radians(a)))}"
            f"L{f(wx + 24 * math.cos(math.radians(a)))} {f(356 + 24 * math.sin(math.radians(a)))}"
            for a in range(0, 360, 45)
        )
        g.append(f'<path d="{spokes}" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>')
        g.append(f'<circle cx="{wx}" cy="356" r="5" {KNOCK}/>')
    # chassis
    g.append(f'<path d="M196 356H244M186 322H254L262 336M186 322L178 336" {LINE}/>')
    # arm
    g.append(f'<path d="M220 322L194 270L242 232L276 214" {LINE_ACCENT}/>')
    for jx, jy in ((220, 322), (194, 270), (242, 232)):
        g.append(f'<circle cx="{jx}" cy="{jy}" r="5.5" {KNOCK}/>')
    g.append(f'<path d="{star(282, 210, 10, 13, 0.1)}" fill="currentColor"/>')
    # reach arc
    arc = "".join(
        f'<circle cx="{f(194 + 62 * math.cos(math.radians(a)))}" cy="{f(270 - 62 * math.sin(math.radians(a)))}" r="1.1"/>'
        for a in range(96, 176, 11)
    )
    g.append(f'<g fill="currentColor">{arc}</g>')
    return g


def glyph_fool():
    """0 - The Fool: a path that leaves the ground for a star."""
    g = []
    g.append(f'<path d="M126 372H222L236 404" {LINE}/>')
    g.append(f'<path d="M146 372V362M166 372V366M186 372V362" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>')
    g.append(f'<circle cx="168" cy="250" r="23" {LINE}/>')
    g.append(f'<circle cx="168" cy="250" r="15" fill="none" stroke="currentColor" stroke-width="0.9"/>')
    # leap: dots along a quadratic from the cliff edge to the star
    p0, p1, p2 = (208, 362), (236, 300), (270, 256)
    dots = []
    for i in range(1, 9):
        t = i / 9
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t**2 * p2[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t**2 * p2[1]
        dots.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(0.9 + 0.12 * i)}"/>')
    g.append(f'<g {ACCENT.format(prop="fill")}>{"".join(dots)}</g>')
    g.append(f'<path d="{star(206, 352, 9, 13, 0.1)}" fill="currentColor"/>')
    g.append(f'<path d="{star(279, 244, 15, 20, 0.09)}" {ACCENT.format(prop="fill")}/>')
    return g


def glyph_hermit():
    """IX - The Hermit: one's own lantern, lit."""
    g = []
    g.append(f'<circle cx="220" cy="222" r="8" {LINE}/>')
    g.append(f'<path d="M192 254L220 232L248 254ZM197 254L190 338H250L243 254M181 338H259M192 348H248" {LINE}/>')
    g.append(f'<path d="{star(220, 296, 13, 21, 0.09)}" {ACCENT.format(prop="fill")}/>')
    glow = "".join(
        f'<circle cx="{f(220 + side * r * math.cos(math.radians(a)))}" cy="{f(296 - r * math.sin(math.radians(a)))}" r="{f(1.7 - 0.3 * k)}"/>'
        for side in (1, -1)
        for a in (-28, 0, 28)
        for k, r in enumerate((52, 63, 73, 82))
    )
    g.append(f'<g {ACCENT.format(prop="fill")}>{glow}</g>')
    g.append(f'<path d="{star(160, 232, 5, 7.5, 0.1)}{star(282, 226, 5, 7.5, 0.1)}{star(270, 364, 4, 6, 0.1)}" fill="currentColor"/>')
    return g


def glyph_justice():
    """XI - Justice: a level beam, two pans, nothing on either thumb."""
    g = []
    g.append(f'<path d="M220 246V370M204 370H236M196 377H244" {LINE}/>')
    g.append(f'<path d="M150 246H290" {LINE_ACCENT}/>')
    for px in (150, 290):
        g.append(f'<path d="M{px} 246L{px - 19} 306M{px} 246L{px + 19} 306M{px - 23} 306A23 12 0 0 0 {px + 23} 306Z" {LINE}/>')
        g.append(f'<circle cx="{px}" cy="246" r="3.2" fill="currentColor"/>')
    g.append(f'<circle cx="220" cy="246" r="5.5" {KNOCK}/>')
    g.append(f'<path d="{star(220, 214, 10, 15, 0.1)}" fill="currentColor"/>')
    return g


def glyph_star():
    """XVII - The Star: one guiding star, seven lesser ones, water below."""
    g = []
    for a in range(18, 163, 24):
        x, y = 220 + 74 * math.cos(math.radians(a)), 276 - 74 * math.sin(math.radians(a))
        g.append(f'<path d="{star(x, y, 5, 7.5, 0.1)}" fill="currentColor"/>')
    g.append(f'<path d="{star(220, 266, 27, 38, 0.085)}" {ACCENT.format(prop="fill")}/>')
    g.append(f'<path d="{star(220, 266, 13, 13, 0.08)}" fill="currentColor" transform="rotate(45 220 266)"/>')
    drops = "".join(f'<circle cx="220" cy="{y}" r="{f(1.6 - 0.2 * i)}"/>' for i, y in enumerate(range(314, 345, 10)))
    g.append(f'<g {ACCENT.format(prop="fill")}>{drops}</g>')
    g.append(f'<path d="M160 358q10 -7 20 0t20 0t20 0t20 0t20 0t20 0M180 372q10 -7 20 0t20 0t20 0t20 0" {LINE}/>')
    return g


# --------------------------------------------------------------------------
# The celestial wheel behind the hero emblem, and the star field.
# --------------------------------------------------------------------------
ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI",
         "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"]


def moon_lit(r, lit):
    """Right-lit part of a disc of radius r; lit runs 0 (new) to 1 (full)."""
    rx = r * abs(1 - 2 * lit)
    sweep = 0 if lit < 0.5 else 1
    return f"M0 {f(-r)}A{f(r)} {f(r)} 0 0 1 0 {f(r)}A{f(rx)} {f(r)} 0 0 {sweep} 0 {f(-r)}Z"


def wheel():
    """Drawn about the origin, radius 500: ticks, the 22 numerals, 8 moons."""
    s = 'fill="none" stroke="currentColor"'
    g = [
        f'<circle r="496" {s} stroke-width="1.5"/>',
        f'<circle r="466" {s} stroke-width="0.8"/>',
    ]
    ticks = []
    for d in range(0, 360, 2):
        a = math.radians(d)
        r2 = 488 if d % 10 == 0 else 476
        ticks.append(f"M{f(466 * math.cos(a))} {f(466 * math.sin(a))}L{f(r2 * math.cos(a))} {f(r2 * math.sin(a))}")
    g.append(f'<path d="{"".join(ticks)}" {s} stroke-width="0.8"/>')

    step = 360 / 22
    nums, seps = [], []
    for i, n in enumerate(ROMAN):
        nums.append(f'<text transform="rotate({f(i * step)}) translate(0 -417)">{n}</text>')
        seps.append(f'<path transform="rotate({f((i + 0.5) * step)})" d="{star(0, -427, 4, 7, 0.1)}"/>')
    g.append(
        '<g font-family="Newsreader, Georgia, serif" font-size="31" font-weight="500" '
        f'text-anchor="middle" fill="currentColor">{"".join(nums)}</g>'
    )
    g.append(f'<g fill="currentColor">{"".join(seps)}</g>')
    g.append(f'<circle r="392" {s} stroke-width="0.8"/>')
    g.append(f'<circle r="382" {s} stroke-width="1.1" stroke-dasharray="0.1 8" stroke-linecap="round"/>')

    moons = []
    for k in range(8):
        lit = (1 - math.cos(2 * math.pi * k / 8)) / 2
        flip = ' scale(-1 1)' if k > 4 else ""
        body = f'<circle r="14" {s} stroke-width="1"/>'
        if lit > 0.01:
            body += f'<path d="{moon_lit(14, lit)}" fill="currentColor"/>'
        moons.append(f'<g transform="rotate({k * 45}) translate(0 -338){flip}">{body}</g>')
        arc = []
        for d in range(8, 38, 5):
            a = math.radians(k * 45 + d - 90)
            arc.append(f'<circle cx="{f(338 * math.cos(a))}" cy="{f(338 * math.sin(a))}" r="1.1"/>')
        moons.append(f'<g fill="currentColor">{"".join(arc)}</g>')
    g += moons
    g.append(f'<circle r="294" {s} stroke-width="1.3"/>')
    g.append(f'<circle r="285" {s} stroke-width="0.6"/>')
    return g


def sky():
    """A fixed scatter of stars in a 1600 x 900 field."""
    import random
    rnd = random.Random(22)
    dots, stars = [], []
    for _ in range(120):
        x, y = rnd.uniform(0, 1600), rnd.uniform(0, 900)
        r = rnd.choice([0.7, 0.7, 0.9, 0.9, 1.1, 1.4, 1.8])
        o = rnd.choice([0.35, 0.5, 0.5, 0.7, 0.9])
        dots.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" opacity="{o}"/>')
    for _ in range(11):
        x, y = rnd.uniform(40, 1560), rnd.uniform(40, 860)
        h = rnd.uniform(5, 11)
        stars.append(star(x, y, h * 0.8, h, 0.09))
    return [f'<g fill="currentColor">{"".join(dots)}<path d="{"".join(stars)}" opacity="0.8"/></g>']


def card_back():
    g = frame()
    g.append(f'<circle cx="{f(CX)}" cy="{f(CY)}" r="133" fill="none" stroke="currentColor" stroke-width="1.1"/>')
    g.append(f'<circle cx="{f(CX)}" cy="{f(CY)}" r="96" fill="none" stroke="currentColor" stroke-width="0.9" stroke-dasharray="1 7" stroke-linecap="round"/>')
    for rot in (-23, 23):
        g.append(f'<g transform="translate(220 300) rotate({rot}) scale(0.9)"><path d="{ORBIT}" fill-rule="evenodd" {ACCENT.format(prop="fill")}/></g>')
    g.append(f'<path d="{star(CX, CY, 34, 46, 0.085)}" fill="currentColor"/>')
    g.append(f'<path d="{star(CX, CY, 15, 15, 0.08)}" fill="currentColor" transform="rotate(45 {f(CX)} {f(CY)})"/>')
    minor = star(CX, 128, 7, 10, 0.1) + star(CX, 472, 7, 10, 0.1)
    g.append(f'<path d="{minor}" fill="currentColor"/>')
    return g


def card(glyph, scale=1.18, dy=0):
    """Frame plus a glyph, enlarged about the centre of the circle."""
    inner = "".join(glyph)
    return card_base() + [
        f'<g transform="translate(220 {f(296 + dy)}) scale({scale}) translate(-220 -296)">{inner}</g>'
    ]


# --------------------------------------------------------------------------
# Output
# --------------------------------------------------------------------------
def symbol(sid, parts):
    return f'<symbol id="{sid}" viewBox="0 0 440 600">\n      ' + "\n      ".join(parts) + "\n    </symbol>"


def sprite():
    defs = '<defs><clipPath id="em-front"><rect x="-180" y="0" width="360" height="70"/></clipPath></defs>'
    symbols = [
        symbol("emblem", emblem()),
        symbol("card-magician", card(glyph_magician())),
        symbol("card-chariot", card(glyph_chariot(), 1.14, 6)),
        symbol("card-fool", card(glyph_fool(), 1.2, -14)),
        symbol("card-hermit", card(glyph_hermit(), 1.16, 4)),
        symbol("card-justice", card(glyph_justice(), 1.2, 0)),
        symbol("card-star", card(glyph_star(), 1.2, 4)),
        symbol("card-back", card_back()),
        '<symbol id="wheel" viewBox="-500 -500 1000 1000">\n      ' + "\n      ".join(wheel()) + "\n    </symbol>",
        '<symbol id="sky" viewBox="0 0 1600 900">' + "".join(sky()) + "</symbol>",
        '<symbol id="star" viewBox="0 0 24 24"><path d="' + star(12, 12, 10, 12, 0.085) + '" fill="currentColor"/></symbol>',
    ]
    return (
        '<svg class="sprite" xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" focusable="false">\n    '
        + defs
        + "\n    "
        + "\n    ".join(symbols)
        + "\n  </svg>"
    )


def resolve(svg, colours):
    """Replace var(--name, fallback) with a literal colour.

    The standalone files are opened by renderers that do not implement CSS
    custom properties, so they must not depend on them.
    """
    return re.sub(
        r"var\(--([\w-]+),\s*(#[0-9A-Fa-f]{3,8})\)",
        lambda m: colours.get(m.group(1), m.group(2)),
        svg,
    )


def standalone_emblem():
    body = "\n  ".join(emblem())
    return resolve(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 600" role="img" aria-label="Arcana Intelligence emblem" color="#221A5E">\n'
        "  <title>Arcana Intelligence</title>\n"
        '  <defs><clipPath id="em-front"><rect x="-180" y="0" width="360" height="70"/></clipPath></defs>\n'
        f"  {body}\n</svg>\n",
        {},
    )


def favicon():
    body = "\n    ".join(monogram("fav-front"))
    return resolve(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="Arcana Intelligence">\n'
        '  <defs><clipPath id="fav-front"><rect x="-180" y="0" width="360" height="70"/></clipPath></defs>\n'
        '  <rect width="512" height="512" rx="112" fill="#1B163B"/>\n'
        '  <g transform="translate(256 262) scale(1.2) translate(-220 -315)" color="#F4F2F1">\n'
        f"    {body}\n"
        f'    <path d="{star(CX, 126, 15, 22, 0.085)}" fill="currentColor"/>\n'
        "  </g>\n</svg>\n",
        {"em-orbit": "#B8ACDC"},
    )


def main():
    img = ROOT / "assets" / "img"
    img.mkdir(parents=True, exist_ok=True)
    (img / "emblem.svg").write_text(standalone_emblem())
    (img / "favicon.svg").write_text(favicon())

    index = ROOT / "index.html"
    if index.exists():
        html = index.read_text()
        pat = re.compile(r"(<!-- sprite:start -->).*?(<!-- sprite:end -->)", re.S)
        if not pat.search(html):
            raise SystemExit("index.html has no sprite markers")
        html = pat.sub(lambda m: f"{m.group(1)}\n  {sprite()}\n  {m.group(2)}", html)
        index.write_text(html)
        print("updated index.html sprite")
    print("wrote assets/img/emblem.svg, assets/img/favicon.svg")


if __name__ == "__main__":
    main()
