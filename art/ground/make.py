# The ground's textures (render/ground2.ts), made from nothing but numbers: no photographs, no outside source.
#   python3 art/ground/make.py [out dir]      (numpy, Pillow; default src/assets/tex)
# Each file is one grey WebP of four squares, put back together into one RGBA texture when it is loaded:
#   top left: how light · top right: its hue (between the two colours the shader gives) · bottom: the slope, x and y
# All of them wrap round at their edges.
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../../src/assets/tex')
N = 1024

def noise(fmin=2, beta=1.6, fmax=1e9, seed=0, ax=1, ay=1, n=N):
    r = np.random.default_rng(seed)
    fy = np.fft.fftfreq(n, 1 / n)[:, None] * ay; fx = np.fft.rfftfreq(n, 1 / n)[None] * ax
    f = np.hypot(fx, fy); a = np.where((f >= fmin) & (f <= fmax), 1 / np.maximum(f, 1) ** beta, 0)
    x = np.fft.irfft2(a * np.exp(2j * np.pi * r.random(f.shape)), s=(n, n)); x -= x.mean(); return x / x.std()
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def blur(a, r):
    f = np.hypot(np.fft.fftfreq(N)[:, None], np.fft.rfftfreq(N)[None])
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * f * r) ** 2), s=(N, N))
def slope(h, k):   # h in pixels of height
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * k
    l = np.sqrt(1 + dx * dx + dy * dy); return dx / l * .5 + .5, dy / l * .5 + .5
def save(name, lum, hue, h, k, q=74):
    sx, sy = slope(h, k)
    a = np.vstack([np.hstack([lum, hue]), np.hstack([sx, sy])])
    p = os.path.join(OUT, name + '.webp'); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(p, quality=q, method=6)
    print(name, os.path.getsize(p) // 1024, 'KB', 'mean light %.3f hue %.3f  slope sd %.3f' % (lum.mean(), hue.mean(), sx.std() * 2))

# ---- dry coral sand, 1.2 m across: grain, soft pits a finger wide, specks of shell (pale) and stone (dark)
def sand():
    g = noise(90, .35, seed=1); lo = noise(2, 1.7, seed=3); pit = noise(10, 1.2, 90, seed=6); mid = noise(24, .8, 120, seed=9)
    h = 2.6 * pit + 1.0 * mid + .42 * g
    cav = h - blur(h, 9)                                       # hollows a little darker: they see less of the sky
    lum = .74 + .022 * lo + .026 * g + .034 * np.clip(cav, -3, 2)
    hue = np.clip(.42 + .10 * lo + .05 * noise(6, 1.2, seed=12), 0, 1)
    def specks(f0, th, dl, hu, seed):
        nonlocal lum, hue, h
        m = ss(th, th + .35, noise(f0, .3, f0 * 3.2, seed=seed)); lum = lum * (1 - m) + (lum + dl) * m; hue = hue * (1 - m) + hu * m; h = h + m * 1.3
    specks(60, 2.75, .17, .15, 21); specks(60, 2.85, .12, .95, 22); specks(75, 2.9, -.24, .6, 23); specks(110, 2.7, .15, .3, 24); specks(110, 2.9, -.2, .7, 25)
    save('g2_sand', lum, hue, h, .62)

# ---- the same sand where it has been walked on, 5 m across: old dents, a few tracks, wind-smoothed heaps.
# light: how open; hue: how much is shell and coral bits (strewn in drifts)
def trod():
    r = np.random.default_rng(40); y, x = np.mgrid[0:N, 0:N].astype(float); h = 3.0 * noise(2, 2.0, 14, seed=41) + 1.7 * noise(9, 1.6, 60, seed=42)
    px = N / 5.0
    def dent(cx, cy, a, L, W, d, sharp=7.):
        nonlocal h
        dx = (x - cx + N / 2) % N - N / 2; dy = (y - cy + N / 2) % N - N / 2
        m = (np.abs(dx) < L * 2.4) & (np.abs(dy) < L * 2.4); u = (dx * np.cos(a) + dy * np.sin(a)) / L; v = (-dx * np.sin(a) + dy * np.cos(a)) / (W * (1 + .22 * u))
        q = np.sqrt(np.abs(u) ** 2.4 + np.abs(v) ** 2.4) ** (1 / 1.2)
        h = np.where(m, h - d / (1 + np.exp(np.minimum((q - 1) * sharp, 60))) + d * .42 * np.exp(-((q - 1.32) / .28) ** 2), h)
    for i in range(120): L = r.uniform(.035, .10) * px; dent(*(r.random(2) * N), r.uniform(0, 6.28), L, L * r.uniform(.6, 1), r.uniform(1.0, 3.4), 4.)
    for (cx, cy, a, n) in ((.1, .22, .5, 9), (.62, .05, 2.2, 8), (.30, .85, -.35, 9), (.9, .55, 1.7, 7)):   # tracks: a small robot's feet, about 21 cm
        cx *= N; cy *= N
        for k in range(n):
            s = 1 if k % 2 else -1; a += r.normal(0, .10); cx += np.cos(a) * .33 * px; cy += np.sin(a) * .33 * px
            dent(cx - np.sin(a) * s * .095 * px, cy + np.cos(a) * s * .095 * px, a + s * .12, .105 * px, .062 * px, r.uniform(2.6, 5.0), 9.)
    h = blur(h, 1.1)
    lum = np.clip(.5 + .055 * (h - blur(h, 22)), .12, .8)
    drift = ss(-.4, 1.4, noise(2, 1.5, 20, seed=43)) * ss(1.1, 1.8, noise(46, .4, 150, seed=44))
    save('g2_trod', lum, drift, h, .62, 78)

# a stack of flat shapes (leaves, blades, sticks) laid one over the other, on a larger sheet that is then made to wrap
def shapes(n, make, seed, base_l, base_t, base_h):
    r = np.random.default_rng(seed); L, T, H = base_l.copy(), base_t.copy(), base_h.copy()
    for i in range(n):
        cx, cy = r.random(2) * N; g = make(r, i, n); R = int(np.ceil(g['r'])); yy, xx = np.mgrid[-R:R + 1, -R:R + 1].astype(float)
        a = g['a']; u = xx * np.cos(a) + yy * np.sin(a); v = -xx * np.sin(a) + yy * np.cos(a); m, l, t, hh = g['f'](u, v)
        iy = (int(cy) + np.arange(-R, R + 1)) % N; ix = (int(cx) + np.arange(-R, R + 1)) % N; q = np.ix_(iy, ix)
        under = H[q]; sh = np.roll(np.roll(m, 3, 0), 2, 1) * .30                     # each darkens a rim of what it lies on
        L[q] = L[q] * (1 - np.clip(sh - m, 0, 1) * .8); L[q] = L[q] * (1 - m) + l * m; T[q] = T[q] * (1 - m) + t * m
        top = under * .55 + hh + g['up']; H[q] = under * (1 - m) + top * m
    return L, T, H
def leaf(r, i, n, big=1.):
    px = N / 1.6; ln = r.uniform(.036, .070) * px * big; w = ln * r.uniform(.36, .56); dry = r.random(); k = r.uniform(-.0035, .0035); fold = r.uniform(.1, 1.); old = i / n
    tone = (.30 + .34 * old) * r.uniform(.72, 1.22); hue = np.clip(r.beta(2, 2) * .9 + .1, 0, 1); holes = r.random() < .22; ph = r.uniform(0, 6)
    def f(u, v):
        v = v - k * u * u; p = u / ln; half = w * np.clip(1 - np.abs(p) ** 2.2, 0, 1) ** .72 * (1 - .16 * p); d = half - np.abs(v); m = np.clip(d + .5, 0, 1) * (np.abs(p) < 1)
        s = np.abs(v) / np.maximum(half, 1); vein = np.exp(-(v / 1.1) ** 2); lat = ss(.74, 1., np.abs(((u * .16 - np.abs(v) * .22) % 1) - .5) * 2)
        l = tone * (1 + .30 * vein + .07 * lat - .20 * ss(.6, 1, s) + .10 * np.sin(u * .22 + ph))
        if holes: m = m * (np.hypot(u - ln * .3, v - w * .3) > w * .30)
        return m, l, hue + .10 * vein - .12 * ss(.5, 1, s), fold * 3.2 * s ** 1.5 + 1.4 * p * p - vein * .6 + .3 * lat
    return dict(r=ln * 1.15, a=r.uniform(0, 6.28), f=f, up=.9)
def stick(r, i, n):
    px = N / 1.6; ln = r.uniform(.03, .13) * px; w = r.uniform(1.2, 3.4); k = r.uniform(-.002, .002); tone = r.uniform(.22, .5)
    def f(u, v):
        v = v - k * u * u; m = np.clip(w - np.abs(v) + .5, 0, 1) * (np.abs(u) < ln); return m, tone * (1 - .3 * (np.abs(v) / w) ** 2 + .1 * np.sin(u * .7)), np.full_like(u, .35), np.sqrt(np.clip(1 - (v / w) ** 2, 0, 1)) * w
    return dict(r=ln + 4, a=r.uniform(0, 6.28), f=f, up=.8)
# ---- the forest floor, 1.6 m across: years of broad leaves gone brown over dark crumbs of soil, and sticks among them
def litter():
    g = noise(60, .5, seed=51); lo = noise(2, 1.6, seed=52); c = noise(16, .8, 90, seed=53)
    L = np.clip(.17 + .035 * c + .03 * g + .02 * lo, .04, .5); T = np.clip(.12 + .06 * lo + .06 * g, 0, 1); H = 1.5 * c + .5 * g
    L, T, H = shapes(1500, lambda r, i, n: leaf(r, i, n) if r.random() < .84 else stick(r, i, n), 54, L, T, H)
    H = blur(H, .7); L = L * (1 + .05 * g) * np.clip(1 + .05 * (H - blur(H, 14)), .5, 1.3)
    save('g2_litter', L, T, H, .55)

# ---- turf, 1.5 m across: fine blades, dry ones among them, sandy soil showing through
def turf():
    g = noise(70, .5, seed=61); c = noise(12, .9, 90, seed=62); den = noise(2, 1.6, 12, seed=63)
    L = np.clip(.42 + .04 * c + .04 * g, 0, 1); T = np.clip(.10 + .04 * g, 0, 1); H = 1.4 * c + .5 * g
    r0 = np.random.default_rng(64)
    def blade(r, i, n):
        px = N / 1.5; ln = r.uniform(.020, .062) * px; w = r.uniform(1.0, 2.3); k = r.uniform(-.006, .006); old = i / n; dry = r.random() < .30 - .12 * old
        tone = (.26 + .34 * old) * r.uniform(.8, 1.25) * (1.25 if dry else 1); hue = r.uniform(.30, .5) if dry else r.uniform(.72, 1.)
        def f(u, v):
            v = v - k * u * u; p = np.clip((u + ln) / (2 * ln), 0, 1); ww = w * (1 - p ** 2.2) + .25; m = np.clip(ww - np.abs(v) + .5, 0, 1) * (np.abs(u) < ln)
            return m, tone * (.62 + .55 * p) * (1 + .18 * np.sign(v)), np.full_like(u, hue), 2.6 * p + .5 * np.abs(v)
        return dict(r=ln * 1.1 + 3, a=r.uniform(0, 6.28), f=f, up=.35)
    L, T, H = shapes(13000, blade, 65, L, T, H)
    bare = ss(1.0, 1.9, den); L = L * (1 - bare * .7) + .46 * bare * .7; T = T * (1 - bare * .7) + .1 * bare * .7
    H = blur(H, .7); L = L * np.clip(1 + .06 * (H - blur(H, 10)), .5, 1.3)
    save('g2_turf', L, T, H, .55)

# ---- roots and bare patches of the forest floor, 5 m across. light: how much is swept bare; hue: root
def roots():
    r = np.random.default_rng(71); im = np.zeros((N, N)); hh = np.zeros((N, N)); S = 3
    def walk(x, y, a, w, n):
        pts = []
        for k in range(n):
            pts.append((x, y, w)); a += r.normal(0, .13); x += np.cos(a) * 5; y += np.sin(a) * 5; w *= .985
            if w > 3 and r.random() < .035: walk(x, y, a + r.choice((-1, 1)) * r.uniform(.4, .8), w * .66, int(n * .5))
        big = Image.new('L', (N, N), 0); d = ImageDraw.Draw(big)
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                for (x0, y0, w0) in pts: d.ellipse((x0 + ox - w0, y0 + oy - w0, x0 + ox + w0, y0 + oy + w0), fill=255)
        m = np.asarray(big) / 255.; hh[:] = np.maximum(hh, blur(m, 2.2) * (2.2 + pts[0][2] * .8)); im[:] = np.maximum(im, m)
    for i in range(9): walk(*(r.random(2) * N), r.uniform(0, 6.28), r.uniform(4, 9), int(r.uniform(70, 150)))
    bury = ss(-.6, .5, noise(2, 1.5, 14, seed=72)); lo = noise(2, 1.7, 30, seed=73)
    root = ss(.25, .8, blur(im, 1.)) * bury; h = hh * bury + 2.2 * lo + .25 * noise(30, .8, 200, seed=74) * root
    save('g2_roots', np.clip(ss(.3, 1.9, noise(2, 1.5, 40, seed=75)), 0, 1), root, h, .5, 78)

# ---- dug soil, 1.2 m across: earth turned with a digging stick and left to dry. Clods from a thumb's to half a hand's width, broken with
# flat faces and lying on one another over crumbs, a few stones, straw and dead root. (Its rows are the plot's own shape: ocean/ground-bits.ts)
def soil():
    px = N / 1.2; w = noise(2, 1.8, 16, seed=81); c = noise(14, .8, 80, seed=82); f = noise(60, .5, seed=83)
    L = np.clip(.34 + .030 * c + .035 * f + .015 * w, .1, .7); T = np.clip(.30 + .10 * w + .05 * f, 0, 1); H = 2.2 * c + .7 * f
    def clod(r, i, n):
        old = i / n; R = (.0045 + .021 * r.random() ** 3.2 * (.35 + .65 * old)) * px; e = r.uniform(.68, 1); ph = r.uniform(0, 6.28, 3); stone = r.random() < .035; tone = (.38 + .13 * old) * r.uniform(.84, 1.17); hue = r.uniform(.1, .75)
        fa = r.uniform(0, 6.28, 5); ft = r.uniform(.15, .85, 5); fo = r.uniform(.42, .95, 5)      # (its broken faces: planes cut off a dome)
        def g(u, v):
            v = v / e; th = np.arctan2(v, u); rim = R * (1 + (.03 if stone else .13) * np.sin(3 * th + ph[0]) + (.02 if stone else .08) * np.sin(5 * th + ph[1]) + (0 if stone else .05) * np.sin(9 * th + ph[2])); q = np.hypot(u, v) / rim
            m = np.clip((1 - q) * R * .8 + .5, 0, 1); d = np.sqrt(np.clip(1 - np.minimum(q, 1) ** 2, 0, 1))
            if not stone:
                for a, t, o in zip(fa, ft, fo): d = np.minimum(d, o - t * (u * np.cos(a) + v * np.sin(a)) / R * .8)
            d = np.clip(d, 0, 1); return m, (tone + .09 if stone else tone) * (.60 + .55 * d), np.full_like(u, .08 if stone else hue), R * .85 * d
        return dict(r=R * 1.45 + 2, a=r.uniform(0, 6.28), f=g, up=.6)
    def straw(r, i, n):
        ln = r.uniform(.010, .040) * px; wd = r.uniform(.7, 1.7); k = r.uniform(-.006, .006); tone = r.uniform(.50, .66)
        def g(u, v): v = v - k * u * u; m = np.clip(wd - np.abs(v) + .5, 0, 1) * (np.abs(u) < ln); return m, np.full_like(u, tone), np.full_like(u, .9), np.full_like(u, wd)
        return dict(r=ln + 4, a=r.uniform(0, 6.28), f=g, up=.5)
    L, T, H = shapes(5200, lambda r, i, n: straw(r, i, n) if r.random() < .018 else clod(r, i, n), 85, L, T, H)
    H = blur(H, .8); cav = H - blur(H, 12); L = L * (1 + .05 * f) * np.clip(1 + .045 * cav, .45, 1.25)      # (deep between the clods it is dark)
    save('g2_soil', np.clip(L * .48 / L.mean(), 0, 1), np.clip(T * .4 / T.mean(), 0, 1), H, .42)

# ---- the crowns of the forest from above, 9 m across: heaps of leaves with dark gaps. light: open to the sky; hue: young leaf
def crowns():
    r = np.random.default_rng(91); H = 2.0 * noise(3, 1.4, 40, seed=92); L = np.full((N, N), .16); T = np.full((N, N), .3)
    def clump(r, i, n):
        R = r.uniform(.12, .34) * N / 9 * 1.5; e = r.uniform(.7, 1); t = r.uniform(.1, .8); ph = r.uniform(0, 6, 3); old = i / n
        def f(u, v):
            th = np.arctan2(v, u); q = np.hypot(u, v / e) / (R * (1 + .16 * np.sin(5 * th + ph[0]) + .10 * np.sin(9 * th + ph[1]) + .07 * np.sin(17 * th + ph[2])))
            m = np.clip((1 - q) * R * .35 + .5, 0, 1); dome = np.sqrt(np.clip(1 - np.minimum(q, 1) ** 2, 0, 1)); return m, (.24 + .34 * old) * (.62 + .6 * dome), np.full_like(u, t) + .12 * dome, R * .5 * dome
        return dict(r=R * 1.4, a=r.uniform(0, 6.28), f=f, up=1.5)
    L, T, H = shapes(1500, clump, 93, L, T, H)
    def tip(r, i, n):   # the leaves themselves, a rosette's worth at a time
        ln = r.uniform(5, 10); w = ln * .42; tone = r.uniform(.8, 1.35); dt = r.uniform(-.2, .3)
        def f(u, v):
            m = np.clip(w * np.clip(1 - (u / ln) ** 2, 0, 1) - np.abs(v) + .4, 0, 1); return m, tone, dt, np.zeros_like(u)
        return ln, w, tone, dt, r.uniform(0, 6.28), f
    A = np.ones((N, N)); B = np.zeros((N, N)); E = np.zeros((N, N))
    for i in range(16000):
        ln, w, tone, dt, a, f = tip(r, i, 1); cx, cy = r.integers(0, N, 2); R = int(ln) + 2; yy, xx = np.mgrid[-R:R + 1, -R:R + 1].astype(float); u = xx * np.cos(a) + yy * np.sin(a); v = -xx * np.sin(a) + yy * np.cos(a)
        m, _, _, _ = f(u, v); q = np.ix_((cy + np.arange(-R, R + 1)) % N, (cx + np.arange(-R, R + 1)) % N); A[q] = A[q] * (1 - m) + tone * m; B[q] = B[q] * (1 - m) + dt * m; E[q] = E[q] * (1 - m) + (u * .35 + 1.5) * m
    save('g2_crowns', np.clip(L * A, 0, 1), np.clip(T + B, 0, 1), blur(H + E, .8), .55, 76)

want = os.environ.get('ONLY', 'sand,trod,litter,turf,roots,soil,crowns').split(',')
for k in want: globals()[k]()
