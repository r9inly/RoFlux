"""RoFlux Cozy drop: cat ears, rain cloud and snow cosmetics.

Same geometry as generate.py (borders 480x480 drawn at 124% of the avatar,
frames 1836x576). Everything here is drawn at 2x and scaled down, with soft
shading, fur strokes and real lighting (light comes from the top left).

    python3 cosmetics/source/cozy.py cosmetics                 # all designs
    python3 cosmetics/source/cozy.py cosmetics border-cat-ginger
"""
import math
import random
import sys
from pathlib import Path

import cairocffi as cairo
import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import generate as g  # noqa: E402  (helpers + geometry)

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "out")
OUT.mkdir(parents=True, exist_ok=True)

TAU = math.tau
S, C, R = g.S, g.C, g.R
FW, FH = g.FW, g.FH
SS = 2  # supersampling

hexc, mix, with_alpha = g.hexc, g.mix, g.with_alpha


# ---------------------------------------------------------------- canvas


def surf(w=S, h=S):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w * SS, h * SS)
    ctx = cairo.Context(s)
    ctx.scale(SS, SS)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    return s, ctx


def arr(s, w=S, h=S):
    """Premultiplied float RGBA at final size."""
    a = g.to_array(s)
    return cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)


def blur(a, sigma):
    return cv2.GaussianBlur(a, (0, 0), sigma)


def shadow_of(a, sigma, dx, dy, strength, color=(0.05, 0.06, 0.12)):
    """Soft drop shadow from a layer's alpha."""
    alpha = blur(a[..., 3], sigma)
    m = np.float32([[1, 0, dx], [0, 1, dy]])
    alpha = cv2.warpAffine(alpha, m, (a.shape[1], a.shape[0]))
    alpha = np.clip(alpha * strength, 0, 1)
    out = np.zeros_like(a)
    out[..., 0] = color[0] * alpha
    out[..., 1] = color[1] * alpha
    out[..., 2] = color[2] * alpha
    out[..., 3] = alpha
    return out


def stack(*layers):
    out = None
    for a in layers:
        if a is None:
            continue
        out = a if out is None else g.over(a, out)
    return out


_YY, _XX = np.mgrid[0:S, 0:S]
_DIST = np.sqrt((_XX - C + 0.5) ** 2 + (_YY - C + 0.5) ** 2)


def finish_border(out):
    keep = np.clip((_DIST - R * 0.86) / (R * 0.06), 0, 1)[..., None]
    out = out * keep
    out[0, 0] = (10 / 255, 10 / 255, 10 / 255, 10 / 255)
    out[S - 1, S - 1] = (10 / 255, 10 / 255, 10 / 255, 10 / 255)
    return np.clip(out, 0, 1)


def save(name, render, frames, duration, static_t=0.0):
    still = g.to_image(render(static_t))
    still.save(OUT / f"{name}.webp", quality=95, method=5)
    imgs = [g.to_image(render(i / frames)) for i in range(frames)]
    imgs[0].save(
        OUT / f"{name}-animated.webp",
        save_all=True,
        append_images=imgs[1:],
        duration=duration,
        loop=0,
        quality=70,
        alpha_quality=80,
        method=4,
    )
    print("saved", name, flush=True)


# ---------------------------------------------------------------- drawing


def polar(r, a, cx=C, cy=C):
    return cx + math.cos(a) * r, cy + math.sin(a) * r


def bez(p0, p1, p2, p3, n=24):
    pts = []
    for i in range(n + 1):
        t = i / n
        mt = 1 - t
        x = mt**3 * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t**3 * p3[0]
        y = mt**3 * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t**3 * p3[1]
        pts.append((x, y))
    return pts


def taper(ctx, pts, w0, w1, color):
    """Filled stroke along pts whose width goes from w0 to w1 (hair, rain, icicles)."""
    n = len(pts)
    left, right = [], []
    for i, (x, y) in enumerate(pts):
        a = pts[max(0, i - 1)]
        b = pts[min(n - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        ln = math.hypot(dx, dy) or 1
        nx, ny = -dy / ln, dx / ln
        w = (w0 + (w1 - w0) * i / (n - 1)) / 2
        left.append((x + nx * w, y + ny * w))
        right.append((x - nx * w, y - ny * w))
    ctx.new_path()
    ctx.move_to(*left[0])
    for p in left[1:]:
        ctx.line_to(*p)
    for p in reversed(right):
        ctx.line_to(*p)
    ctx.close_path()
    ctx.set_source_rgba(*color)
    ctx.fill()


def hair(ctx, x, y, ang, length, width, color, bend=0.25):
    """One fur strand: curved, tapered to a point."""
    dx, dy = math.cos(ang), math.sin(ang)
    nx, ny = -dy, dx
    p0 = (x, y)
    p3 = (x + dx * length + nx * length * bend * 0.5, y + dy * length + ny * length * bend * 0.5)
    p1 = (x + dx * length * 0.35, y + dy * length * 0.35)
    p2 = (x + dx * length * 0.7 + nx * length * bend * 0.35, y + dy * length * 0.7 + ny * length * bend * 0.35)
    taper(ctx, bez(p0, p1, p2, p3, 8), width, 0.15, color)


def lit(ctx, x0, y0, x1, y1, stops):
    """Paint a linear gradient only where the surface already has paint."""
    grad = cairo.LinearGradient(x0, y0, x1, y1)
    for off, col in stops:
        grad.add_color_stop_rgba(off, *col)
    ctx.save()
    ctx.set_operator(cairo.OPERATOR_ATOP)
    ctx.set_source(grad)
    ctx.paint()
    ctx.restore()


def lit_radial(ctx, cx, cy, r0, r1, stops):
    grad = cairo.RadialGradient(cx, cy, r0, cx, cy, r1)
    for off, col in stops:
        grad.add_color_stop_rgba(off, *col)
    ctx.save()
    ctx.set_operator(cairo.OPERATOR_ATOP)
    ctx.set_source(grad)
    ctx.paint()
    ctx.restore()


def ellipse(ctx, x, y, rx, ry, rot=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(rx, ry)
    ctx.new_path()
    ctx.arc(0, 0, 1, 0, TAU)
    ctx.restore()


def sparkle(ctx, x, y, r, a):
    if a <= 0.01:
        return
    grad = cairo.RadialGradient(x, y, 0, x, y, r * 1.2)
    grad.add_color_stop_rgba(0, 1, 1, 1, 0.55 * a)
    grad.add_color_stop_rgba(1, 1, 1, 1, 0)
    ctx.set_source(grad)
    ctx.new_path()
    ctx.arc(x, y, r * 1.2, 0, TAU)
    ctx.fill()
    for ang, ln in ((0, 1.0), (math.pi / 2, 1.0)):
        for sgn in (1, -1):
            pts = [(x, y), (x + math.cos(ang) * r * ln * sgn, y + math.sin(ang) * r * ln * sgn)]
            taper(ctx, [pts[0], ((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2), pts[1]], r * 0.22, 0.1, (1, 1, 1, 0.95 * a))
    g.dot(ctx, x, y, r * 0.16, (1, 1, 1, a))


# ================================================================ cat ears

CATS = {
    "midnight": dict(
        fur=hexc("#2a2733"), fur_dark=hexc("#15131b"), fur_light=hexc("#55506a"),
        stripe=None, inner=hexc("#f2a5b3"), inner_deep=hexc("#b8566c"),
        tuft=hexc("#cfcbe0"), collar=hexc("#d6324a"), collar_dark=hexc("#8e1428"), eye=hexc("#e3c234"),
    ),
    "ginger": dict(
        fur=hexc("#e48b3d"), fur_dark=hexc("#a9521b"), fur_light=hexc("#f9c58a"),
        stripe=hexc("#b8581d"), inner=hexc("#f7b2b0"), inner_deep=hexc("#cf6a72"),
        tuft=hexc("#fff3e2"), collar=hexc("#1aa39a"), collar_dark=hexc("#0b5f5a"), eye=hexc("#7cc24a"),
    ),
    "snow": dict(
        fur=hexc("#f4f1ee"), fur_dark=hexc("#b9b3c6"), fur_light=hexc("#ffffff"),
        stripe=None, inner=hexc("#f7b8c4"), inner_deep=hexc("#d97b90"),
        tuft=hexc("#ffffff"), collar=hexc("#7c8cf0"), collar_dark=hexc("#3c47a8"), eye=hexc("#5fa8f0"),
    ),
}

CAT_IN, CAT_OUT = R * 0.935, R * 1.095  # fur ring


def fur_shade(p, u):
    """Fur colour at lightness u in [-1, 1]."""
    if u < 0:
        return mix(p["fur"], p["fur_dark"], -u)
    return mix(p["fur"], p["fur_light"], u)


def light_at(x, y):
    """-1 (shadow, bottom right) .. 1 (lit, top left)."""
    dx, dy = x - C, y - C
    d = math.hypot(dx, dy) or 1
    return -(dx * 0.62 + dy * 0.78) / d


def cat_ring(p, seed):
    s, ctx = surf()
    rng = random.Random(seed)
    # base annulus with a soft roll: darker at both edges, light in the middle
    grad = cairo.RadialGradient(C, C, CAT_IN, C, C, CAT_OUT)
    grad.add_color_stop_rgba(0, *p["fur_dark"])
    grad.add_color_stop_rgba(0.35, *p["fur"])
    grad.add_color_stop_rgba(0.7, *mix(p["fur"], p["fur_light"], 0.25))
    grad.add_color_stop_rgba(1, *mix(p["fur"], p["fur_dark"], 0.35))
    ctx.new_path()
    ctx.arc(C, C, CAT_OUT - 2, 0, TAU)
    ctx.arc_negative(C, C, CAT_IN + 1, TAU, 0)
    ctx.set_source(grad)
    ctx.fill()
    # fur strands, flowing clockwise around the ring and slightly outward
    for i in range(5200):
        a = rng.uniform(0, TAU)
        r = rng.uniform(CAT_IN + 2, CAT_OUT + 1)
        x, y = polar(r, a)
        outward = (r - CAT_IN) / (CAT_OUT - CAT_IN)
        ang = a + math.pi / 2 - 0.35 - outward * 0.35 + rng.uniform(-0.18, 0.18)
        light = light_at(x, y) * 0.55 + rng.uniform(-0.45, 0.45)
        col = fur_shade(p, max(-1, min(1, light)))
        if p["stripe"] is not None:
            band = math.sin(a * 22 + 1.7 * math.sin(a * 5) + (r - CAT_IN) * 0.05)
            if band > 0.45:
                col = mix(col, p["stripe"], min(1, (band - 0.45) * 2.2) * 0.85)
        hair(ctx, x, y, ang, rng.uniform(6, 12), rng.uniform(1.1, 1.8), with_alpha(col, rng.uniform(0.55, 0.95)), rng.uniform(-0.3, 0.3))
    # fluffy outer edge
    for i in range(900):
        a = rng.uniform(0, TAU)
        x, y = polar(CAT_OUT - rng.uniform(1, 5), a)
        ang = a + rng.uniform(-0.6, 0.6) + 0.3
        col = fur_shade(p, max(-1, min(1, light_at(x, y) * 0.7 + rng.uniform(-0.3, 0.3))))
        hair(ctx, x, y, ang, rng.uniform(5, 10), rng.uniform(1.0, 1.5), with_alpha(col, rng.uniform(0.5, 0.9)), rng.uniform(-0.4, 0.4))
    # lighting: soft light from the top left, shade bottom right
    lit(ctx, C - 220, C - 260, C + 220, C + 260, [(0, (1, 1, 1, 0.16)), (0.5, (1, 1, 1, 0)), (1, (0, 0, 0.05, 0.28))])
    # inner shadow where the fur meets the avatar
    lit_radial(ctx, C, C, CAT_IN, CAT_IN + 16, [(0, (0, 0, 0.03, 0.45)), (1, (0, 0, 0, 0))])
    return s


EAR_ANG = math.radians(48)  # from straight up
EAR_TILT = math.radians(31)  # ears stand more upright than the ring angle
EAR_H, EAR_W = 100, 60


def ear_shape(ctx, h, w, base_drop=22):
    """Ear outline in local space. +x points away from the head (lateral side),
    the base sits on y=0 from -w..w and the rounded tip leans outward."""
    tx = -w * 0.06
    ctx.new_path()
    ctx.move_to(-w * 0.9, base_drop)
    ctx.line_to(-w, 0)
    # medial edge: gently concave
    ctx.curve_to(-w * 0.74, -h * 0.36, tx - w * 0.3, -h * 0.84, tx - 2.6, -h + 3.6)
    # rounded tip
    ctx.curve_to(tx - 0.9, -h - 0.4, tx + 1.3, -h - 0.4, tx + 3, -h + 3.2)
    # lateral edge: a soft, slightly full diagonal
    ctx.curve_to(tx + w * 0.2, -h * 0.72, w * 0.92, -h * 0.3, w, 0)
    ctx.line_to(w * 0.9, base_drop)
    ctx.close_path()


def outline_points(ctx):
    pts = []
    for kind, pt in ctx.copy_path_flat():
        if kind in (cairo.PATH_MOVE_TO, cairo.PATH_LINE_TO):
            pts.append(pt)
    return pts


def resample(pts, step):
    out = [pts[0]]
    acc = 0.0
    for a, b in zip(pts, pts[1:]):
        seg = math.dist(a, b)
        while acc + seg >= step:
            u = (step - acc) / seg
            a = (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)
            seg = math.dist(a, b)
            out.append(a)
            acc = 0.0
        acc += seg
    return out


def ear_body(ctx, p, h, w, rng):
    """Draw one ear in local space (base on y=0, +x lateral)."""

    # ---- outer ear (the furry rim around the pink)
    ear_shape(ctx, h, w)
    grad = cairo.LinearGradient(0, 18, 0, -h)
    grad.add_color_stop_rgba(0, *p["fur_dark"])
    grad.add_color_stop_rgba(0.3, *p["fur"])
    grad.add_color_stop_rgba(1, *mix(p["fur"], p["fur_light"], 0.3))
    ctx.set_source(grad)
    ctx.fill()
    ctx.save()
    ear_shape(ctx, h, w)
    ctx.clip()
    for i in range(900):
        yy = rng.uniform(-h, 20)
        xx = rng.uniform(-w, w)
        col = fur_shade(p, rng.uniform(-0.55, 0.45) + (-yy / h) * 0.25)
        if p["stripe"] is not None and math.sin(yy * 0.15 + xx * 0.02) > 0.5:
            col = mix(col, p["stripe"], 0.75)
        hair(ctx, xx, yy, -math.pi / 2 + rng.uniform(-0.25, 0.25) + xx / w * 0.3, rng.uniform(6, 11), rng.uniform(1.0, 1.6), with_alpha(col, rng.uniform(0.45, 0.9)))
    ctx.restore()
    # fur standing out along the edge
    ear_shape(ctx, h, w)
    outline = resample(outline_points(ctx), 1.6)
    ctx.new_path()
    for k, (x, y) in enumerate(outline):
        if y > -4:
            continue  # skip the base (hidden behind the ring)
        q = outline[(k + 2) % len(outline)]
        o = outline[k - 2]
        tx_, ty_ = q[0] - o[0], q[1] - o[1]
        ln = math.hypot(tx_, ty_) or 1
        nx, ny = ty_ / ln, -tx_ / ln  # outward normal (path runs clockwise)
        ang = math.atan2(ny, nx) + rng.uniform(-0.35, 0.35) - 0.45 * (1 if x < 0 else -1) * 0.5
        col = fur_shade(p, rng.uniform(-0.4, 0.45))
        hair(ctx, x - nx * 2, y - ny * 2, ang, rng.uniform(3.5, 7.5), rng.uniform(0.9, 1.4), with_alpha(col, rng.uniform(0.6, 0.95)), rng.uniform(-0.3, 0.3))

    # ---- inner ear: pink skin, deepest at the base
    def inner_path():
        ctx.save()
        ctx.translate(-w * 0.07, 6)
        ctx.scale(0.64, 0.8)
        ear_shape(ctx, h, w, base_drop=10)
        ctx.restore()

    inner_path()
    shade = cairo.RadialGradient(-w * 0.02, -h * 0.5, 1, -w * 0.02, -h * 0.3, h * 0.72)
    shade.add_color_stop_rgba(0, *mix(p["inner"], (1, 1, 1, 1), 0.3))
    shade.add_color_stop_rgba(0.5, *p["inner"])
    shade.add_color_stop_rgba(1, *p["inner_deep"])
    ctx.set_source(shade)
    ctx.fill()
    # soft shadow just inside the rim so the pink sits down in the ear
    ctx.save()
    inner_path()
    ctx.clip()
    for wdt, al in ((16, 0.12), (10, 0.14), (5, 0.18)):
        inner_path()
        ctx.set_source_rgba(*with_alpha(p["inner_deep"], al))
        ctx.set_line_width(wdt)
        ctx.stroke()
    ctx.restore()
    # a soft fold down the middle
    ctx.save()
    inner_path()
    ctx.clip()
    fold = bez((-w * 0.05, 8), (-w * 0.04, -h * 0.25), (w * 0.02, -h * 0.5), (w * 0.05, -h * 0.7), 20)
    taper(ctx, fold, 7, 1.5, with_alpha(p["inner_deep"], 0.35))
    taper(ctx, [(x + 3, y) for x, y in fold], 3, 0.8, (1, 1, 1, 0.22))
    ctx.restore()
    # rim fur growing in over the edge of the pink
    inner_path()
    rim = resample(outline_points(ctx), 1.3)
    for k, (x, y) in enumerate(rim):
        if y > 2:
            continue
        q = rim[(k + 2) % len(rim)]
        o = rim[k - 2]
        tx_, ty_ = q[0] - o[0], q[1] - o[1]
        ln = math.hypot(tx_, ty_) or 1
        nx, ny = -ty_ / ln, tx_ / ln  # inward
        col = fur_shade(p, rng.uniform(-0.2, 0.5))
        hair(ctx, x - nx * 2.5, y - ny * 2.5, math.atan2(ny, nx) + rng.uniform(-0.5, 0.5), rng.uniform(4, 8), rng.uniform(1.0, 1.5), with_alpha(col, rng.uniform(0.7, 1.0)), rng.uniform(-0.3, 0.3))
    # long tufts sweeping up out of the ear
    tufts = []
    for i in range(26):
        u = rng.random()
        tufts.append((
            -w * 0.52 + u * w * 0.45,
            rng.uniform(-6, 12),
            -math.pi / 2 + rng.uniform(-0.05, 0.4) + (u - 0.5) * 0.3,
            rng.uniform(24, 50) * (0.75 + 0.5 * (1 - u)),
            rng.uniform(1.6, 2.8),
            rng.uniform(-0.35, 0.1),
            rng.uniform(0.7, 1.0),
        ))
    for bx_, by_, ang, length, wdt, bend, al in tufts:  # shadows first
        hair(ctx, bx_ + 1.2, by_ + 1.4, ang, length, wdt * 1.1, with_alpha(p["inner_deep"], 0.25), bend)
    for bx_, by_, ang, length, wdt, bend, al in tufts:
        hair(ctx, bx_, by_, ang, length, wdt, with_alpha(p["tuft"], al), bend)


def draw_ear(p, side, twitch, seed):
    """side -1 = left ear, 1 = right ear. Returns surface."""
    s, ctx = surf()
    rng = random.Random(seed)
    a = -math.pi / 2 + side * EAR_ANG
    bx, by = polar(CAT_OUT - 15, a)
    h, w = EAR_H, EAR_W
    # keep the ear behind the fur ring only, never over the avatar
    ctx.new_path()
    ctx.rectangle(0, 0, S, S)
    ctx.arc_negative(C, C, CAT_IN + 10, TAU, 0)
    ctx.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
    ctx.clip()
    ctx.set_fill_rule(cairo.FILL_RULE_WINDING)
    ctx.save()
    ctx.translate(bx, by)
    ctx.rotate(a + math.pi / 2 - side * EAR_TILT + twitch)
    if side < 0:
        ctx.scale(-1, 1)  # mirror so the tip leans outward on both ears
    ear_body(ctx, p, h, w, rng)
    ctx.restore()

    # shade the ear where it tucks behind the ring
    lit_radial(ctx, C, C, CAT_OUT - 10, CAT_OUT + 40, [(0, (0.02, 0.01, 0.05, 0.62)), (1, (0, 0, 0, 0))])
    # light from the top left
    lit(ctx, C - 240, 0, C + 240, 140, [(0, (1, 1, 1, 0.14)), (0.55, (1, 1, 1, 0)), (1, (0, 0, 0, 0.14))])
    return s


def draw_bell(p, swing):
    s, ctx = surf()
    a = math.radians(118)
    ax, ay = polar(CAT_OUT - 13, a)  # where the charm hangs from
    ctx.save()
    ctx.translate(ax, ay)
    ctx.rotate(swing)
    ctx.scale(1.22, 1.22)
    # little ribbon bow
    for sgn in (-1, 1):
        ctx.new_path()
        ctx.move_to(0, 0)
        ctx.curve_to(sgn * 8, -9, sgn * 18, -7, sgn * 17, 1)
        ctx.curve_to(sgn * 16, 7, sgn * 7, 5, 0, 0)
        grad = cairo.LinearGradient(0, -9, 0, 7)
        grad.add_color_stop_rgba(0, *mix(p["collar"], (1, 1, 1, 1), 0.25))
        grad.add_color_stop_rgba(1, *p["collar_dark"])
        ctx.set_source(grad)
        ctx.fill_preserve()
        ctx.set_source_rgba(*with_alpha(p["collar_dark"], 0.8))
        ctx.set_line_width(0.9)
        ctx.stroke()
        # ribbon tails
        taper(ctx, bez((0, 1), (sgn * 3, 6), (sgn * 6, 9), (sgn * 9, 14), 10), 4.5, 2.5, p["collar_dark"])
    ctx.new_path()
    ctx.arc(0, 0, 3.6, 0, TAU)
    ctx.set_source_rgba(*p["collar"])
    ctx.fill()
    # bell
    by = 14
    br = 12.5
    body = cairo.RadialGradient(-4, by - 5, 1, 0, by, br * 1.05)
    body.add_color_stop_rgba(0, 1, 0.97, 0.8, 1)
    body.add_color_stop_rgba(0.35, 0.98, 0.8, 0.32, 1)
    body.add_color_stop_rgba(0.85, 0.75, 0.5, 0.12, 1)
    body.add_color_stop_rgba(1, 0.55, 0.34, 0.06, 1)
    ctx.new_path()
    ctx.arc(0, by, br, 0, TAU)
    ctx.set_source(body)
    ctx.fill()
    # ridge around the middle
    ctx.save()
    ctx.new_path()
    ctx.arc(0, by, br, 0, TAU)
    ctx.clip()
    for dy, col, wdt in ((-1.6, (0.55, 0.35, 0.05, 0.7), 2.2), (0.4, (1, 0.93, 0.65, 0.8), 1.2)):
        ctx.new_path()
        ctx.move_to(-br, by + dy - 2)
        ctx.curve_to(-br * 0.4, by + dy + 3, br * 0.4, by + dy + 3, br, by + dy - 2)
        ctx.set_source_rgba(*col)
        ctx.set_line_width(wdt)
        ctx.stroke()
    ctx.restore()
    # sound slot
    ctx.new_path()
    ctx.arc(0, by + 5.5, 2.3, 0, TAU)
    ctx.set_source_rgba(0.25, 0.14, 0.02, 1)
    ctx.fill()
    ctx.new_path()
    ctx.move_to(0, by + 6)
    ctx.line_to(0, by + br - 0.5)
    ctx.set_line_width(1.6)
    ctx.stroke()
    # top loop
    ctx.new_path()
    ctx.arc(0, by - br + 0.5, 3, math.pi, TAU)
    ctx.set_source_rgba(0.7, 0.48, 0.1, 1)
    ctx.set_line_width(1.6)
    ctx.stroke()
    # highlight
    ellipse(ctx, -4.4, by - 5, 3.6, 2.2, -0.6)
    ctx.set_source_rgba(1, 1, 1, 0.85)
    ctx.fill()
    ctx.restore()
    return s


def make_cat(colour):
    p = CATS[colour]
    ring_cache = {}

    def render(t):
        if "ring" not in ring_cache:
            ring_cache["ring"] = arr(cat_ring(p, 11))
        ring = ring_cache["ring"]
        # animation: the left ear flicks twice, the right one once, the bell sways
        def flick(t0, dur, amp):
            u = (t - t0) / dur
            if 0 <= u <= 1:
                return amp * math.sin(u * math.pi * 2) * (1 - u)
            return 0.0
        tw_l = flick(0.55, 0.12, math.radians(-10)) + flick(0.68, 0.1, math.radians(-6))
        tw_r = flick(0.18, 0.12, math.radians(8))
        swing = math.radians(9) * math.sin(TAU * t) * 0.6 + math.radians(4) * math.sin(TAU * 2 * t)
        left = arr(draw_ear(p, -1, tw_l, 21))
        right = arr(draw_ear(p, 1, tw_r, 22))
        bell = arr(draw_bell(p, swing))
        ears = stack(left, right)
        out = stack(
            shadow_of(ears, 3, 1, 2, 0.45),
            ears,
            shadow_of(ring, 4, 1.5, 3, 0.55),
            ring,
            shadow_of(bell, 1.6, 1, 2, 0.6),
            bell,
        )
        return finish_border(out)

    return render


# ================================================================ rain cloud

RAIN_IN, RAIN_OUT = R * 0.94, R * 1.09


def puff_cloud(ctx, puffs, top, bottom, light, shade, rim=True):
    """Volumetric cloud from circles (x, y, r), back to front.
    top/bottom: y range used for the overall light-to-shade gradient."""
    # silhouette with an overall top-light, bottom-shade gradient
    ctx.new_path()
    for x, y, r in puffs:
        ctx.new_sub_path()
        ctx.arc(x, y, r, 0, TAU)
    grad = cairo.LinearGradient(0, top, 0, bottom)
    grad.add_color_stop_rgba(0, *light)
    grad.add_color_stop_rgba(0.55, *mix(light, shade, 0.35))
    grad.add_color_stop_rgba(1, *shade)
    ctx.set_source(grad)
    ctx.fill()
    # each puff: soft shadow where it sits on the one behind, then its own highlight
    for x, y, r in puffs:
        sh = cairo.RadialGradient(x + r * 0.2, y + r * 0.35, r * 0.6, x + r * 0.15, y + r * 0.3, r * 1.08)
        sh.add_color_stop_rgba(0, *with_alpha(shade, 0))
        sh.add_color_stop_rgba(0.75, *with_alpha(shade, 0.0))
        sh.add_color_stop_rgba(1, *with_alpha(shade, 0.28))
        ctx.save()
        ctx.set_operator(cairo.OPERATOR_ATOP)
        ctx.new_path()
        ctx.arc(x, y, r * 1.08, 0, TAU)
        ctx.set_source(sh)
        ctx.fill()
        ctx.restore()
    for x, y, r in puffs:
        hl = cairo.RadialGradient(x - r * 0.35, y - r * 0.45, r * 0.05, x - r * 0.2, y - r * 0.25, r * 0.95)
        hl.add_color_stop_rgba(0, 1, 1, 1, 0.6)
        hl.add_color_stop_rgba(0.5, 1, 1, 1, 0.18)
        hl.add_color_stop_rgba(1, 1, 1, 1, 0)
        ctx.save()
        ctx.set_operator(cairo.OPERATOR_ATOP)
        ctx.new_path()
        ctx.arc(x, y, r, 0, TAU)
        ctx.set_source(hl)
        ctx.fill()
        ctx.restore()
    # darker, flatter underside
    ctx.save()
    ctx.set_operator(cairo.OPERATOR_ATOP)
    ug = cairo.LinearGradient(0, bottom - (bottom - top) * 0.35, 0, bottom)
    ug.add_color_stop_rgba(0, *with_alpha(shade, 0))
    ug.add_color_stop_rgba(1, *with_alpha(mix(shade, (0.1, 0.12, 0.2, 1), 0.4), 0.7))
    ctx.set_source(ug)
    ctx.paint()
    ctx.restore()


# puffs relative to the cloud's centre; bottom row is flatter
BIG_CLOUD = [
    (-62, 14, 24), (-34, 18, 27), (0, 20, 28), (36, 18, 26), (64, 14, 21),  # base
    (-46, -2, 27), (-14, -14, 34), (24, -8, 30), (52, 0, 22),  # middle
    (-26, -32, 25), (6, -38, 28), (34, -26, 20),  # top
]
SMALL_CLOUD = [
    (-36, 10, 17), (-12, 13, 19), (14, 12, 18), (36, 9, 14),
    (-22, -4, 20), (6, -12, 23), (28, -2, 16), (-4, -26, 16),
]


def place(puffs, cx, cy, sc):
    out = [(cx + x * sc, cy + y * sc, r * sc) for x, y, r in puffs]
    ys = [y - r for x, y, r in out] + [y + r for x, y, r in out]
    return out, min(ys), max(ys)


def rain_ring(seed, t):
    s, ctx = surf()
    rng = random.Random(seed)
    # glassy storm-blue band
    grad = cairo.RadialGradient(C, C, RAIN_IN, C, C, RAIN_OUT)
    grad.add_color_stop_rgba(0, *hexc("#2f3f5c"))
    grad.add_color_stop_rgba(0.3, *hexc("#5c7aa6"))
    grad.add_color_stop_rgba(0.62, *hexc("#8eaad2"))
    grad.add_color_stop_rgba(1, *hexc("#3d5174"))
    ctx.new_path()
    ctx.arc(C, C, RAIN_OUT, 0, TAU)
    ctx.arc_negative(C, C, RAIN_IN, TAU, 0)
    ctx.set_source(grad)
    ctx.fill()
    # light and shade across the ring
    lit(ctx, C - 200, C - 240, C + 200, C + 240, [(0, (1, 1, 1, 0.22)), (0.5, (1, 1, 1, 0)), (1, (0.02, 0.03, 0.1, 0.35))])
    # glossy highlight along the top-left
    ctx.new_path()
    ctx.arc(C, C, (RAIN_IN + RAIN_OUT) / 2 + 4, math.radians(185), math.radians(265))
    ctx.set_line_width(4)
    ctx.set_source_rgba(1, 1, 1, 0.55)
    ctx.stroke()
    ctx.new_path()
    ctx.arc(C, C, (RAIN_IN + RAIN_OUT) / 2 + 4, math.radians(272), math.radians(282))
    ctx.stroke()
    # crisp edges
    for r_, col in ((RAIN_OUT - 0.6, (0.85, 0.92, 1, 0.55)), (RAIN_IN + 0.6, (0.05, 0.08, 0.16, 0.7))):
        ctx.new_path()
        ctx.arc(C, C, r_, 0, TAU)
        ctx.set_line_width(1.2)
        ctx.set_source_rgba(*col)
        ctx.stroke()
    # beaded water drops
    drops = []
    for i in range(80):
        a = rng.uniform(0, TAU)
        r = rng.uniform(RAIN_IN + 4, RAIN_OUT - 3)
        drops.append((a, r, rng.uniform(1.4, 3.6)))
    # a few drops running down the sides (animated)
    for k, (a0, speed) in enumerate(((math.radians(195), 1), (math.radians(340), 1), (math.radians(160), 2))):
        u = (t * speed + k * 0.37) % 1.0
        side = 1 if math.cos(a0) > 0 else -1
        a = a0 + side * u * math.radians(70)  # slide toward the bottom
        r = (RAIN_IN + RAIN_OUT) / 2 + 3
        fade = min(1, u * 6, (1 - u) * 6)
        # wet trail
        trail = [polar(r, a - side * math.radians(d)) for d in np.linspace(0, 16, 12)]
        taper(ctx, list(reversed(trail)), 0.4, 2.4, (0.85, 0.93, 1, 0.35 * fade))
        drops.append((a, r, 3.4 * max(0.3, fade)))
    for a, r, dr in drops:
        x, y = polar(r, a)
        g.dot(ctx, x + 0.8, y + 1.2, dr, (0.05, 0.08, 0.18, 0.35))  # shadow
        body = cairo.RadialGradient(x - dr * 0.3, y - dr * 0.3, 0, x, y, dr)
        body.add_color_stop_rgba(0, 0.75, 0.86, 1, 0.55)
        body.add_color_stop_rgba(1, 0.32, 0.45, 0.68, 0.85)
        ctx.new_path()
        ctx.arc(x, y, dr, 0, TAU)
        ctx.set_source(body)
        ctx.fill()
        g.dot(ctx, x + dr * 0.35, y + dr * 0.4, dr * 0.32, (0.9, 0.96, 1, 0.55))  # caustic
        g.dot(ctx, x - dr * 0.38, y - dr * 0.4, max(0.5, dr * 0.3), (1, 1, 1, 0.95))  # glint
    return s


def make_rain():
    ring_cache = {}
    rng0 = random.Random(5)
    # rain streaks: (x, phase, length, speed) for each cloud column
    columns = []
    for cx0, x0, x1, y_top, n in ((92, 30, 172, 104, 70), (374, 336, 428, 82, 44)):
        for i in range(n):
            columns.append((rng0.uniform(x0, x1), rng0.random(), rng0.uniform(14, 24), rng0.choice((2, 3)), y_top, rng0.uniform(0.6, 0.95)))
    ripples = [(rng0.uniform(46, 168), rng0.uniform(452, 470), rng0.random()) for _ in range(6)]
    ripples += [(rng0.uniform(338, 420), rng0.uniform(440, 466), rng0.random()) for _ in range(4)]

    def render(t):
        ring = arr(rain_ring(31, t))

        # clouds
        cs, cctx = surf()
        flash = max(0.0, 1 - abs(t - 0.72) / 0.035) if 0.68 < t < 0.76 else 0.0
        flash = max(flash, 0.6 * max(0.0, 1 - abs(t - 0.8) / 0.025)) if 0.77 < t < 0.83 else flash
        drift = math.sin(TAU * t) * 2.0
        big, bt, bb = place(BIG_CLOUD, 94 + drift, 72, 0.94)
        small, st_, sb = place(SMALL_CLOUD, 382 - drift * 0.7, 58, 0.98)
        light = hexc("#eef2f8")
        shade = hexc("#6c7891")
        puff_cloud(cctx, small, st_, sb, light, shade)
        puff_cloud(cctx, big, bt, bb, light, shade)
        if flash > 0:
            lit_radial(cctx, 104, 80, 4, 95, [(0, (1, 0.98, 0.88, 0.8 * flash)), (1, (1, 1, 1, 0))])
        clouds = blur(arr(cs), 1.0)

        # rain
        rs, rctx = surf()
        for x, ph, ln, speed, y_top, al in columns:
            travel = 470 - y_top
            y = y_top + ((ph + t * speed) % 1.0) * travel
            # fade in under the cloud, fade out near the bottom
            fade = min(1, (y - y_top) / 26, (480 - y) / 30)
            if fade <= 0:
                continue
            dx = -0.22 * ln  # slight wind slant
            pts = [(x + dx * k / 6, y - ln + ln * k / 6) for k in range(7)]
            taper(rctx, pts, 0.3, 1.9, (0.8, 0.9, 1, al * fade))
        # ripples where the rain lands
        for x, y, ph in ripples:
            u = (ph + t * 2) % 1.0
            for k, off in enumerate((0, 0.35)):
                v = u - off
                if v < 0:
                    continue
                ellipse(rctx, x, y, 3 + v * 15, (3 + v * 15) * 0.3)
                rctx.set_source_rgba(0.75, 0.86, 1, 0.6 * (1 - v))
                rctx.set_line_width(1.1)
                rctx.stroke()
        rain = arr(rs)

        bolt = None

        out = stack(
            shadow_of(ring, 3, 1, 3, 0.5),
            ring,
            rain,
            bolt,
            shadow_of(clouds, 5, 2, 5, 0.45),
            clouds,
        )
        return finish_border(out)

    return render


# ================================================================ snow

SNOW_IN, SNOW_OUT = R * 0.94, R * 1.085


def snowflake_fine(ctx, x, y, r, rot, alpha):
    """Six-armed crystal with side branches and a small hexagon centre."""
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    for i in range(6):
        ctx.save()
        ctx.rotate(i * TAU / 6)
        taper(ctx, [(0, 0), (0, -r * 0.5), (0, -r)], r * 0.13, r * 0.05, (1, 1, 1, alpha))
        for f, l in ((0.38, 0.3), (0.62, 0.24), (0.82, 0.14)):
            for sgn in (-1, 1):
                taper(ctx, [(0, -r * f), (sgn * r * l * 0.5, -r * f - r * l * 0.45), (sgn * r * l, -r * f - r * l * 0.9)], r * 0.08, r * 0.03, (1, 1, 1, alpha))
        ctx.restore()
    ctx.new_path()
    for i in range(6):
        a = i * TAU / 6
        ctx.line_to(math.cos(a) * r * 0.16, math.sin(a) * r * 0.16)
    ctx.close_path()
    ctx.set_source_rgba(0.85, 0.93, 1, alpha)
    ctx.fill()
    ctx.restore()


def snow_cap_radius(a, rng_bumps):
    """Outer edge of the snow cap at angle a (0 = top, radians, -/+ sides)."""
    span = math.radians(78)
    u = abs(a) / span
    if u >= 1:
        return None
    env = math.cos(u * math.pi / 2) ** 0.7
    bumps = sum(amp * math.sin(a * f + ph) for amp, f, ph in rng_bumps)
    return SNOW_OUT - 4 + env * (20 + bumps)


def snow_ring(t, seed):
    s, ctx = surf()
    rng = random.Random(seed)
    # frosted ice band
    grad = cairo.RadialGradient(C, C, SNOW_IN, C, C, SNOW_OUT)
    grad.add_color_stop_rgba(0, *hexc("#7fa3cf"))
    grad.add_color_stop_rgba(0.35, *hexc("#bcd5f0"))
    grad.add_color_stop_rgba(0.7, *hexc("#e3eefb"))
    grad.add_color_stop_rgba(1, *hexc("#97b5dc"))
    ctx.new_path()
    ctx.arc(C, C, SNOW_OUT, 0, TAU)
    ctx.arc_negative(C, C, SNOW_IN, TAU, 0)
    ctx.set_source(grad)
    ctx.fill()
    # frost: fine crystalline scratches in the ice
    ctx.save()
    ctx.new_path()
    ctx.arc(C, C, SNOW_OUT, 0, TAU)
    ctx.arc_negative(C, C, SNOW_IN, TAU, 0)
    ctx.clip()
    for i in range(420):
        a = rng.uniform(0, TAU)
        r = rng.uniform(SNOW_IN, SNOW_OUT)
        x, y = polar(r, a)
        ang = rng.uniform(0, TAU)
        ln = rng.uniform(3, 9)
        taper(ctx, [(x, y), (x + math.cos(ang) * ln, y + math.sin(ang) * ln)], 0.9, 0.1, (1, 1, 1, rng.uniform(0.15, 0.45)))
    ctx.restore()
    lit(ctx, C - 200, C - 240, C + 200, C + 240, [(0, (1, 1, 1, 0.25)), (0.5, (1, 1, 1, 0)), (1, (0.05, 0.1, 0.25, 0.3))])
    for r_, col, wdt in ((SNOW_OUT - 0.6, (1, 1, 1, 0.7), 1.2), (SNOW_IN + 0.7, (0.25, 0.4, 0.62, 0.8), 1.4)):
        ctx.new_path()
        ctx.arc(C, C, r_, 0, TAU)
        ctx.set_line_width(wdt)
        ctx.set_source_rgba(*col)
        ctx.stroke()
    # glints on the ice
    for k in range(7):
        a = rng.uniform(0, TAU)
        x, y = polar(rng.uniform(SNOW_IN + 3, SNOW_OUT - 3), a)
        tw = max(0.0, math.sin(TAU * (t + k / 7)))
        sparkle(ctx, x, y, rng.uniform(4, 7), tw ** 2)
    return s


def snow_cap(t, seed):
    """Thick, lumpy snow sitting on top of the ring."""
    s, ctx = surf()
    rng = random.Random(seed)
    span = math.radians(80)
    light = hexc("#ffffff")
    shade = hexc("#9fb6d8")

    # overlapping lumps along the top of the ring, biggest in the middle
    lumps = []
    a = -span + math.radians(3)
    while a < span - math.radians(2):
        u = abs(a) / span
        env = math.cos(u * math.pi / 2) ** 0.8
        rad = (5 + 15 * env) * rng.uniform(0.7, 1.25)
        rr = SNOW_OUT - 4 + env * 6 + rng.uniform(-2.5, 2.5)
        lumps.append((a, rr, rad))
        a += (rad * rng.uniform(0.45, 0.75)) / rr
    # the layer of snow lying on the ring itself, tapering to nothing at the ends
    def body_path():
        ctx.new_path()
        n = 140
        for i in range(n + 1):
            a = -span + 2 * span * i / n
            u = abs(a) / span
            env = math.cos(u * math.pi / 2) ** 0.8
            x, y = polar(SNOW_OUT - 1 + env * 4, a - math.pi / 2)
            ctx.line_to(x, y)
        for i in range(n + 1):
            a = span - 2 * span * i / n
            u = abs(a) / span
            env = math.cos(u * math.pi / 2) ** 0.8
            depth = env * (SNOW_OUT - SNOW_IN - 3)
            wav = env * (1.8 * math.sin(a * 23 + 1) + 1.2 * math.sin(a * 47))
            x, y = polar(SNOW_OUT - 2 - depth + wav, a - math.pi / 2)
            ctx.line_to(x, y)
        ctx.close_path()

    body_path()
    grad = cairo.RadialGradient(C, C, SNOW_IN, C, C, SNOW_OUT + 6)
    grad.add_color_stop_rgba(0, *mix(shade, light, 0.2))
    grad.add_color_stop_rgba(1, *light)
    ctx.set_source(grad)
    ctx.fill()
    # rounded lumps on top
    ctx.new_path()
    for a, rr, rad in lumps:
        x, y = polar(rr, a - math.pi / 2)
        ctx.new_sub_path()
        ctx.arc(x, y, rad, 0, TAU)
    base = cairo.RadialGradient(C, C, SNOW_OUT - 10, C, C, SNOW_OUT + 26)
    base.add_color_stop_rgba(0, *mix(shade, light, 0.45))
    base.add_color_stop_rgba(1, *light)
    ctx.set_source(base)
    ctx.fill()
    # each lump: a soft shadow on the side facing the ring, light on the outer side
    for a, rr, rad in lumps:
        ox, oy = math.cos(a - math.pi / 2), math.sin(a - math.pi / 2)  # outward
        x, y = polar(rr, a - math.pi / 2)
        sx, sy = x - ox * rad * 0.55, y - oy * rad * 0.55
        sg = cairo.RadialGradient(sx, sy, 0, sx, sy, rad * 0.95)
        sg.add_color_stop_rgba(0, *with_alpha(shade, 0.0))
        sg.add_color_stop_rgba(0.6, *with_alpha(shade, 0.12))
        sg.add_color_stop_rgba(1, *with_alpha(shade, 0))
        ctx.save()
        ctx.set_operator(cairo.OPERATOR_ATOP)
        ctx.set_source(sg)
        ctx.paint()
        ctx.restore()
    for a, rr, rad in lumps:
        ox, oy = math.cos(a - math.pi / 2), math.sin(a - math.pi / 2)
        x, y = polar(rr, a - math.pi / 2)
        hx, hy = x + ox * rad * 0.35 - rad * 0.15, y + oy * rad * 0.35 - rad * 0.2
        hg = cairo.RadialGradient(hx, hy, 0, hx, hy, rad * 0.8)
        hg.add_color_stop_rgba(0, 1, 1, 1, 0.55)
        hg.add_color_stop_rgba(1, 1, 1, 1, 0)
        ctx.save()
        ctx.set_operator(cairo.OPERATOR_ATOP)
        ctx.set_source(hg)
        ctx.paint()
        ctx.restore()
    # soft blue shadow along the underside where the snow meets the ice
    lit_radial(ctx, C, C, SNOW_IN, SNOW_IN + 14, [(0, (0.45, 0.58, 0.8, 0.45)), (1, (0.45, 0.58, 0.8, 0))])
    # light from the top left
    lit(ctx, C - 180, 0, C + 180, 140, [(0, (1, 1, 1, 0.15)), (0.6, (1, 1, 1, 0)), (1, (0.3, 0.42, 0.65, 0.16))])
    # glittering ice crystals in the snow
    for k in range(30):
        a_, rr_, r = lumps[rng.randrange(len(lumps))]
        x, y = polar(rr_, a_ - math.pi / 2)
        ang = rng.uniform(0, TAU)
        d = rng.uniform(0, r * 0.75)
        px, py = x + math.cos(ang) * d, y + math.sin(ang) * d
        tw = max(0.0, math.sin(TAU * (t * 2 + rng.random())))
        if rng.random() < 0.3:
            sparkle(ctx, px, py, rng.uniform(3, 5.5), tw ** 3)
        else:
            g.dot(ctx, px, py, rng.uniform(0.5, 1.0), (1, 1, 1, 0.45 + 0.55 * tw))
    return s


def make_snow():
    rng0 = random.Random(8)
    # (x, y0, size, sway, depth); depth 0 far .. 2 near
    flakes = []
    for depth, n, size in ((0, 90, (0.8, 1.5)), (1, 60, (1.8, 3.0)), (2, 12, (5.0, 8.0))):
        for i in range(n):
            flakes.append((rng0.uniform(0, S), rng0.uniform(0, S), rng0.uniform(*size), rng0.uniform(3, 10), depth, rng0.random()))
    crystals = [(rng0.uniform(20, 460), rng0.uniform(0, S), rng0.uniform(6.5, 9.5), rng0.random(), rng0.uniform(0, TAU)) for _ in range(7)]
    static_cache = {}

    def render(t):
        ring = arr(snow_ring(t, 12))
        cap = blur(arr(snow_cap(t, 13)), 0.6)

        layers = []
        for depth in (0, 1, 2):
            fs, fctx = surf()
            for x, y0, sz, sway, d, ph in flakes:
                if d != depth:
                    continue
                travel = (40, 70, 110)[depth]
                u = (ph + t) % 1.0
                y = y0 + u * travel
                xx = x + math.sin(TAU * (u + ph) * 1.0) * sway
                fade = math.sin(u * math.pi)
                al = (0.55, 0.9, 0.55)[depth] * fade
                gr = cairo.RadialGradient(xx, y, 0, xx, y, sz)
                gr.add_color_stop_rgba(0, 1, 1, 1, al)
                gr.add_color_stop_rgba(0.55, 1, 1, 1, al * 0.75)
                gr.add_color_stop_rgba(1, 1, 1, 1, 0)
                fctx.set_source(gr)
                fctx.new_path()
                fctx.arc(xx, y, sz, 0, TAU)
                fctx.fill()
            if depth == 1:
                for x, y0, rr, ph, rot in crystals:
                    u = (ph + t) % 1.0
                    y = y0 + u * 80
                    xx = x + math.sin(TAU * u) * 6
                    snowflake_fine(fctx, xx, y, rr, rot + TAU * u / 6, 0.95 * math.sin(u * math.pi))
            a = arr(fs)
            layers.append(blur(a, (1.0, 0.0, 1.6)[depth]) if depth != 1 else a)

        snowcap = stack(cap)
        out = stack(
            layers[0],
            shadow_of(ring, 3, 1, 3, 0.5),
            ring,
            shadow_of(snowcap, 3, 0, 3, 0.35, (0.2, 0.3, 0.5)),
            snowcap,
            layers[1],
            layers[2],
        )
        return finish_border(out)

    return render


# ================================================================ frames

FX0, FY0, FW0, FH0, FRAD, BAND = g.FX0, g.FY0, g.FW0, g.FH0, g.FRAD, g.BAND


def fsurf():
    return surf(FW, FH)


def farr(s):
    return arr(s, FW, FH)


def finish_frame(out):
    return np.clip(g.anchor_frame(out), 0, 1)


def band_path(ctx, inset):
    g.rrect(ctx, FX0 + inset, FY0 + inset, FW0 - 2 * inset, FH0 - 2 * inset, max(1.0, FRAD - inset))


def band_fill(ctx, profile, half=BAND, steps=26):
    """Band around the banner edge; profile(v) gives the colour from outer (0) to inner (1)."""
    for k in range(steps):
        v = (k + 0.5) / steps
        inset = -half + v * 2 * half
        band_path(ctx, inset)
        ctx.set_line_width(2 * half / steps + 0.8)
        ctx.set_source_rgba(*profile(v))
        ctx.stroke()


def profile_from(stops):
    def f(v):
        for (a, ca), (b, cb) in zip(stops, stops[1:]):
            if a <= v <= b:
                return mix(ca, cb, (v - a) / (b - a))
        return stops[-1][1]
    return f


def band_point(rng, half=BAND):
    x, y, n = g.perimeter_point(rng.random())
    off = rng.uniform(-half + 3, half - 3)
    return x - n[0] * off, y - n[1] * off


def frame_light(ctx, strength=1.0):
    lit(ctx, 0, 0, FW * 0.35, FH * 1.4, [(0, (1, 1, 1, 0.2 * strength)), (0.5, (1, 1, 1, 0)), (1, (0.02, 0.03, 0.1, 0.3 * strength))])


# ---------------------------------------------------------------- rainy day


def make_frame_rain():
    rng0 = random.Random(41)
    clouds = [
        (BIG_CLOUD, 150, 74, 1.05, 1),
        (SMALL_CLOUD, FW * 0.6, 50, 0.95, -1),
        (BIG_CLOUD, FW - 168, 72, 1.0, -1),
    ]
    columns = []
    for puffs, cx, cy, sc, flip in clouds:
        pts, top, bottom = place(puffs, cx, cy, sc)
        xs = [x for x, y, r in pts]
        x0, x1 = min(xs) + 6, max(xs) - 6
        n = int((x1 - x0) / 2.6)
        for i in range(n):
            columns.append((rng0.uniform(x0, x1), rng0.random(), rng0.uniform(16, 28), rng0.choice((2, 3)), bottom - 10, rng0.uniform(0.55, 0.9)))
    ripples = [(rng0.uniform(FX0 + 40, FX0 + FW0 - 40), FY0 + FH0 + rng0.uniform(-10, 10), rng0.random()) for _ in range(26)]
    drops = []
    for i in range(260):
        x, y = band_point(rng0)
        drops.append((x, y, rng0.uniform(1.4, 3.6)))
    cache = {}

    def band():
        s, ctx = fsurf()
        band_fill(ctx, profile_from([(0, hexc("#3d5174")), (0.38, hexc("#8eaad2")), (0.7, hexc("#5c7aa6")), (1, hexc("#2f3f5c"))]))
        frame_light(ctx)
        # gloss along the top and left
        ctx.save()
        ctx.rectangle(0, 0, FW, FY0 + 4)
        ctx.rectangle(0, 0, FX0 + 4, FH * 0.7)
        ctx.clip()
        band_path(ctx, -BAND * 0.3)
        ctx.set_line_width(3.2)
        ctx.set_source_rgba(1, 1, 1, 0.5)
        ctx.stroke()
        ctx.restore()
        for inset, col in ((-BAND + 0.7, (0.85, 0.92, 1, 0.6)), (BAND - 0.7, (0.05, 0.08, 0.16, 0.75))):
            band_path(ctx, inset)
            ctx.set_line_width(1.3)
            ctx.set_source_rgba(*col)
            ctx.stroke()
        for x, y, dr in drops:
            g.dot(ctx, x + 0.8, y + 1.2, dr, (0.05, 0.08, 0.18, 0.35))
            body = cairo.RadialGradient(x - dr * 0.3, y - dr * 0.3, 0, x, y, dr)
            body.add_color_stop_rgba(0, 0.75, 0.86, 1, 0.55)
            body.add_color_stop_rgba(1, 0.32, 0.45, 0.68, 0.85)
            ctx.new_path()
            ctx.arc(x, y, dr, 0, TAU)
            ctx.set_source(body)
            ctx.fill()
            g.dot(ctx, x + dr * 0.35, y + dr * 0.4, dr * 0.32, (0.9, 0.96, 1, 0.55))
            g.dot(ctx, x - dr * 0.38, y - dr * 0.4, max(0.5, dr * 0.3), (1, 1, 1, 0.95))
        return farr(s)

    def render(t):
        if "band" not in cache:
            cache["band"] = band()
        bnd = cache["band"]
        cs, cctx = fsurf()
        flash = max(0.0, 1 - abs(t - 0.62) / 0.04) if 0.57 < t < 0.67 else 0.0
        light, shade = hexc("#eef2f8"), hexc("#6c7891")
        for k, (puffs, cx, cy, sc, flip) in enumerate(clouds):
            drift = math.sin(TAU * (t + k * 0.3)) * 3
            mirrored = [(x * flip, y, r) for x, y, r in puffs]
            pts, top, bottom = place(mirrored, cx + drift, cy, sc)
            puff_cloud(cctx, pts, top, bottom, light, shade)
            if flash > 0 and k == 2:
                lit_radial(cctx, cx, cy + 6, 4, 110, [(0, (1, 0.98, 0.88, 0.8 * flash)), (1, (1, 1, 1, 0))])
        cl = blur(farr(cs), 1.0)
        rs, rctx = fsurf()
        for x, ph, ln, speed, y_top, al in columns:
            travel = FH - 10 - y_top
            y = y_top + ((ph + t * speed) % 1.0) * travel
            fade = min(1, (y - y_top) / 30, (FH - y) / 40)
            if fade <= 0:
                continue
            dx = -0.22 * ln
            pts = [(x + dx * k / 6, y - ln + ln * k / 6) for k in range(7)]
            taper(rctx, pts, 0.3, 1.9, (0.8, 0.9, 1, al * fade))
        for x, y, ph in ripples:
            u = (ph + t * 2) % 1.0
            for off in (0, 0.35):
                v = u - off
                if v < 0:
                    continue
                ellipse(rctx, x, y, 4 + v * 20, (4 + v * 20) * 0.3)
                rctx.set_source_rgba(0.82, 0.9, 1, 0.65 * (1 - v))
                rctx.set_line_width(1.2)
                rctx.stroke()
        rain = farr(rs)
        out = stack(
            shadow_of(bnd, 4, 1, 4, 0.45),
            bnd,
            rain,
            shadow_of(cl, 6, 2, 6, 0.45),
            cl,
        )
        return finish_frame(out)

    return render


# ---------------------------------------------------------------- snowy night


def snow_lumps_along(rng, side_top):
    """Lumps sitting on the outer edge of the top (or bottom) band."""
    lumps = []
    u = 0.0
    while u < 1.0:
        x, y, n = g.perimeter_point(u)
        facing = -n[1] if side_top else n[1]
        if facing > 0.15:
            env = min(1.0, (facing - 0.15) / 0.6) * (0.72 + 0.28 * math.sin(u * 31 + (0 if side_top else 2)) * math.sin(u * 13 + 1))
            if side_top:
                rad = (8 + 15 * env) * rng.uniform(0.7, 1.25)
                off = BAND * 0.15 + env * 6
            else:
                rad = (6 + 9 * env) * rng.uniform(0.7, 1.25)
                off = -BAND * 0.6 + env * 3
            lumps.append((x + n[0] * off + rng.uniform(-2, 2), y + n[1] * off + rng.uniform(-2, 2), rad, n))
            step = rad * rng.uniform(0.45, 0.75)
        else:
            step = 6
        u += step / 4520
    return lumps


def draw_snow_lumps(ctx, lumps, rng, t):
    light, shade = hexc("#ffffff"), hexc("#9fb6d8")
    ctx.new_path()
    for x, y, r, n in lumps:
        ctx.new_sub_path()
        ctx.arc(x, y, r, 0, TAU)
    ctx.set_source_rgba(*mix(shade, light, 0.7))
    ctx.fill()
    for x, y, r, n in lumps:
        sx, sy = x - n[0] * r * 0.55, y - n[1] * r * 0.55
        sg = cairo.RadialGradient(sx, sy, 0, sx, sy, r)
        sg.add_color_stop_rgba(0, *with_alpha(shade, 0))
        sg.add_color_stop_rgba(0.6, *with_alpha(shade, 0.16))
        sg.add_color_stop_rgba(1, *with_alpha(shade, 0))
        ctx.save()
        ctx.set_operator(cairo.OPERATOR_ATOP)
        ctx.set_source(sg)
        ctx.new_path()
        ctx.arc(sx, sy, r, 0, TAU)
        ctx.fill()
        ctx.restore()
    for x, y, r, n in lumps:
        hx, hy = x + n[0] * r * 0.35 - r * 0.15, y + n[1] * r * 0.35 - r * 0.2
        hg = cairo.RadialGradient(hx, hy, 0, hx, hy, r * 0.8)
        hg.add_color_stop_rgba(0, 1, 1, 1, 0.55)
        hg.add_color_stop_rgba(1, 1, 1, 1, 0)
        ctx.save()
        ctx.set_operator(cairo.OPERATOR_ATOP)
        ctx.set_source(hg)
        ctx.new_path()
        ctx.arc(hx, hy, r * 0.8, 0, TAU)
        ctx.fill()
        ctx.restore()


def draw_snow_sparkles(ctx, lumps, rng, t):
    for k in range(len(lumps) // 3):
        x, y, r, n = lumps[rng.randrange(len(lumps))]
        ang = rng.uniform(0, TAU)
        d = rng.uniform(0, r * 0.7)
        px, py = x + math.cos(ang) * d, y + math.sin(ang) * d
        tw = max(0.0, math.sin(TAU * (t * 2 + rng.random())))
        if rng.random() < 0.25:
            sparkle(ctx, px, py, rng.uniform(3, 6), tw ** 3)
        else:
            g.dot(ctx, px, py, rng.uniform(0.5, 1.0), (1, 1, 1, 0.45 + 0.55 * tw))


def make_frame_snow():
    rng0 = random.Random(52)
    flakes = []
    for depth, n, size in ((0, 220, (0.9, 1.6)), (1, 150, (1.8, 3.2)), (2, 26, (5.0, 8.5))):
        for i in range(n):
            # keep the middle of the banner mostly clear
            while True:
                x, y = rng0.uniform(0, FW), rng0.uniform(-40, FH)
                edge = min(x, FW - x, (y + 40) * 1.6, (FH - y) * 1.6)
                if edge < 220 or rng0.random() < 0.12:
                    break
            flakes.append((x, y, rng0.uniform(*size), rng0.uniform(4, 12), depth, rng0.random()))
    crystals = []
    for i in range(16):
        x = rng0.choice((rng0.uniform(30, 260), rng0.uniform(FW - 260, FW - 30), rng0.uniform(260, FW - 260)))
        crystals.append((x, rng0.uniform(-20, FH - 60), rng0.uniform(7, 11), rng0.random(), rng0.uniform(0, TAU)))
    cache = {}

    def band():
        s, ctx = fsurf()
        rng = random.Random(3)
        band_fill(ctx, profile_from([(0, hexc("#97b5dc")), (0.3, hexc("#e3eefb")), (0.65, hexc("#bcd5f0")), (1, hexc("#7fa3cf"))]))
        ctx.save()
        band_path(ctx, -BAND)
        band_path(ctx, BAND)
        ctx.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
        ctx.clip()
        for i in range(1400):
            x, y = band_point(rng)
            ang = rng.uniform(0, TAU)
            ln = rng.uniform(4, 10)
            taper(ctx, [(x, y), (x + math.cos(ang) * ln, y + math.sin(ang) * ln)], 0.9, 0.1, (1, 1, 1, rng.uniform(0.15, 0.45)))
        ctx.restore()
        frame_light(ctx)
        for inset, col in ((-BAND + 0.7, (1, 1, 1, 0.75)), (BAND - 0.8, (0.25, 0.4, 0.62, 0.85))):
            band_path(ctx, inset)
            ctx.set_line_width(1.4)
            ctx.set_source_rgba(*col)
            ctx.stroke()
        return farr(s)

    def render(t):
        if "band" not in cache:
            cache["band"] = band()
        bnd = cache["band"]
        top = snow_lumps_along(random.Random(10), True)
        bottom = snow_lumps_along(random.Random(11), False)
        if "snow" not in cache:
            ss, sctx = fsurf()
            draw_snow_lumps(sctx, bottom, None, 0)
            draw_snow_lumps(sctx, top, None, 0)
            lit(sctx, 0, 0, FW * 0.35, FH * 1.4, [(0, (1, 1, 1, 0.12)), (0.5, (1, 1, 1, 0)), (1, (0.3, 0.42, 0.65, 0.14))])
            cache["snow"] = blur(farr(ss), 0.6)
        ks, kctx = fsurf()
        rng = random.Random(9)
        draw_snow_sparkles(kctx, bottom, rng, t)
        draw_snow_sparkles(kctx, top, rng, t)
        snow = stack(cache["snow"], farr(ks))
        layers = []
        for depth in (0, 1, 2):
            fs, fctx = fsurf()
            for x, y0, sz, sway, d, ph in flakes:
                if d != depth:
                    continue
                travel = (50, 90, 140)[depth]
                u = (ph + t) % 1.0
                y = y0 + u * travel
                xx = x + math.sin(TAU * (u + ph)) * sway
                al = (0.55, 0.9, 0.5)[depth] * math.sin(u * math.pi)
                gr = cairo.RadialGradient(xx, y, 0, xx, y, sz)
                gr.add_color_stop_rgba(0, 1, 1, 1, al)
                gr.add_color_stop_rgba(0.55, 1, 1, 1, al * 0.75)
                gr.add_color_stop_rgba(1, 1, 1, 1, 0)
                fctx.set_source(gr)
                fctx.new_path()
                fctx.arc(xx, y, sz, 0, TAU)
                fctx.fill()
            if depth == 1:
                for x, y0, rr, ph, rot in crystals:
                    u = (ph + t) % 1.0
                    snowflake_fine(fctx, x + math.sin(TAU * u) * 8, y0 + u * 100, rr, rot + TAU * u / 6, 0.95 * math.sin(u * math.pi))
            a = farr(fs)
            layers.append(blur(a, (1.0, 0.0, 1.8)[depth]) if depth != 1 else a)
        out = stack(
            layers[0],
            shadow_of(bnd, 4, 1, 4, 0.45),
            bnd,
            shadow_of(snow, 3, 0, 3, 0.35, (0.2, 0.3, 0.5)),
            snow,
            layers[1],
            layers[2],
        )
        return finish_frame(out)

    return render


# ---------------------------------------------------------------- cat frame

CAT_BAND = 22


def make_frame_cat(colour):
    p = CATS[colour]
    cache = {}
    head_x = FX0 + FW0 - 300
    yb = FY0 + FH0  # bottom band centre line
    paw_x = (head_x - 104, head_x + 104)

    def fur_band():
        s, ctx = fsurf()
        rng = random.Random(61)
        band_fill(ctx, profile_from([(0, mix(p["fur"], p["fur_dark"], 0.35)), (0.4, mix(p["fur"], p["fur_light"], 0.2)), (0.75, p["fur"]), (1, p["fur_dark"])]), half=CAT_BAND)
        for i in range(16000):
            u = rng.random()
            x, y, n = g.perimeter_point(u)
            off = rng.uniform(-CAT_BAND - 1, CAT_BAND - 1)
            px, py = x - n[0] * off, y - n[1] * off
            tang = math.atan2(n[0], -n[1])  # along the band, clockwise
            ang = tang + rng.uniform(-0.2, 0.2) + 0.35 * (off / CAT_BAND)
            col = fur_shade(p, max(-1, min(1, rng.uniform(-0.5, 0.5) + (0.25 if n[1] < 0 or n[0] < 0 else -0.25))))
            if p["stripe"] is not None:
                band_ = math.sin(u * 4520 / 21 + 1.6 * math.sin(u * 37))
                if band_ > 0.45:
                    col = mix(col, p["stripe"], min(1, (band_ - 0.45) * 2.2) * 0.85)
            hair(ctx, px, py, ang, rng.uniform(6, 12), rng.uniform(1.1, 1.8), with_alpha(col, rng.uniform(0.55, 0.95)), rng.uniform(-0.3, 0.3))
        for i in range(3200):
            x, y, n = g.perimeter_point(rng.random())
            px, py = x + n[0] * (CAT_BAND - rng.uniform(1, 4)), y + n[1] * (CAT_BAND - rng.uniform(1, 4))
            ang = math.atan2(n[1], n[0]) + rng.uniform(-0.7, 0.7)
            col = fur_shade(p, rng.uniform(-0.3, 0.5))
            hair(ctx, px, py, ang, rng.uniform(4, 9), rng.uniform(1.0, 1.4), with_alpha(col, rng.uniform(0.5, 0.9)), rng.uniform(-0.4, 0.4))
        frame_light(ctx)
        # soft shadow on the inside edge
        band_path(ctx, CAT_BAND - 1)
        ctx.set_line_width(2)
        ctx.set_source_rgba(*with_alpha(p["fur_dark"], 0.7))
        ctx.stroke()
        return farr(s)

    def head(t):
        """Top of a cat's head peeking up over the bottom band."""
        s, ctx = fsurf()
        rng = random.Random(62)
        # nothing below the band: the rest of the cat is behind the banner
        ctx.rectangle(0, 0, FW, yb)
        ctx.clip()
        hx, hy, hw, hh = head_x, yb + 2, 88, 78
        # ears first (behind the head)
        for k, side in enumerate((-1, 1)):
            u = (t - (0.25 if k == 0 else 0.7)) / 0.12
            tw = math.radians(10) * math.sin(u * math.pi * 2) * (1 - u) if 0 <= u <= 1 else 0.0
            ctx.save()
            ctx.translate(hx + side * hw * 0.58, hy - hh * 0.72)
            ctx.rotate(side * math.radians(24) + side * tw)
            ctx.scale(0.62, 0.62)
            if side < 0:
                ctx.scale(-1, 1)
            ear_body(ctx, p, EAR_H, EAR_W, rng)
            ctx.restore()

        def head_path():
            ctx.new_path()
            ctx.save()
            ctx.translate(hx, hy)
            ctx.scale(hw, hh)
            ctx.arc(0, 0, 1, 0, TAU)
            ctx.restore()

        head_path()
        grad = cairo.RadialGradient(hx - hw * 0.3, hy - hh * 0.6, 4, hx, hy - hh * 0.2, hw * 1.2)
        grad.add_color_stop_rgba(0, *mix(p["fur"], p["fur_light"], 0.45))
        grad.add_color_stop_rgba(0.6, *p["fur"])
        grad.add_color_stop_rgba(1, *p["fur_dark"])
        ctx.set_source(grad)
        ctx.fill()
        ctx.save()
        head_path()
        ctx.clip()
        for i in range(2600):
            ang = rng.uniform(math.pi, TAU)
            rr = math.sqrt(rng.random())
            x = hx + math.cos(ang) * hw * rr
            y = hy + math.sin(ang) * hh * rr
            col = fur_shade(p, rng.uniform(-0.45, 0.45) + (hy - y) / hh * 0.25 - (x - hx) / hw * 0.15)
            if p["stripe"] is not None:
                # classic tabby "M" stripes on the forehead
                fx = (x - hx) / hw
                fy = (y - hy) / hh
                if fy < -0.45 and abs(math.sin(fx * 9)) > 0.75:
                    col = mix(col, p["stripe"], 0.8)
            hair(ctx, x, y, ang + rng.uniform(-0.3, 0.3), rng.uniform(6, 11), rng.uniform(1.1, 1.7), with_alpha(col, rng.uniform(0.5, 0.9)), rng.uniform(-0.3, 0.3))
        ctx.restore()
        # fuzzy outline
        head_path()
        for (x0, y0) in resample(outline_points(ctx), 1.6):
            if y0 > yb - 6:
                continue
            ang = math.atan2((y0 - hy) / hh, (x0 - hx) / hw) + rng.uniform(-0.4, 0.4)
            hair(ctx, x0, y0, ang, rng.uniform(4, 8), rng.uniform(1.0, 1.4), with_alpha(fur_shade(p, rng.uniform(-0.3, 0.45)), 0.85), rng.uniform(-0.3, 0.3))

        # eyes, peeking just over the band (they blink once per loop)
        blink = 0.0
        bu = (t - 0.45) / 0.08
        if 0 <= bu <= 1:
            blink = math.sin(bu * math.pi)
        for side in (-1, 1):
            ex, ey = hx + side * 30, yb - CAT_BAND - 13
            ew, eh = 17, 12 * (1 - 0.92 * blink)
            ctx.save()
            ctx.translate(ex, ey)
            ctx.rotate(side * math.radians(-8))

            def eye_path():
                ctx.new_path()
                ctx.move_to(-ew, 0)
                ctx.curve_to(-ew * 0.5, -eh * 1.25, ew * 0.5, -eh * 1.25, ew, 0)
                ctx.curve_to(ew * 0.5, eh * 1.05, -ew * 0.5, eh * 1.05, -ew, 0)
                ctx.close_path()

            # dark rim
            ctx.save()
            ctx.scale(1.14, 1.22)
            eye_path()
            ctx.restore()
            ctx.set_source_rgba(0.08, 0.06, 0.08, 0.95)
            ctx.fill()
            if eh > 1.5:
                eye_path()
                iris = cairo.RadialGradient(0, -2, 1, 0, 0, ew)
                iris.add_color_stop_rgba(0, *mix(p["eye"], (1, 1, 0.85, 1), 0.45))
                iris.add_color_stop_rgba(0.6, *p["eye"])
                iris.add_color_stop_rgba(1, *mix(p["eye"], (0.1, 0.1, 0.05, 1), 0.55))
                ctx.set_source(iris)
                ctx.fill()
                ctx.save()
                eye_path()
                ctx.clip()
                # slit pupil
                ellipse(ctx, side * 1.5, 0, 3.4, 11)
                ctx.set_source_rgba(0.04, 0.03, 0.05, 1)
                ctx.fill()
                # upper lid shadow
                lg = cairo.LinearGradient(0, -eh, 0, 0)
                lg.add_color_stop_rgba(0, 0, 0, 0, 0.55)
                lg.add_color_stop_rgba(1, 0, 0, 0, 0)
                ctx.rectangle(-ew, -eh * 1.3, ew * 2, eh * 1.3)
                ctx.set_source(lg)
                ctx.fill()
                ctx.restore()
                ellipse(ctx, -ew * 0.3 + side * 2, -eh * 0.35, 3.2, 2.4)
                ctx.set_source_rgba(1, 1, 1, 0.95)
                ctx.fill()
                g.dot(ctx, ew * 0.25 + side * 2, eh * 0.2, 1.2, (1, 1, 1, 0.7))
            ctx.restore()
        lit(ctx, head_x - 200, yb - 160, head_x + 200, yb, [(0, (1, 1, 1, 0.08)), (1, (0.02, 0.01, 0.05, 0.25))])
        return farr(s)

    def paws(t):
        s, ctx = fsurf()
        rng = random.Random(63)
        for k, x in enumerate(paw_x):
            lift = 2.2 * max(0.0, math.sin(TAU * (t * 2 + k * 0.5))) ** 4
            y = yb - 4 - lift
            ctx.save()
            ctx.translate(x, y)
            ctx.scale(-1 if k == 0 else 1, -1)  # toes point up, over the band toward the banner
            ctx.rotate(math.radians(6))
            # paw: rounded top, toes curled over the band toward the banner
            def paw_path():
                ctx.new_path()
                ctx.move_to(-25, -18)
                ctx.curve_to(-27, -30, 27, -30, 25, -18)
                ctx.curve_to(29, -2, 29, 10, 25, 15)
                # four rounded toes along the front edge
                toes = [(19, 15), (7, 19), (-7, 19), (-19, 15)]
                for k_, (tx_, ty_) in enumerate(toes):
                    ctx.arc(tx_, ty_, 7.2 if k_ in (1, 2) else 6.4, 0, math.pi)
                ctx.curve_to(-29, 10, -29, -2, -25, -18)
                ctx.close_path()
            paw_path()
            grad = cairo.LinearGradient(0, -26, 0, 24)
            grad.add_color_stop_rgba(0, *mix(p["fur"], p["fur_light"], 0.35))
            grad.add_color_stop_rgba(0.6, *p["fur"])
            grad.add_color_stop_rgba(1, *mix(p["fur"], p["fur_dark"], 0.5))
            ctx.set_source(grad)
            ctx.fill()
            ctx.save()
            paw_path()
            ctx.clip()
            for i in range(420):
                xx, yy = rng.uniform(-30, 30), rng.uniform(-28, 26)
                col = fur_shade(p, rng.uniform(-0.4, 0.5) - yy / 60)
                if p["stripe"] is not None and math.sin(xx * 0.18 + 1) > 0.6 and yy < 0:
                    col = mix(col, p["stripe"], 0.6)
                hair(ctx, xx, yy, math.pi / 2 + rng.uniform(-0.3, 0.3), rng.uniform(5, 9), rng.uniform(1.0, 1.5), with_alpha(col, rng.uniform(0.5, 0.9)))
            # toe separations
            for tx_ in (-13, 0, 13):
                taper(ctx, bez((tx_, 27), (tx_ - 0.4, 20), (tx_ + 0.4, 14), (tx_, 9), 10), 2.8, 0.4, with_alpha(p["fur_dark"], 0.85))
            ctx.restore()
            # fuzzy edge
            paw_path()
            pts = resample(outline_points(ctx), 1.8)
            for (x0, y0) in pts:
                ang = math.atan2(y0, x0) + rng.uniform(-0.4, 0.4)
                hair(ctx, x0, y0, ang, rng.uniform(3, 6), rng.uniform(0.9, 1.3), with_alpha(fur_shade(p, rng.uniform(-0.3, 0.4)), 0.85))
            ctx.restore()
        return farr(s)

    def render(t):
        if "band" not in cache:
            cache["band"] = fur_band()
        band = cache["band"]
        e = head(t)
        pw = paws(t)
        out = stack(
            shadow_of(e, 3, 1, 2, 0.4),
            e,
            shadow_of(band, 4, 1, 4, 0.5),
            band,
            shadow_of(pw, 3, 1, 4, 0.55),
            pw,
        )
        return finish_frame(out)

    return render


# ================================================================ registry

DESIGNS = {
    "border-cat-midnight": (lambda: make_cat("midnight"), 40, 50),
    "border-cat-ginger": (lambda: make_cat("ginger"), 40, 50),
    "border-cat-snow": (lambda: make_cat("snow"), 40, 50),
    "border-rain-cloud": (make_rain, 36, 50),
    "border-snowfall": (make_snow, 48, 50),
    "frame-rainy-day": (make_frame_rain, 30, 60),
    "frame-snowy-night": (make_frame_snow, 40, 60),
    "frame-cat-midnight": (lambda: make_frame_cat("midnight"), 30, 60),
    "frame-cat-ginger": (lambda: make_frame_cat("ginger"), 30, 60),
    "frame-cat-snow": (lambda: make_frame_cat("snow"), 30, 60),
}


def preview(names, path, bg=(26, 27, 31), cols=3, t=0.0):
    tiles = []
    for n in names:
        im = Image.open(OUT / f"{n}.webp").convert("RGBA")
        tiles.append(im)
    w, h = tiles[0].size
    rows = (len(tiles) + cols - 1) // cols
    sheet = Image.new("RGBA", (w * cols, h * rows), bg + (255,))
    for i, im in enumerate(tiles):
        x, y = (i % cols) * w, (i // cols) * h
        # stand-in avatar so the border can be judged in place
        av = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        if w == S:
            import PIL.ImageDraw as D
            d = D.Draw(av)
            rr = R
            d.ellipse((C - rr, C - rr, C + rr, C + rr), fill=(122, 135, 160, 255))
        sheet.alpha_composite(av, (x, y))
        sheet.alpha_composite(im, (x, y))
    sheet.save(path)


if __name__ == "__main__":
    only = sys.argv[2:] or list(DESIGNS)
    for name in only:
        make, frames, duration = DESIGNS[name]
        render = make()
        if "--still" in sys.argv:
            continue
        save(name, render, frames, duration)
