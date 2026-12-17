import sys
from PIL import Image, ImageDraw

out = sys.argv[1]
TEAL_TOP = (20, 150, 136)
TEAL_BOTTOM = (11, 94, 88)

def gradient(size):
    img = Image.new('RGB', (size, size))
    d = ImageDraw.Draw(img)
    for y in range(size):
        t = y / (size - 1)
        c = tuple(int(TEAL_TOP[i] + (TEAL_BOTTOM[i] - TEAL_TOP[i]) * t) for i in range(3))
        d.line([(0, y), (size, y)], fill=c)
    return img

def glyph(size, color, scale=1.0):
    """Ascending bars with a rising arrow, drawn on a transparent canvas (4x supersampled)."""
    S = size * 4
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    u = S * scale / 1024.0
    cx = S / 2
    base = cx + 300 * u
    bw = 120 * u
    gap = 56 * u
    heights = [190, 310, 450]
    x0 = cx - (3 * bw + 2 * gap) / 2
    for i, h in enumerate(heights):
        x = x0 + i * (bw + gap)
        d.rounded_rectangle([x, base - h * u, x + bw, base], radius=28 * u, fill=color)
    # rising arrow line above bars
    pts = [(cx - 300 * u, cx - 110 * u), (cx - 110 * u, cx - 260 * u), (cx + 30 * u, cx - 190 * u), (cx + 250 * u, cx - 390 * u)]
    d.line(pts, fill=color, width=int(44 * u), joint='curve')
    for p in pts[1:-1]:
        r = 22 * u
        d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=color)
    tip = pts[-1]
    a = 120 * u
    d.polygon([(tip[0] + 30 * u, tip[1] - 30 * u), (tip[0] - a + 30 * u, tip[1] - 20 * u), (tip[0] + 20 * u, tip[1] + a - 30 * u)], fill=color)
    return img.resize((size, size), Image.LANCZOS)

white = (255, 255, 255, 255)

icon = gradient(1024).convert('RGBA')
icon.alpha_composite(glyph(1024, white, 0.92))
icon.convert('RGB').save(f'{out}/icon.png')

# Android adaptive: foreground glyph inside the 66% safe zone, solid background.
fg = glyph(512, white, 0.62)
fg.save(f'{out}/android-icon-foreground.png')
gradient(512).save(f'{out}/android-icon-background.png')
glyph(432, white, 0.62).save(f'{out}/android-icon-monochrome.png')

# Splash: teal glyph on transparent background (background colour comes from app.json).
glyph(1024, (15, 118, 110, 255), 0.8).save(f'{out}/splash-icon.png')

fav = gradient(192).convert('RGBA')
fav.alpha_composite(glyph(192, white, 0.92))
fav.resize((48, 48), Image.LANCZOS).convert('RGB').save(f'{out}/favicon.png')
