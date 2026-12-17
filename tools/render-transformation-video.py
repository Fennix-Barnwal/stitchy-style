import sys, os, math, time, random
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

VARIANT = sys.argv[1]            # land | port
BUDGET = float(sys.argv[2]) if len(sys.argv) > 2 else 240
FPS, DUR = 24, 10.0
NF = int(FPS * DUR)
if VARIANT == 'land': W, H, S, CY = 1280, 720, 1.3, 0
else: W, H, S, CY = 720, 900, 1.0, -60
SS = 2
OUT = f'frames_{VARIANT}'; os.makedirs(OUT, exist_ok=True)
hexc = lambda h: tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
mix = lambda a, b, u: tuple(a[i] + (b[i] - a[i]) * u for i in range(3))
sstep = lambda u: u * u * (3 - 2 * u)
clamp = lambda v, a=0, b=1: max(a, min(b, v))
ANTON = 'node_modules/@fontsource/anton/files/anton-latin-400-normal.woff'
MONO = 'node_modules/@fontsource/space-mono/files/space-mono-latin-700-normal.woff'
def font(path, size): return ImageFont.truetype(path, int(size))

# ---- geometry (same pieces as the website's old SVG scene) ----
def P(s): return [tuple(map(float, q.split(','))) for q in s.split()]
J = [
 ('-74,-16 74,-16 68,16 -68,16', (400,222,0,1), (400,214,0,1.08), ('#6d7a8c','#2b3a55'), []),
 ('-34,-76 34,-76 34,76 -34,76', (362,312,0,1), (358,292,0,.92), ('#7b8798','#5b7fb5'), [(-8,30,9,6)]),
 ('-34,-76 34,-76 34,76 -34,76', (438,312,0,1), (442,292,0,.92), ('#6f7c8f','#1f2c44'), []),
 ('-72,-14 72,-14 72,14 -72,14', (400,402,0,1), (400,368,0,1), ('#66727f','#F2EFE9'), [(30,0,8,5)]),
 ('0,-95 38,-78 -6,95 -44,84', (292,318,0,1), (296,300,6,.9), ('#738094','#3b4c6e'), []),
 ('0,-95 -38,-78 6,95 44,84', (508,318,0,1), (504,300,-6,.9), ('#6c798c','#5b7fb5'), [(0,40,7,10)]),
 ('-28,-12 22,-12 16,12 -32,12', (270,418,0,1), (274,386,5,1), ('#5f6b79','#E07A5F'), []),
 ('-22,-12 28,-12 32,12 -16,12', (530,418,0,1), (526,386,-5,1), ('#5f6b79','#F2EFE9'), []),
 ('-46,-14 46,-14 30,14 -30,14', (400,196,0,1), (400,184,0,1.45), ('#66727f','#E07A5F'), [(-20,0,6,4)]),
 ('-18,-17 18,-17 18,17 -18,17', (352,340,0,1), (352,318,-6,1.1), ('#82909f','#D9F99D'), []),
 ('-18,-17 18,-17 18,17 -18,17', (448,340,0,1), (448,322,6,1.1), ('#82909f','#F2EFE9'), []),
 ('-22,-18 22,-18 22,18 -22,18', (340,262,-4,.9), (372,262,-8,1.4), ('#8a8f98','#E07A5F'), []),
 ('0,-24 7,-8 24,-6 11,5 15,22 0,13 -15,22 -11,5 -24,-6 -7,-8', (468,352,8,.8), (300,332,12,1.2), ('#8a8f98','#F2EFE9'), []),
 ('-14,-14 14,-14 14,14 -14,14', (412,262,0,.9), (456,270,15,1.1), ('#8a8f98','#D9F99D'), []),
 ('-24,-16 24,-16 24,16 -24,16', (384,424,3,.9), (520,330,-10,1.2), ('#8a8f98','#2f4a78'), []),
]
golden = 2.399963
T = [0, .12, .30, .45, .60, .82, 1]
pieces = []
n = len(J)
for i, (pts, a, f, fl, holes) in enumerate(J):
    th = i * golden; rad = .55 + ((i * 37) % 10) / 14
    wild = (400 + math.cos(th) * 330 * rad, 300 + math.sin(th) * 215 * rad, ((i * 67) % 300) - 150, .85 + ((i * 13) % 5) / 12)
    ring = (400 + math.cos(i / n * 2 * math.pi) * 200, 300 + math.sin(i / n * 2 * math.pi) * 150, i / n * 360 + 90, .9)
    dec = (a[0] + (wild[0]-a[0]) * .28, a[1] + (wild[1]-a[1]) * .28, a[2] + (wild[2]-a[2]) * .2, a[3])
    rnd = random.Random(i)
    pieces.append(dict(pts=P(pts), k=[a, a, dec, wild, ring, f, f], fills=[hexc(fl[0])]*3 + [hexc(fl[1])]*4, holes=holes, wear=True,
        stitch=i >= 11 and i != 12, specks=[(rnd.uniform(-30, 30), rnd.uniform(-30, 30)) for _ in range(26)]))
SC = ['#6d7a8c', '#E07A5F', '#F2EFE9', '#3b4c6e', '#5b7fb5', '#9CA3AF']
SH = ['-9,-7 9,-9 7,8 -8,9', '0,-10 10,8 -10,8', '-10,-4 8,-9 10,5 -6,9', '-6,-10 7,-6 9,9 -8,6']
for i in range(18):
    th = i * golden + 1
    home = (330 + ((i * 53) % 150), 230 + ((i * 41) % 190), (i * 40) % 360, 0)
    dec = (home[0] + math.cos(th) * 70, home[1] + math.sin(th) * 60, home[2] + 60, .7)
    wild = (400 + math.cos(th) * (240 + ((i * 29) % 110)), 300 + math.sin(th) * (170 + ((i * 17) % 90)), (i * 83) % 360, .9 + ((i * 7) % 5) / 10)
    ring = (400 + math.cos(i / 18 * 2 * math.pi) * 100, 300 + math.sin(i / 18 * 2 * math.pi) * 76, i / 18 * 720, .8)
    end = (home[0], home[1], home[2], 0)
    pieces.append(dict(pts=P(SH[i % 4]), k=[home, home, dec, wild, ring, end, end], fills=[hexc(SC[i % 6])] * 7, holes=[], wear=False, stitch=False, specks=[]))
for p in pieces: p['pts'] = [(x * 1.0, y * 1.0) for x, y in p['pts']]

THREADS = [([(330,230),(300,180),(250,150),(190,120)], '#F2EFE9'), ([(470,232),(520,190),(580,160),(640,130)], '#E07A5F'),
 ([(300,330),(240,360),(190,420),(150,470)], '#9CA3AF'), ([(500,330),(560,380),(610,430),(660,480)], '#F2EFE9'),
 ([(400,410),(390,470),(420,520),(460,560)], '#E07A5F'), ([(360,260),(330,300),(280,290),(230,250)], '#9CA3AF'),
 ([(440,260),(480,300),(540,290),(590,250)], '#F2EFE9'), ([(400,200),(410,140),(380,100),(340,60)], '#E07A5F')]
SEAMS = [[(330,232),(470,232)], [(400,238),(400,360)], [(332,220),(300,380)], [(468,220),(500,380)], [(334,366),(466,366)], [(338,314),(368,314)], [(432,318),(462,318)]]

def bez(pts, u):
    p0, p1, p2, p3 = pts; v = 1 - u
    return (v**3*p0[0]+3*v*v*u*p1[0]+3*v*u*u*p2[0]+u**3*p3[0], v**3*p0[1]+3*v*v*u*p1[1]+3*v*u*u*p2[1]+u**3*p3[1])

def prog(t):
    # scene timeline (seconds) -> progress p on the same scale as the web scene
    if t < 1.6: return 0.0
    if t < 3.4: return .12 + .18 * sstep((t - 1.6) / 1.8)
    if t < 5.4: return .30 + .30 * sstep((t - 3.4) / 2.0)
    if t < 7.4: return .60 + .22 * sstep((t - 5.4) / 2.0)
    return .82 + .18 * sstep(clamp((t - 7.4) / .5))

def seg(p):
    for i in range(len(T) - 1):
        if p <= T[i+1]: return i, sstep(clamp((p - T[i]) / (T[i+1] - T[i])))
    return len(T) - 2, 1.0

# ---- static layers ----
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
def radial(cx, cy, rx, ry): return np.clip(1 - np.sqrt(((xx-cx)/rx)**2 + ((yy-cy)/ry)**2), 0, 1)
spot = radial(W/2, H*.46 + CY, W*.55, H*.75) ** 1.6
floor = radial(W/2, H*.80 + CY*.3, W*.45, H*.12) ** 1.3
vig = 1 - np.clip(((xx - W/2) / (W*.75))**2 + ((yy - H/2) / (H*.8))**2, 0, 1) * .55
twill = (np.sin((xx + yy) * 0.9) * .5 + .5) * .5 + (np.sin((xx - yy) * 0.45) * .5 + .5) * .5
rng0 = np.random.default_rng(7)
dust = [(rng0.uniform(0, W), rng0.uniform(0, H), rng0.uniform(.2, 1), rng0.uniform(1, 2.6)) for _ in range(46)]
BASE = np.array(hexc('#141619'), np.float32)
LIME, RUST, CAL = hexc('#D9F99D'), hexc('#E07A5F'), hexc('#F2EFE9')

def w2s(x, y, cam, sh):
    return (W/2 + (x - 400) * S * cam + sh[0], H/2 + CY + (y - 300) * S * cam + sh[1])

def dashed(d, a, b, w, col, dash=11, gap=9, off=0):
    L = math.hypot(b[0]-a[0], b[1]-a[1]);
    if L < 1: return
    ux, uy = (b[0]-a[0])/L, (b[1]-a[1])/L; s = -(off % (dash+gap))
    while s < L:
        s0, s1 = max(s, 0), min(s + dash, L)
        if s1 > s0: d.line([(a[0]+ux*s0, a[1]+uy*s0), (a[0]+ux*s1, a[1]+uy*s1)], fill=col, width=int(w))
        s += dash + gap

def tx(pt, st, cam, sh):
    x, y, r, s = st; c, sn = math.cos(math.radians(r)), math.sin(math.radians(r))
    return [w2s(x + (px*c - py*sn) * s, y + (px*sn + py*c) * s, cam, sh) for px, py in pt]

def frame(fi):
    t = fi / FPS
    p = prog(t)
    i, u = seg(p)
    cam = 1.0 + .07 * (t / DUR) + (.05 * max(0, 1 - abs(t - 7.5) * 3) if t > 7.3 else 0)
    shake = (0, 0)
    if 7.4 < t < 7.95:
        k = (1 - (t - 7.4) / .55) ** 2 * 11; shake = (math.sin(t * 90) * k, math.cos(t * 77) * k)
    # lit studio background
    sp = spot * (.9 + .1 * math.sin(t * 1.3)) * (1 + (.8 if 7.4 < t < 8.6 else 0) * clamp(1 - abs(t - 7.7) / .9))
    bg = BASE[None, None, :] + sp[..., None] * np.array([34, 38, 36], np.float32) + floor[..., None] * np.array([22, 26, 24], np.float32)
    bg *= vig[..., None]
    for (dx, dy, a, r) in dust:
        cx = (dx + math.sin(t*.5 + dy) * 18) % W; cy = (dy - t * 6 * a) % H
        cv2.circle(bg, (int(cx), int(cy)), int(r), (200 * a * .35,) * 3, -1, cv2.LINE_AA)
    # garment layer (supersampled)
    L = Image.new('RGBA', (W*SS, H*SS), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    sc = lambda pts: [(x * SS, y * SS) for x, y in pts]
    # threads
    thp = np.interp(p, [0, .14, .34, .6, .78, .88], [0, 0, 1, 1, .3, 0]); tho = np.interp(p, [0, .14, .2, .7, .82], [0, 0, 1, 1, 0])
    if tho > 0.02 and thp > 0.01:
        for k, (bp, col) in enumerate(THREADS):
            off = (1 if k % 2 else -1) * -1 * np.interp(p, [.12, .45, .8], [0, 40, 0])
            pts = [w2s(*bez([(a + off, b) for a, b in bp], j / 24 * thp), cam, shake) for j in range(25)]
            d.line(sc(pts), fill=hexc(col) + (int(255 * tho),), width=int(3 * SS), joint='curve')
    for pc in pieces:
        st = tuple(pc['k'][i][j] + (pc['k'][i+1][j] - pc['k'][i][j]) * u for j in range(4))
        if st[3] < .02: continue
        col = mix(pc['fills'][i], pc['fills'][i+1], u)
        flt = 1 + (math.sin(t * 2 + pc['k'][0][0]) * 3 if 3.4 < t < 5.6 else 0)
        st = (st[0], st[1] + (math.sin(t * 2.2 + st[0] * .02) * 6 if 3.4 < t < 5.6 else 0), st[2] + (math.sin(t * 1.7 + st[1]) * 6 if 3.4 < t < 5.6 else 0), st[3])
        poly = sc(tx(pc['pts'], st, cam, shake))
        d.polygon(poly, fill=tuple(int(c) for c in col) + (255,))
        wear = float(np.interp(p, [0, .3, .5], [1, .8, 0]))
        if pc['wear'] and wear > .02:
            for (sx, sy) in pc['specks']:
                q = tx([(sx, sy)], st, cam, shake)[0]
                r = 1.6 * S * cam * SS; d.ellipse([q[0]*SS-r, q[1]*SS-r, q[0]*SS+r, q[1]*SS+r], fill=(255, 255, 255, int(70 * wear)))
            for (hx, hy, rx, ry) in pc['holes']:
                q = tx([(hx, hy)], st, cam, shake)[0]; rr = max(rx, ry) * st[3] * S * cam * SS
                d.ellipse([q[0]*SS-rr*.9, q[1]*SS-rr*.65, q[0]*SS+rr*.9, q[1]*SS+rr*.65], fill=(12, 13, 15, int(215 * wear)))
        if pc['wear']:
            inner = tx([(x*.84, y*.84) for x, y in pc['pts']], st, cam, shake)
            for a_, b_ in zip(inner, inner[1:] + inner[:1]): dashed(d, (a_[0]*SS, a_[1]*SS), (b_[0]*SS, b_[1]*SS), 1.6*SS, CAL + (105,), 9*SS*S*cam/1.2, 7*SS*S*cam/1.2)
        d.line(poly + [poly[0]], fill=(12, 13, 15, 255), width=int(2.6 * S * cam * SS), joint='curve')
    # seams (running stitch)
    so = np.interp(p, [.64, .74, 1], [0, 1, 1])
    if so > .02:
        offs = (60 * (1 - clamp((p - .64) / .2))) + t * 20
        for sm in SEAMS:
            a_, b_ = w2s(*sm[0], cam, shake), w2s(*sm[1], cam, shake)
            dashed(d, (a_[0]*SS, a_[1]*SS), (b_[0]*SS, b_[1]*SS), 3.2*SS, LIME + (int(255*so),), 12*SS, 10*SS, offs)
    L = L.resize((W, H), Image.LANCZOS); la = np.asarray(L).astype(np.float32); alpha = la[..., 3:4] / 255
    rgb = la[..., :3]
    rgb = rgb * (1 + (twill[..., None] - .5) * .16)
    sh = cv2.GaussianBlur(np.roll(alpha[..., 0], (int(16*S), int(10*S)), (0, 1)), (0, 0), 14)[..., None] * .6
    frame_ = bg * (1 - sh) * (1 - alpha) + rgb * alpha + bg * sh * 0
    frame_ = bg * (1 - sh) * (1 - alpha) + rgb * alpha
    # warm key light on garment + glow on reveal
    glow = clamp(np.interp(t, [7.4, 7.9, 9.6], [0, 1, .45]))
    if glow > 0:
        g = radial(W/2, H/2 + CY, W*.42*(1 + glow*.1), H*.55)[..., None] * glow * np.array([70, 90, 40], np.float32)
        frame_ = frame_ + g * (1 - alpha * .6)
    # BAAM overlay
    O = Image.new('RGBA', (W*SS, H*SS), (0, 0, 0, 0)); od = ImageDraw.Draw(O)
    cx, cy = w2s(400, 300, 1, shake)
    if 7.38 < t < 8.5:
        k = (t - 7.4)
        for ring_ in range(2):
            rr = (k * (1300 - ring_*420) * S/1.2) * SS; a = int(255 * clamp(1 - k / (.9 - ring_*.2)))
            if a > 0: od.ellipse([cx*SS-rr, cy*SS-rr, cx*SS+rr, cy*SS+rr], outline=(LIME if ring_ == 0 else RUST) + (a,), width=int((14-ring_*6)*SS))
        ra = clamp(1 - k / .9)
        if ra > 0:
            for q in range(18):
                ang = q / 18 * 2 * math.pi + .1; r0 = (120 + k * 600) * S/1.2 * SS; r1 = (260 + k * 1100) * S/1.2 * SS
                w_ = .075
                pts = [(cx*SS+math.cos(ang-w_)*r0, cy*SS+math.sin(ang-w_)*r0), (cx*SS+math.cos(ang)*r1, cy*SS+math.sin(ang)*r1), (cx*SS+math.cos(ang+w_)*r0, cy*SS+math.sin(ang+w_)*r0)]
                od.polygon(pts, fill=(LIME if q % 2 else RUST) + (int(230 * ra),))
        if t < 8.35:
            ts = (1.9 * sstep(clamp(k / .12))) if k < .12 else (1.9 - .9 * sstep(clamp((k - .12) / .22)) + .08 * math.sin(k * 30) * max(0, 1 - k))
            fa = int(255 * clamp(1 - (t - 8.0) / .35))
            fs = (H * .30 if VARIANT == 'land' else W * .34) * ts / 1.9 * 1.9
            f = font(ANTON, fs); txt = 'BAAM!'
            bb = d.textbbox((0, 0), txt, font=f) if False else f.getbbox(txt)
            tw, th = (bb[2]-bb[0]) / SS * SS, (bb[3]-bb[1])
            Tl = Image.new('RGBA', (int(tw + 120), int(th + 120)), (0, 0, 0, 0)); td = ImageDraw.Draw(Tl)
            td.text((60 - bb[0], 60 - bb[1]), txt, font=f, fill=LIME + (fa,), stroke_width=int(fs*.055), stroke_fill=(12, 13, 15, fa))
            Tl = Tl.rotate(-7, expand=True, resample=Image.BICUBIC)
            O.alpha_composite(Tl, (int(cx*SS - Tl.width/2), int(cy*SS - Tl.height/2 - 20*SS)))
    # scene label + title
    labels = [(0, 'SCENE 01 / OLD CLOTH'), (1.6, 'SCENE 02 / DECONSTRUCTION'), (3.4, 'SCENE 03 / CREATIVE CHAOS'), (5.4, 'SCENE 04 / RECONSTRUCTION'), (7.4, 'SCENE 05 / NEW FIT')]
    lab = [l for tt, l in labels if t >= tt][-1]
    la_ = clamp(min(t / .6, 1)) * clamp((9.6 - t) / .4)
    lf = font(MONO, (15 if VARIANT == 'land' else 17) * SS)
    od.text((W*.04*SS, H*.06*SS), lab, font=lf, fill=CAL + (int(200*la_),))
    od.rectangle([W*.04*SS, H*.06*SS + 30*SS, (W*.04 + (W*.92) * t / DUR)*SS, H*.06*SS + 33*SS], fill=LIME + (int(200*la_),))
    if t > 8.3:
        ta = int(255 * sstep(clamp((t - 8.3) / .5)) * clamp((9.6 - t) / .4)); yo = int((1 - sstep(clamp((t - 8.3) / .5))) * 30)
        sz = (H * .105 if VARIANT == 'land' else W * .12) * SS; f = font(ANTON, sz)
        for ln, (s_, c_) in enumerate([('OLD THREADS.', CAL), ('NEW STORIES.', LIME)]):
            bb = f.getbbox(s_); tw_ = bb[2] - bb[0]
            ybase = (H * (.80 if VARIANT == 'land' else .80) ) * SS + ln * sz * 1.05 - sz * (.9 if VARIANT == 'land' else .8) + yo*SS
            if VARIANT == 'land': ybase = H * SS * .66 + ln * sz * 1.0 + yo*SS
            od.text(((W*SS - tw_)/2 - bb[0], ybase), s_, font=f, fill=c_ + (ta,), stroke_width=int(sz*.03), stroke_fill=(12, 13, 15, ta))
    O = O.resize((W, H), Image.LANCZOS); oa = np.asarray(O).astype(np.float32)
    al = oa[..., 3:4] / 255; frame_ = frame_ * (1 - al) + oa[..., :3] * al
    # flash
    fl = clamp(1 - abs(t - 7.42) / .09) * .95 if t < 7.42 else clamp(1 - (t - 7.42) / .55) ** 2 * .9
    if t > 7.3 and fl > 0: frame_ = frame_ * (1 - fl) + np.array([235, 255, 200], np.float32) * fl
    # grain, vignette, fades
    frame_ = frame_ * (1 - (1 - vig[..., None]) * .25)
    frame_ += np.random.default_rng(fi).normal(0, 3.2, (H, W, 1)).astype(np.float32)
    fade = clamp(t / .5) * clamp((DUR - t) / .45)
    return Image.fromarray(np.clip(frame_ * fade, 0, 255).astype(np.uint8))

if __name__ == '__main__':
    if VARIANT == 'poster':
        pass
    t0 = time.time(); done = 0
    for fi in range(NF):
        fn = f'{OUT}/{fi:04d}.png'
        if os.path.exists(fn): continue
        if time.time() - t0 > BUDGET: print('paused at', fi); break
        frame(fi).save(fn, compress_level=1); done += 1
    else: print('complete')
    print('rendered', done, 'in', round(time.time() - t0, 1), 's')
