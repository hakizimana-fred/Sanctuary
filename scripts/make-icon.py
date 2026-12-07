#!/usr/bin/env python3
"""Draws the launcher icon set into build/: a gothic sanctuary window holding a glowing cross above an open book,
on a midnight squircle. Renders at 2x and downsamples for clean edges. Outputs icon.png (1024) and icons/<n>x<n>.png."""
import math
import os
from PIL import Image, ImageChops, ImageDraw, ImageFilter

OUT = 1024
S = OUT * 2
k = S / 1024                                              # design coordinates are 1024-based
GOLD, GOLD_HI, GOLD_LO = (226, 186, 112), (250, 222, 160), (156, 118, 60)
CREAM, INK = (252, 242, 218), (176, 142, 92)


def P(x, y): return (x * k, y * k)
def poly(pts): return [P(x, y) for x, y in pts]


def bezier(p0, p1, p2, p3, n=40):
    out = []
    for i in range(n + 1):
        t = i / n; u = 1 - t
        out.append((u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                    u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1]))
    return out


def paste_grad(img, mask, y0, y1, top, bottom):
    """Fills `mask` with a vertical gradient spanning rows y0..y1 (design units)."""
    y0, y1 = int(y0 * k), int(y1 * k)
    g = Image.new("RGBA", (S, S), top + (255,)); d = ImageDraw.Draw(g)
    for y in range(y0, y1):
        t = (y - y0) / max(1, y1 - y0 - 1)
        d.line((0, y, S, y), fill=tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)) + (255,))
    d.rectangle((0, y1, S, S), fill=bottom + (255,))
    g.putalpha(mask)
    return Image.alpha_composite(img, g)


def mask_of(draw_fn):
    m = Image.new("L", (S, S), 0); draw_fn(ImageDraw.Draw(m)); return m


def glow(img, draw_fn, blur, rgba):
    m = mask_of(draw_fn).filter(ImageFilter.GaussianBlur(blur * k))
    layer = Image.new("RGBA", img.size, rgba[:3] + (0,)); layer.putalpha(m.point(lambda v: v * rgba[3] // 255))
    return Image.alpha_composite(img, layer)


# --- background squircle: midnight blue with a warm vignette behind the window ---
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
bgbox = (40, 40, 984, 984)
squircle = mask_of(lambda d: d.rounded_rectangle([v * k for v in bgbox], 230 * k, fill=255))
img = paste_grad(img, squircle, 0, 1024, (26, 30, 74), (8, 10, 28))
img = glow(img, lambda d: d.ellipse([c * k for c in (212, 150, 812, 760)]), 90, (255, 190, 100, 210))
ring = ImageChops.subtract(squircle, mask_of(lambda d: d.rounded_rectangle([v * k for v in (46, 46, 978, 978)], 226 * k, fill=255)))
img = Image.alpha_composite(img, Image.composite(Image.new("RGBA", (S, S), GOLD + (110,)), Image.new("RGBA", (S, S), (0, 0, 0, 0)), ring))

# --- gothic window: pointed arch, gold frame, glowing interior ---
cx = 512
def arch_pts(half, base, spring=490):
    """Equilateral gothic arch: vertical jambs to the spring line, then two arcs of radius 2*half meeting at the apex."""
    r = 2 * half
    left = [(cx + half + r * math.cos(math.radians(a)), spring - r * math.sin(math.radians(a))) for a in range(180, 119, -2)]
    right = [(cx - half + r * math.cos(math.radians(a)), spring - r * math.sin(math.radians(a))) for a in range(60, -1, -2)]
    return [(cx - half, base)] + left + right + [(cx + half, base)]
outer = poly(arch_pts(205, 650))
inner = poly(arch_pts(172, 650))
frame = ImageChops.subtract(mask_of(lambda d: d.polygon(outer, fill=255)), mask_of(lambda d: d.polygon(inner, fill=255)))
img = glow(img, lambda d: d.polygon(inner, fill=255), 0, (255, 190, 110, 60))                 # warm interior
img = glow(img, lambda d: d.polygon(outer, fill=255), 26, (255, 205, 130, 90))               # frame halo
img = paste_grad(img, frame, 118, 640, GOLD_HI, GOLD_LO)

# --- cross with soft light ---
ccy = 385
bar_v = (cx - 30, ccy - 150, cx + 30, ccy + 130)
bar_h = (cx - 92, ccy - 80, cx + 92, ccy - 22)
cross_draw = lambda d: (d.rounded_rectangle([v * k for v in bar_v], 6 * k, fill=255), d.rounded_rectangle([v * k for v in bar_h], 6 * k, fill=255))
img = glow(img, cross_draw, 38, (255, 214, 140, 235))
img = glow(img, cross_draw, 12, (255, 230, 170, 200))
img = paste_grad(img, mask_of(cross_draw), ccy - 150, ccy + 130, (255, 244, 214), (238, 200, 128))

# --- open book: curved pages, gold cover, spine shadow ---
sp = (cx, 745)
def page(sign):
    top = bezier((cx + sign * 8, 668), (cx + sign * 90, 636), (cx + sign * 230, 628), (cx + sign * 350, 656))
    bot = bezier((cx + sign * 350, 836), (cx + sign * 230, 808), (cx + sign * 90, 816), (cx + sign * 8, 850))
    return poly(top + bot)
cover = poly(bezier((cx - 372, 672), (cx - 240, 638), (cx - 90, 650), (cx, 690)) + bezier((cx, 690), (cx + 90, 650), (cx + 240, 638), (cx + 372, 672))
             + bezier((cx + 372, 862), (cx + 240, 830), (cx + 90, 842), (cx, 880)) + bezier((cx, 880), (cx - 90, 842), (cx - 240, 830), (cx - 372, 862)))
img = glow(img, lambda d: d.polygon(cover, fill=255), 14, (0, 0, 0, 120))
img = paste_grad(img, mask_of(lambda d: d.polygon(cover, fill=255)), 630, 880, GOLD_HI, GOLD_LO)
for s in (-1, 1):
    pm = mask_of(lambda d, s=s: d.polygon(page(s), fill=255))
    img = paste_grad(img, pm, 628, 850, (255, 250, 236), (240, 224, 188))
d = ImageDraw.Draw(img)
for s in (-1, 1):
    for i in range(5):                                                   # lines of text following the page curve
        y0 = 690 + i * 26
        pts = bezier((cx + s * 40, y0 + 12), (cx + s * 110, y0 - 6), (cx + s * 220, y0 - 10), (cx + s * 312, y0 + 8))
        d.line(poly(pts), fill=INK + (255,), width=int(6 * k), joint="curve")
shade = glow(Image.new("RGBA", (S, S), (0, 0, 0, 0)), lambda dd: dd.rectangle([P(cx - 5, 664), P(cx + 5, 850)], fill=255), 8, (90, 60, 20, 150))
img = Image.alpha_composite(img, shade)

# --- clip to squircle, downsample, write ---
img.putalpha(ImageChops.multiply(img.getchannel("A"), squircle))
final = img.resize((OUT, OUT), Image.LANCZOS)
os.makedirs("build/icons", exist_ok=True)
final.save("build/icon.png")
for n in (16, 24, 32, 48, 64, 128, 256, 512):
    final.resize((n, n), Image.LANCZOS).save(f"build/icons/{n}x{n}.png")
print("ok")
