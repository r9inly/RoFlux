"""RoFlux winter + neon cosmetics drop (v2, detailed): 6 avatar borders, 6 profile frames.

Geometry matches how the extension draws cosmetics (same rules RoValra's art follows):

Borders  480x480. The image is drawn at 124% of the avatar and centred on the
         image's visible (alpha > 8) bounds, so the avatar edge sits at radius
         240 / 1.24 = ~193.5px. The ring straddles that edge (0.93R..1.12R) so
         there is never a gap between avatar and ring. Every border carries two
         faint 1px anchor pixels at opposite corners, so its alpha bounds are the
         whole canvas and the ring is always centred exactly, even with a topper.
Frames   1836x576 (RoValra's 1224x384 x1.5). Stretched over the banner plus an
         8% bleed on each side, so the banner edge lands ~40px in from the image
         edge. The band is centred on that line; decoration reaches only a short
         way inward and the middle stays clear for the avatar.

Each design is rendered as a static .webp and a looping animated .webp.
"""
import colorsys
import math
import random
import sys
from pathlib import Path

import cairocffi as cairo
import cv2
import numpy as np
from PIL import Image

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "out")
OUT.mkdir(parents=True, exist_ok=True)

FRAMES = 30
DURATION = 60  # ms per frame, 1.8s loop
TAU = math.tau

S = 480
C = S / 2
R = S / 1.24 / 2  # avatar edge, ~193.5
RING_IN, RING_OUT = R * 0.93, R * 1.12

FW, FH = 1836, 576
EDGE = FH * 24 / 348  # banner edge inside the image (~40px)
BAND = 26  # half thickness of the main band


# ---------------------------------------------------------------- helpers


def hsl(h, s, l, a=1.0):
    r, g, b = colorsys.hls_to_rgb(h % 1.0, l, s)
    return (r, g, b, a)


def hexc(h, a=1.0):
    h = h.lstrip("#")
    return (int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255, a)


def mix(c1, c2, u):
    return tuple(c1[i] + (c2[i] - c1[i]) * u for i in range(4))


def with_alpha(c, a):
    return (c[0], c[1], c[2], a)


def surface(w, h):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
    ctx = cairo.Context(s)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    return s, ctx


def to_array(s):
    s.flush()
    buf = np.frombuffer(s.get_data(), np.uint8).reshape(s.get_height(), s.get_stride() // 4, 4)
    buf = buf[:, : s.get_width(), :].astype(np.float32) / 255.0
    return buf[..., [2, 1, 0, 3]].copy()


def glow(arr, radius, strength):
    h, w = arr.shape[:2]
    small = cv2.resize(arr, (max(1, w // 4), max(1, h // 4)), interpolation=cv2.INTER_AREA)
    k = max(3, int(radius / 4) * 2 + 1)
    small = cv2.GaussianBlur(small, (k, k), 0)
    big = cv2.resize(small, (w, h), interpolation=cv2.INTER_LINEAR)
    return np.clip(big * strength, 0, 1)


def over(top, bottom):
    return top + bottom * (1 - top[..., 3:4])


_YY, _XX = np.mgrid[0:S, 0:S]
_DIST = np.sqrt((_XX - C + 0.5) ** 2 + (_YY - C + 0.5) ** 2)


def compose(layers, glow_layer=None, glow_radius=28, glow_strength=1.5, clear=True, border=True):
    """layers: list of cairo surfaces bottom->top. glow_layer gets a soft bloom under everything."""
    out = None
    for s in layers:
        a = to_array(s)
        out = a if out is None else over(a, out)
    if glow_layer is not None:
        out = over(out, glow(to_array(glow_layer), glow_radius, glow_strength))
    if border and clear:
        keep = np.clip((_DIST - R * 0.86) / (R * 0.06), 0, 1)[..., None]
        out = out * keep
    if border:
        # anchor pixels: alpha bounds = full canvas -> ring always centred exactly
        out[0, 0] = (10 / 255, 10 / 255, 10 / 255, 10 / 255)
        out[S - 1, S - 1] = (10 / 255, 10 / 255, 10 / 255, 10 / 255)
    return out


def to_image(arr):
    a = np.clip(arr[..., 3:4], 1e-6, 1)
    rgb = np.where(arr[..., 3:4] > 0, arr[..., :3] / a, 0)
    straight = np.concatenate([np.clip(rgb, 0, 1), np.clip(arr[..., 3:4], 0, 1)], axis=-1)
    return Image.fromarray((straight * 255 + 0.5).astype(np.uint8), "RGBA")


def save(name, render, static_t=0.0):
    still = to_image(render(static_t))
    still.save(OUT / f"{name}.webp", quality=94, method=4)
    frames = [to_image(render(i / FRAMES)) for i in range(FRAMES)]
    frames[0].save(
        OUT / f"{name}-animated.webp",
        save_all=True,
        append_images=frames[1:],
        duration=DURATION,
        loop=0,
        quality=62,
        alpha_quality=70,
        method=4,
    )
    print("saved", name, flush=True)


def polar(r, a, cx=C, cy=C):
    return cx + math.cos(a) * r, cy + math.sin(a) * r


def star(ctx, x, y, r, color, points=4, inner=0.28):
    ctx.save()
    ctx.translate(x, y)
    ctx.new_path()
    for i in range(points * 2):
        rr = r if i % 2 == 0 else r * inner
        a = i * math.pi / points - math.pi / 2
        ctx.line_to(math.cos(a) * rr, math.sin(a) * rr)
    ctx.close_path()
    ctx.set_source_rgba(*color)
    ctx.fill()
    ctx.restore()


def dot(ctx, x, y, r, color):
    ctx.new_path()
    ctx.arc(x, y, r, 0, TAU)
    ctx.set_source_rgba(*color)
    ctx.fill()


def radial_dot(ctx, x, y, r, inner, outer):
    g = cairo.RadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r)
    g.add_color_stop_rgba(0, *inner)
    g.add_color_stop_rgba(1, *outer)
    ctx.new_path()
    ctx.arc(x, y, r, 0, TAU)
    ctx.set_source(g)
    ctx.fill()


def snowflake(ctx, x, y, r, rot, color, width=1.6):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.set_source_rgba(*color)
    ctx.set_line_width(width)
    for i in range(6):
        ctx.save()
        ctx.rotate(i * TAU / 6)
        ctx.move_to(0, 0)
        ctx.line_to(0, -r)
        for f, l in ((0.45, 0.32), (0.72, 0.22)):
            ctx.move_to(0, -r * f)
            ctx.line_to(-r * l, -r * f - r * l * 0.8)
            ctx.move_to(0, -r * f)
            ctx.line_to(r * l, -r * f - r * l * 0.8)
        ctx.stroke()
        ctx.restore()
    ctx.arc(0, 0, width * 1.1, 0, TAU)
    ctx.fill()
    ctx.restore()


def ring_band(ctx, r_in, r_out, color_at, segments=360, cx=C, cy=C):
    """Annulus coloured per angle (u in [0,1) clockwise from the top)."""
    for i in range(segments):
        a0 = -math.pi / 2 + i / segments * TAU
        a1 = a0 + TAU / segments * 1.04
        ctx.new_path()
        ctx.arc(cx, cy, r_out, a0, a1)
        ctx.arc_negative(cx, cy, r_in, a1, a0)
        ctx.close_path()
        ctx.set_source_rgba(*color_at(i / segments))
        ctx.fill()


def ring_stroke(ctx, r, width, color_at, segments=360, cx=C, cy=C, a_from=0.0, a_to=1.0):
    ctx.set_line_width(width)
    ctx.set_line_cap(cairo.LINE_CAP_BUTT)
    n = max(2, int(segments * (a_to - a_from)))
    for i in range(n):
        u0 = a_from + (a_to - a_from) * i / n
        u1 = a_from + (a_to - a_from) * (i + 1.05) / n
        ctx.new_path()
        ctx.arc(cx, cy, r, -math.pi / 2 + u0 * TAU, -math.pi / 2 + u1 * TAU)
        ctx.set_source_rgba(*color_at(u0))
        ctx.stroke()
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)


def tube_ring(ctx, r, width, color, t_glint=None):
    """Neon glass tube: dark rim, saturated body, white-hot core, optional moving glint."""
    ctx.set_line_width(width + 4)
    ctx.set_source_rgba(*mix(color, (0, 0, 0, 1), 0.55))
    ctx.new_path(); ctx.arc(C, C, r, 0, TAU); ctx.stroke()
    ctx.set_line_width(width)
    ctx.set_source_rgba(*color)
    ctx.new_path(); ctx.arc(C, C, r, 0, TAU); ctx.stroke()
    ctx.set_line_width(width * 0.38)
    ctx.set_source_rgba(*mix(color, (1, 1, 1, 1), 0.75))
    ctx.new_path(); ctx.arc(C, C, r, 0, TAU); ctx.stroke()
    if t_glint is not None:
        a = -math.pi / 2 + t_glint * TAU
        ctx.set_line_width(width * 0.55)
        ctx.set_source_rgba(1, 1, 1, 0.95)
        ctx.new_path(); ctx.arc(C, C, r, a, a + 0.35); ctx.stroke()


def holly(ctx, x, y, scale, angle, leaf=(0.09, 0.42, 0.2, 1), berry=(0.86, 0.1, 0.16, 1)):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(scale, scale)
    for side in (-1, 1):
        ctx.save()
        ctx.rotate(side * 0.55)
        ctx.new_path()
        ctx.move_to(0, 0)
        pts = [(5, -6), (2, -11), (7, -15), (3, -21), (8, -25), (0, -34)]
        for px, py in pts:
            ctx.line_to(px, py)
        for px, py in reversed(pts[:-1]):
            ctx.line_to(-px, py)
        ctx.close_path()
        g = cairo.LinearGradient(-8, 0, 8, 0)
        g.add_color_stop_rgba(0, *mix(leaf, (0, 0, 0, 1), 0.35))
        g.add_color_stop_rgba(0.5, *leaf)
        g.add_color_stop_rgba(1, *mix(leaf, (1, 1, 1, 1), 0.15))
        ctx.set_source(g)
        ctx.fill_preserve()
        ctx.set_source_rgba(0.03, 0.2, 0.08, 1)
        ctx.set_line_width(0.8)
        ctx.stroke()
        ctx.move_to(0, -2)
        ctx.line_to(0, -30)
        ctx.set_source_rgba(0.5, 0.8, 0.45, 0.6)
        ctx.set_line_width(0.9)
        ctx.stroke()
        ctx.restore()
    for bx, by in ((-4, 2), (4, 2), (0, -3)):
        radial_dot(ctx, bx, by, 4.6, (1, 0.6, 0.6, 1), berry)
        dot(ctx, bx - 1.4, by - 1.6, 1.1, (1, 1, 1, 0.85))
    ctx.restore()


def bulb(ctx, x, y, angle, color, lit, scale=1.0):
    """Christmas bulb hanging from (x, y), pointing along angle."""
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(scale, scale)
    # socket
    ctx.rectangle(-3.4, -2, 6.8, 6.5)
    g = cairo.LinearGradient(-3.4, 0, 3.4, 0)
    g.add_color_stop_rgba(0, 0.25, 0.28, 0.25, 1)
    g.add_color_stop_rgba(0.5, 0.65, 0.68, 0.62, 1)
    g.add_color_stop_rgba(1, 0.2, 0.22, 0.2, 1)
    ctx.set_source(g)
    ctx.fill()
    # glass
    ctx.new_path()
    ctx.move_to(-3.6, 4)
    ctx.curve_to(-8, 9, -7, 18, 0, 21)
    ctx.curve_to(7, 18, 8, 9, 3.6, 4)
    ctx.close_path()
    body = mix(color, (1, 1, 1, 1), 0.15) if lit else mix(color, (0, 0, 0, 1), 0.45)
    gg = cairo.RadialGradient(-2, 9, 1, 0, 12, 11)
    gg.add_color_stop_rgba(0, *mix(body, (1, 1, 1, 1), 0.7 if lit else 0.25))
    gg.add_color_stop_rgba(0.55, *body)
    gg.add_color_stop_rgba(1, *mix(body, (0, 0, 0, 1), 0.35))
    ctx.set_source(gg)
    ctx.fill()
    ctx.new_path()
    ctx.move_to(-3.5, 8)
    ctx.curve_to(-4.5, 11, -4, 14, -2.6, 16)
    ctx.set_source_rgba(1, 1, 1, 0.75 if lit else 0.35)
    ctx.set_line_width(1.3)
    ctx.stroke()
    ctx.restore()


def anchor_frame(out):
    out[0, 0] = (10 / 255, 10 / 255, 10 / 255, 10 / 255)
    out[FH - 1, FW - 1] = (10 / 255, 10 / 255, 10 / 255, 10 / 255)
    return out


def frame_compose(layers, glow_layer=None, glow_radius=40, glow_strength=1.6):
    out = None
    for s in layers:
        a = to_array(s)
        out = a if out is None else over(a, out)
    if glow_layer is not None:
        out = over(out, glow(to_array(glow_layer), glow_radius, glow_strength))
    return anchor_frame(out)


def rrect(ctx, x, y, w, h, r):
    ctx.new_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    ctx.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
    ctx.close_path()


# Frame band rectangle (centre line of the band sits on the banner edge)
FX0, FY0 = EDGE, EDGE
FW0, FH0 = FW - 2 * EDGE, FH - 2 * EDGE
FRAD = 34


def perimeter_point(u, inset=0.0):
    """Point and outward normal at fraction u of the rounded band's centre line (clockwise from top-left)."""
    x, y, w, h = FX0 + inset, FY0 + inset, FW0 - 2 * inset, FH0 - 2 * inset
    r = max(1.0, FRAD - inset)
    straight = [w - 2 * r, h - 2 * r, w - 2 * r, h - 2 * r]
    arc = math.pi / 2 * r
    total = sum(straight) + 4 * arc
    d = (u % 1.0) * total
    corners = [(x + w - r, y + r, -math.pi / 2), (x + w - r, y + h - r, 0), (x + r, y + h - r, math.pi / 2), (x + r, y + r, math.pi)]
    starts = [(x + r, y, (1, 0)), (x + w, y + r, (0, 1)), (x + w - r, y + h, (-1, 0)), (x, y + h - r, (0, -1))]
    normals = [(0, -1), (1, 0), (0, 1), (-1, 0)]
    for i in range(4):
        if d <= straight[i]:
            sx, sy, (dx, dy) = starts[i]
            return sx + dx * d, sy + dy * d, normals[i]
        d -= straight[i]
        if d <= arc:
            cx, cy, a0 = corners[i]
            a = a0 + d / r
            return cx + math.cos(a) * r, cy + math.sin(a) * r, (math.cos(a), math.sin(a))
        d -= arc
    return x + r, y, (0, -1)


def band_stroke(ctx, inset, width, color_at, segments=900):
    ctx.set_line_width(width)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    prev = perimeter_point(0, inset)
    for i in range(1, segments + 1):
        u = i / segments
        p = perimeter_point(u, inset)
        ctx.new_path()
        ctx.move_to(prev[0], prev[1])
        ctx.line_to(p[0], p[1])
        ctx.set_source_rgba(*color_at(u))
        ctx.stroke()
        prev = p


def aurora(u, t, a=1.0):
    h = 0.42 + 0.2 * math.sin(TAU * (u + t)) + 0.08 * math.sin(TAU * (3 * u - 2 * t))
    return hsl(h, 0.85, 0.6, a)


# ================================================================ borders


def border_frostbite(t):
    base, deco, gl = surface(S, S), surface(S, S), surface(S, S)
    b, d, g = base[1], deco[1], gl[1]
    # faceted ice ring: alternating light/dark facets
    facets = 48
    for i in range(facets):
        a0 = -math.pi / 2 + i / facets * TAU
        a1 = a0 + TAU / facets
        shade = 0.72 + 0.18 * math.sin(i * 2.7) + 0.1 * (i % 2)
        for r0, r1, k in ((RING_IN, R * 1.02, 0.85), (R * 1.02, RING_OUT, 1.0)):
            b.new_path()
            b.move_to(*polar(r0, a0)); b.line_to(*polar(r1, a0 + (a1 - a0) * 0.15))
            b.line_to(*polar(r1, a1)); b.line_to(*polar(r0, a1 - (a1 - a0) * 0.15)); b.close_path()
            b.set_source_rgba(*hsl(0.55, 0.75, 0.55 + 0.3 * shade * k, 0.95))
            b.fill()
    b.set_line_width(1.4)
    for r_ in (RING_IN + 0.7, RING_OUT - 0.7):
        b.new_path(); b.arc(C, C, r_, 0, TAU); b.set_source_rgba(0.9, 0.98, 1, 0.9); b.stroke()
    # crystal shards around the ring, longest at the top
    rng = random.Random(7)
    for i in range(26):
        a = -math.pi / 2 + (i / 26) * TAU + rng.uniform(-0.05, 0.05)
        top = max(0.0, -math.sin(a))
        length = min(236 - RING_OUT, R * (0.035 + 0.06 * top + rng.uniform(0, 0.02)) * (1.6 if abs(math.cos(a) * math.sin(a)) > 0.3 else 1))
        wdt = 0.05 + 0.03 * top
        p0l, p0r = polar(RING_OUT - 4, a - wdt), polar(RING_OUT - 4, a + wdt)
        tip = polar(RING_OUT + length, a)
        mid = polar(RING_OUT + length * 0.4, a)
        for pts, shade in (((p0l, tip, mid), 0.9), ((mid, tip, p0r), 0.68)):
            d.new_path(); d.move_to(*pts[0]); d.line_to(*pts[1]); d.line_to(*pts[2]); d.close_path()
            d.set_source_rgba(*hsl(0.54, 0.7, shade, 0.95)); d.fill()
        d.new_path(); d.move_to(*p0l); d.line_to(*tip); d.line_to(*p0r)
        d.set_source_rgba(1, 1, 1, 0.7); d.set_line_width(1); d.stroke()
    # frost veins etched on the ring
    d.set_line_width(0.9)
    for i in range(36):
        a = i / 36 * TAU + 0.05
        d.new_path(); d.move_to(*polar(RING_IN + 3, a)); d.line_to(*polar((RING_IN + RING_OUT) / 2, a + 0.03))
        d.line_to(*polar(RING_OUT - 3, a - 0.01)); d.set_source_rgba(1, 1, 1, 0.45); d.stroke()
    # twinkles (animated)
    for i in range(14):
        a = -math.pi / 2 + i / 14 * TAU + 0.2
        ph = (t * 1 + i * 0.37) % 1
        tw = max(0.0, math.sin(ph * math.pi)) ** 3
        x, y = polar(RING_OUT + 6 + (i % 3) * 7, a)
        star(d, x, y, 3 + 7 * tw, (1, 1, 1, 0.3 + 0.7 * tw))
        star(g, x, y, 8 * tw + 2, (0.6, 0.9, 1, tw))
    # sweeping shine across the ring
    sa = -math.pi / 2 + t * TAU
    ring_stroke(g, R * 1.02, RING_OUT - RING_IN, lambda u: (0.6, 0.9, 1, 0.9), 60, a_from=(t % 1), a_to=(t % 1) + 0.1)
    d.set_line_width(3)
    d.new_path(); d.arc(C, C, R * 1.06, sa, sa + 0.45); d.set_source_rgba(1, 1, 1, 0.55); d.stroke()
    ring_stroke(g, R * 1.02, 18, lambda u: (0.45, 0.8, 1, 0.55), 120)
    return compose([base[0], deco[0]], gl[0], 30, 1.4)


def border_snowfall(t):
    base, deco, gl = surface(S, S), surface(S, S), surface(S, S)
    b, d, g = base[1], deco[1], gl[1]
    # soft winter-blue ring with snow texture speckles
    ring_band(b, RING_IN, RING_OUT, lambda u: mix(hexc("#3d6fb6"), hexc("#7fb3f0"), 0.5 + 0.5 * math.sin(u * TAU * 2)))
    rng = random.Random(11)
    for _ in range(260):
        a = rng.uniform(0, TAU)
        r_ = rng.uniform(RING_IN + 2, RING_OUT - 2)
        dot(b, *polar(r_, a), rng.uniform(0.6, 1.6), (1, 1, 1, rng.uniform(0.35, 0.9)))
    b.set_line_width(1.6)
    for r_ in (RING_IN + 0.8, RING_OUT - 0.8):
        b.new_path(); b.arc(C, C, r_, 0, TAU); b.set_source_rgba(0.85, 0.94, 1, 0.9); b.stroke()
    # snow cap piled on the top ~140 degrees, with lumps and shading
    d.new_path()
    a0, a1 = -math.pi / 2 - 1.25, -math.pi / 2 + 1.25
    steps = 90
    for i in range(steps + 1):
        a = a0 + (a1 - a0) * i / steps
        f = math.sin(i / steps * math.pi)
        lump = 2 * math.sin(i * 0.55) + 1.5 * math.sin(i * 1.3 + 1)
        r_ = R * 1.02 + (RING_OUT - R * 1.02 + 13) * f ** 0.6 + lump * f
        (d.move_to if i == 0 else d.line_to)(*polar(r_, a))
    for i in range(steps, -1, -1):
        a = a0 + (a1 - a0) * i / steps
        d.line_to(*polar(R * 1.02 - 9 * math.sin(i / steps * math.pi) ** 0.6, a))
    d.close_path()
    sg = cairo.RadialGradient(C, C - R * 1.25, 4, C, C - R * 0.9, R * 0.75)
    sg.add_color_stop_rgba(0, 1, 1, 1, 1)
    sg.add_color_stop_rgba(1, 0.8, 0.88, 0.98, 1)
    d.set_source(sg); d.fill_preserve()
    d.set_source_rgba(0.62, 0.74, 0.92, 0.8); d.set_line_width(1.2); d.stroke()
    # drips under the cap
    for k in range(9):
        a = a0 + 0.2 + k * (a1 - a0 - 0.4) / 8
        p = polar(R * 1.02 - 9 * math.sin((a - a0) / (a1 - a0) * math.pi) ** 0.6, a)
        dl = 6 + (k * 7) % 9
        d.new_path(); d.move_to(p[0] - 3, p[1]); d.curve_to(p[0] - 3, p[1] + dl, p[0] + 3, p[1] + dl, p[0] + 3, p[1])
        d.set_source_rgba(0.95, 0.98, 1, 1); d.fill()
    # sparkles on the snow
    for k in range(12):
        a = a0 + 0.1 + k * (a1 - a0 - 0.2) / 11
        tw = max(0.0, math.sin(((t + k * 0.29) % 1) * math.pi)) ** 4
        x, y = polar(RING_OUT + 2 + 8 * math.sin((k / 11) * math.pi), a)
        star(d, x, y, 2 + 5 * tw, (1, 1, 1, 0.4 + 0.6 * tw))
    # snowflake charm at the bottom
    cx_, cy_ = polar(RING_OUT + 6, math.pi / 2)
    dot(d, cx_, cy_, 13, (0.24, 0.44, 0.78, 1))
    d.set_line_width(2); d.new_path(); d.arc(cx_, cy_, 13, 0, TAU); d.set_source_rgba(0.85, 0.94, 1, 1); d.stroke()
    snowflake(d, cx_, cy_, 10, t * TAU / 6, (1, 1, 1, 1), 1.5)
    snowflake(g, cx_, cy_, 12, t * TAU / 6, (0.6, 0.85, 1, 1), 3)
    # falling snow around the ring (loops each cycle)
    rng = random.Random(5)
    for i in range(34):
        a = rng.uniform(0, TAU)
        r_ = rng.uniform(RING_OUT + 4, S * 0.49)
        x, y = polar(r_, a)
        y = (y + t * 90 + rng.uniform(0, 90)) % S
        if math.hypot(x - C, y - C) < RING_OUT + 2:
            continue
        sz = rng.uniform(2.5, 6.5)
        if sz > 5:
            snowflake(d, x, y, sz, t * 2 + i, (1, 1, 1, 0.9), 1.1)
        else:
            dot(d, x, y, sz * 0.4, (1, 1, 1, 0.85))
    ring_stroke(g, R * 1.02, 14, lambda u: (0.55, 0.78, 1, 0.5), 120)
    return compose([base[0], deco[0]], gl[0], 26, 1.3)


def border_holiday_lights(t):
    base, deco, gl = surface(S, S), surface(S, S), surface(S, S)
    b, d, g = base[1], deco[1], gl[1]
    # pine garland: dense needles in layers
    rng = random.Random(21)
    for layer, (shade, count) in enumerate(((0.16, 520), (0.24, 460), (0.33, 380))):
        for _ in range(count):
            a = rng.uniform(0, TAU)
            r_ = rng.uniform(RING_IN + 1, RING_OUT - 1)
            x, y = polar(r_, a)
            ang = a + math.pi / 2 + rng.uniform(-1.2, 1.2)
            ln = rng.uniform(5, 10)
            b.new_path(); b.move_to(x, y); b.line_to(x + math.cos(ang) * ln, y + math.sin(ang) * ln)
            b.set_source_rgba(*hsl(0.36 + rng.uniform(-0.03, 0.03), 0.55, shade + rng.uniform(-0.04, 0.05), 1))
            b.set_line_width(rng.uniform(1.1, 1.9)); b.stroke()
    # wire wrapping the garland
    b.set_line_width(1.5)
    b.new_path()
    for i in range(721):
        a = i / 720 * TAU
        r_ = R * 1.025 + math.sin(a * 14) * (RING_OUT - RING_IN) * 0.32
        (b.move_to if i == 0 else b.line_to)(*polar(r_, a))
    b.set_source_rgba(0.06, 0.12, 0.07, 1); b.stroke()
    # bulbs, chasing in groups of four colours
    palette = [hexc("#ff3b4e"), hexc("#ffcf3a"), hexc("#3bd46a"), hexc("#3ba0ff")]
    n = 28
    step = int(t * 4) % 4
    for i in range(n):
        a = -math.pi / 2 + i / n * TAU + 0.05
        r_ = R * 1.025 + math.sin(a * 14) * (RING_OUT - RING_IN) * 0.32
        x, y = polar(r_, a)
        col = palette[i % 4]
        lit = (i + step) % 4 != 0
        bulb(d, x, y, a - math.pi / 2, col, lit, 0.95)
        if lit:
            bx, by = polar(r_ + 12, a)
            dot(g, bx, by, 9, with_alpha(col, 0.9))
    # bow at the top, holly at the bottom
    bx, by = polar(RING_OUT + 4, -math.pi / 2)
    d.save(); d.translate(bx, by)
    for side in (-1, 1):
        d.new_path(); d.move_to(0, 0)
        d.curve_to(side * 10, -22, side * 34, -18, side * 26, 2); d.curve_to(side * 18, 10, side * 6, 6, 0, 0)
        gr = cairo.LinearGradient(0, -20, 0, 10)
        gr.add_color_stop_rgba(0, 1, 0.35, 0.4, 1); gr.add_color_stop_rgba(1, 0.65, 0.02, 0.1, 1)
        d.set_source(gr); d.fill_preserve(); d.set_source_rgba(0.4, 0, 0.05, 1); d.set_line_width(1); d.stroke()
        d.new_path(); d.move_to(side * 3, 2); d.curve_to(side * 8, 16, side * 12, 24, side * 18, 30)
        d.line_to(side * 10, 30); d.curve_to(side * 6, 22, side * 2, 12, 0, 4); d.close_path()
        d.set_source_rgba(0.82, 0.06, 0.16, 1); d.fill()
    radial_dot(d, 0, 0, 6.5, (1, 0.55, 0.6, 1), (0.6, 0.02, 0.1, 1))
    d.restore()
    hx, hy = polar(RING_OUT - 2, math.pi / 2)
    holly(d, hx, hy + 6, 0.95, math.pi, )
    return compose([base[0], deco[0]], gl[0], 22, 1.6)


def border_neon_pulse(t):
    base, deco, gl = surface(S, S), surface(S, S), surface(S, S)
    b, d, g = base[1], deco[1], gl[1]
    pink, cyan = hexc("#ff3fd8"), hexc("#35e8ff")
    beat = 0.55 + 0.45 * max(math.sin(t * TAU), math.sin(t * TAU * 2 + 1.2) * 0.6)
    tube_ring(b, R * 0.985, 7, cyan, t)
    tube_ring(b, R * 1.09, 6, pink, (t + 0.5) % 1)
    # HUD ticks between the tubes
    for i in range(72):
        a = i / 72 * TAU
        ln = 7 if i % 6 == 0 else 3.5
        b.new_path(); b.move_to(*polar(R * 1.035, a)); b.line_to(*polar(R * 1.035 + ln, a))
        b.set_source_rgba(1, 1, 1, 0.75 if i % 6 == 0 else 0.35); b.set_line_width(1.3 if i % 6 == 0 else 0.9); b.stroke()
    # tube mounting clips
    for i in range(8):
        a = i / 8 * TAU + TAU / 16
        for r_ in (R * 0.985, R * 1.09):
            x, y = polar(r_, a)
            d.save(); d.translate(x, y); d.rotate(a)
            rrect(d, -5, -2.4, 10, 4.8, 1.5); d.set_source_rgba(0.75, 0.78, 0.85, 1); d.fill()
            d.restore()
    # heartbeat pulse travelling round the outer tube
    for k in range(3):
        u = (t + k / 3) % 1
        a = -math.pi / 2 + u * TAU
        d.set_line_width(4)
        d.new_path(); d.arc(C, C, R * 1.09, a - 0.18, a); d.set_source_rgba(1, 0.85, 1, 0.95); d.stroke()
        dot(g, *polar(R * 1.09, a), 10, with_alpha(pink, 1))
    # corner "power" diamonds at the diagonals
    for i in range(4):
        a = -math.pi / 4 + i * math.pi / 2
        x, y = polar(R * 1.17, a)
        d.save(); d.translate(x, y); d.rotate(a + math.pi / 4)
        d.rectangle(-5, -5, 10, 10); d.set_source_rgba(*mix(cyan, (1, 1, 1, 1), 0.5)); d.fill()
        d.restore()
        dot(g, x, y, 8, with_alpha(cyan, beat))
    ring_stroke(g, R * 0.985, 14, lambda u: with_alpha(cyan, beat), 120)
    ring_stroke(g, R * 1.09, 12, lambda u: with_alpha(pink, beat), 120)
    return compose([base[0], deco[0]], gl[0], 30, 1.9)


def border_neon_orbit(t):
    base, deco, gl = surface(S, S), surface(S, S), surface(S, S)
    b, d, g = base[1], deco[1], gl[1]
    violet, lime, cyan = hexc("#9b5cff"), hexc("#b6ff3b"), hexc("#3be0ff")
    ring_stroke(b, R * 1.0, 8, lambda u: mix(violet, cyan, 0.5 + 0.5 * math.sin(u * TAU)))
    ring_stroke(b, R * 1.0, 2.6, lambda u: (1, 1, 1, 0.85))
    b.set_line_width(1)
    b.new_path(); b.arc(C, C, R * 1.08, 0, TAU); b.set_source_rgba(0.8, 0.75, 1, 0.35); b.stroke()
    # two tilted orbits with comets
    for k, (tilt, col, speed) in enumerate(((0.45, lime, 1), (-0.5, cyan, -1))):
        rx, ry = R * 1.1, R * 0.98
        def pt(u):
            a = u * TAU
            x, y = math.cos(a) * rx, math.sin(a) * ry
            return C + x * math.cos(tilt) - y * math.sin(tilt), C + x * math.sin(tilt) + y * math.cos(tilt)
        b.set_line_width(1.2); b.new_path()
        for i in range(181):
            (b.move_to if i == 0 else b.line_to)(*pt(i / 180))
        b.set_source_rgba(*with_alpha(col, 0.45)); b.stroke()
        head = (t * speed + k * 0.5) % 1
        for j in range(26):
            u = head - speed * j * 0.006
            x, y = pt(u)
            f = 1 - j / 26
            dot(d, x, y, 1 + 4.5 * f, with_alpha(mix(col, (1, 1, 1, 1), 0.4 * f), f))
        dot(g, *pt(head), 14, with_alpha(col, 1))
        dot(d, *pt(head), 3, (1, 1, 1, 1))
    # tiny planet with a ring at the top right
    px, py = polar(R * 1.13, -math.pi / 4)
    radial_dot(d, px, py, 13, (1, 0.8, 1, 1), (0.42, 0.18, 0.75, 1))
    d.save(); d.translate(px, py); d.rotate(-0.4); d.scale(1, 0.32)
    d.set_line_width(3); d.new_path(); d.arc(0, 0, 21, 0, TAU); d.set_source_rgba(0.85, 0.75, 1, 0.9); d.stroke()
    d.restore()
    # star dust
    rng = random.Random(31)
    for i in range(30):
        a = rng.uniform(0, TAU)
        x, y = polar(rng.uniform(R * 1.12, S * 0.48), a)
        tw = max(0.0, math.sin(((t + rng.random()) % 1) * math.pi)) ** 3
        star(d, x, y, 1.5 + 3.5 * tw, (1, 1, 1, 0.25 + 0.75 * tw))
    ring_stroke(g, R, 16, lambda u: with_alpha(mix(violet, cyan, 0.5 + 0.5 * math.sin(u * TAU + t * TAU)), 0.8), 120)
    return compose([base[0], deco[0]], gl[0], 28, 1.7)


def border_aurora(t):
    base, deco, gl = surface(S, S), surface(S, S), surface(S, S)
    b, d, g = base[1], deco[1], gl[1]
    # dark night ring for contrast
    ring_band(b, RING_IN, RING_OUT, lambda u: (0.04, 0.07, 0.16, 0.92))
    # three flowing aurora ribbons
    for k in range(3):
        for i in range(360):
            u = i / 360
            a = -math.pi / 2 + u * TAU
            wv = math.sin(TAU * (u * 8 + t + k * 0.33))
            r_mid = R * (1.025 + 0.018 * wv)
            thick = 3 + 4 * (0.5 + 0.5 * math.sin(TAU * (u * 5 - t + k)))
            b.set_line_width(thick)
            b.new_path(); b.arc(C, C, r_mid, a, a + TAU / 340)
            b.set_source_rgba(*aurora(u + k * 0.15, t, 0.55 + 0.15 * k)); b.stroke()
    # stars on the night ring
    rng = random.Random(41)
    for i in range(70):
        a = rng.uniform(0, TAU)
        x, y = polar(rng.uniform(RING_IN + 3, RING_OUT - 3), a)
        tw = max(0.0, math.sin(((t * 2 + rng.random()) % 1) * math.pi))
        dot(b, x, y, rng.uniform(0.5, 1.3), (1, 1, 1, 0.3 + 0.6 * tw))
    b.set_line_width(1.5)
    for r_ in (RING_IN + 0.8, RING_OUT - 0.8):
        ring_stroke(b, r_, 1.6, lambda u: aurora(u, t, 0.95))
    # crescent moon topper (top right) and north star (top left)
    mx, my = polar(RING_OUT + 2, -math.pi / 2 + 0.55)
    d.new_path(); d.arc(mx, my, 17, 0, TAU); d.new_sub_path(); d.arc_negative(mx + 7, my - 5, 15, TAU, 0)
    d.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
    mg = cairo.LinearGradient(mx - 17, my, mx + 17, my)
    mg.add_color_stop_rgba(0, 1, 0.97, 0.8, 1); mg.add_color_stop_rgba(1, 0.95, 0.85, 0.55, 1)
    d.set_source(mg); d.fill()
    d.set_fill_rule(cairo.FILL_RULE_WINDING)
    dot(g, mx - 6, my + 3, 16, (1, 0.95, 0.7, 0.7))
    sx, sy = polar(RING_OUT + 6, -math.pi / 2 - 0.6)
    tw = 0.6 + 0.4 * math.sin(t * TAU)
    star(d, sx, sy, 11 * tw + 3, (1, 1, 1, 1), 4, 0.22)
    star(g, sx, sy, 14, (0.6, 1, 0.85, tw))
    ring_stroke(g, R * 1.025, 18, lambda u: aurora(u, t, 0.8), 120)
    return compose([base[0], deco[0]], gl[0], 32, 1.6)


# ================================================================ frames


def frame_frosted_edges(t):
    base, deco, gl = surface(FW, FH), surface(FW, FH), surface(FW, FH)
    b, d, g = base[1], deco[1], gl[1]
    band_stroke(b, 0, BAND * 2, lambda u: mix(hexc("#9fd4ff", 0.85), hexc("#e8f7ff", 0.95), 0.5 + 0.5 * math.sin(u * TAU * 6)))
    band_stroke(b, -BAND + 2, 2.5, lambda u: (1, 1, 1, 0.95))
    band_stroke(b, BAND - 2, 2.5, lambda u: (0.75, 0.9, 1, 0.95))
    # frost crystals etched in the band
    rng = random.Random(3)
    for i in range(120):
        u = i / 120 + rng.uniform(-0.002, 0.002)
        x, y, n = perimeter_point(u)
        snowflake(b, x + n[0] * rng.uniform(-10, 10), y + n[1] * rng.uniform(-10, 10), rng.uniform(4, 9), rng.random(), (1, 1, 1, 0.6), 1)
    # icicles hanging inward from the top edge
    for i in range(70):
        x = FX0 + 60 + i * (FW0 - 120) / 69
        ln = 14 + 40 * abs(math.sin(i * 1.7)) * (0.5 + 0.5 * math.sin(i * 0.37))
        y0 = FY0 + BAND - 4
        wd = 4 + ln * 0.08
        d.new_path(); d.move_to(x - wd, y0); d.curve_to(x - wd * 0.6, y0 + ln * 0.6, x - 1, y0 + ln * 0.9, x, y0 + ln)
        d.curve_to(x + 1, y0 + ln * 0.9, x + wd * 0.6, y0 + ln * 0.6, x + wd, y0); d.close_path()
        ig = cairo.LinearGradient(x - wd, 0, x + wd, 0)
        ig.add_color_stop_rgba(0, 0.6, 0.82, 1, 0.9); ig.add_color_stop_rgba(0.4, 1, 1, 1, 0.98); ig.add_color_stop_rgba(1, 0.55, 0.78, 0.98, 0.9)
        d.set_source(ig); d.fill()
        # drip of light running down the icicle
        ph = (t + i * 0.137) % 1
        if ph < 0.5:
            dot(d, x, y0 + ln * ph * 2, 1.6, (1, 1, 1, 0.9))
    # frost growth in the four corners
    for cx_, cy_, base_a in ((FX0, FY0, 0.785), (FX0 + FW0, FY0, 2.356), (FX0 + FW0, FY0 + FH0, -2.356), (FX0, FY0 + FH0, -0.785)):
        rng2 = random.Random(int(cx_ + cy_))
        d.set_source_rgba(0.92, 0.98, 1, 0.9)
        def branch(x, y, ang, ln, depth):
            if depth == 0 or ln < 3:
                return
            x2, y2 = x + math.cos(ang) * ln, y + math.sin(ang) * ln
            d.set_line_width(max(0.8, depth * 0.7)); d.new_path(); d.move_to(x, y); d.line_to(x2, y2); d.stroke()
            for side in (-1, 1):
                branch(x + (x2 - x) * 0.5, y + (y2 - y) * 0.5, ang + side * rng2.uniform(0.6, 0.95), ln * 0.5, depth - 1)
            branch(x2, y2, ang + rng2.uniform(-0.25, 0.25), ln * 0.7, depth - 1)
        for k in range(5):
            branch(cx_, cy_, base_a + (k - 2) * 0.28, 52, 5)
    # glints sliding along the band
    for k in range(3):
        u = (t + k / 3) % 1
        x, y, _ = perimeter_point(u)
        star(d, x, y, 12, (1, 1, 1, 1), 4, 0.2)
        dot(g, x, y, 22, (0.6, 0.88, 1, 1))
    band_stroke(g, 0, BAND * 2, lambda u: (0.55, 0.82, 1, 0.5), 300)
    return frame_compose([base[0], deco[0]], gl[0], 44, 1.4)


def frame_snowy_night(t):
    base, deco, gl = surface(FW, FH), surface(FW, FH), surface(FW, FH)
    b, d, g = base[1], deco[1], gl[1]
    band_stroke(b, 0, BAND * 2, lambda u: mix(hexc("#0b1430", 0.95), hexc("#1d3270", 0.95), 0.5 + 0.5 * math.sin(u * TAU * 3)))
    rng = random.Random(9)
    for i in range(300):
        x, y, n = perimeter_point(rng.random())
        off = rng.uniform(-BAND + 3, BAND - 3)
        tw = max(0.0, math.sin(((t + rng.random()) % 1) * math.pi))
        dot(b, x + n[0] * off, y + n[1] * off, rng.uniform(0.5, 1.4), (1, 1, 1, 0.3 + 0.6 * tw))
    band_stroke(b, -BAND + 1.5, 2, lambda u: (0.7, 0.82, 1, 0.9))
    band_stroke(b, BAND - 1.5, 2, lambda u: (0.45, 0.6, 0.95, 0.9))
    # snow drifts on top and bottom edges
    for top in (True, False):
        y_edge = FY0 - 2 if top else FY0 + FH0 - BAND + 4
        d.new_path()
        d.move_to(FX0 + FRAD, y_edge + (14 if top else 0))
        for i in range(301):
            x = FX0 + FRAD + i * (FW0 - 2 * FRAD) / 300
            hump = 9 + 6 * math.sin(i * 0.21) + 4 * math.sin(i * 0.57 + 2) + 3 * math.sin(i * 1.3)
            env = min(1.0, i / 12, (300 - i) / 12)
            d.line_to(x, y_edge - hump * env * (1.15 if top else 0.55))
        d.line_to(FX0 + FW0 - FRAD, y_edge + (14 if top else 0))
        d.line_to(FX0 + FW0 - FRAD, y_edge + 18); d.line_to(FX0 + FRAD, y_edge + 18); d.close_path()
        sg = cairo.LinearGradient(0, y_edge - 20, 0, y_edge + 18)
        sg.add_color_stop_rgba(0, 1, 1, 1, 1); sg.add_color_stop_rgba(1, 0.78, 0.86, 1, 1)
        d.set_source(sg); d.fill()
    # pine trees in the bottom corners
    for cx_, flip in ((FX0 + 70, 1), (FX0 + FW0 - 70, -1)):
        for k, (dx, hgt) in enumerate(((0, 120), (flip * 46, 84), (flip * -38, 70))):
            x0, y0 = cx_ + dx, FY0 + FH0 + 6
            d.new_path()
            for tier in range(4):
                w = hgt * (0.42 - tier * 0.08)
                yt = y0 - hgt * (0.25 + tier * 0.22)
                yb = y0 - hgt * (tier * 0.22)
                d.move_to(x0, yt - hgt * 0.12); d.line_to(x0 + w, yb); d.line_to(x0 - w, yb); d.close_path()
            tg = cairo.LinearGradient(x0 - hgt * 0.4, 0, x0 + hgt * 0.4, 0)
            tg.add_color_stop_rgba(0, 0.05, 0.22, 0.16, 1); tg.add_color_stop_rgba(1, 0.12, 0.4, 0.28, 1)
            d.set_source(tg); d.fill()
            for tier in range(4):  # snow on each tier
                w = hgt * (0.42 - tier * 0.08)
                yb = y0 - hgt * (tier * 0.22)
                d.new_path(); d.move_to(x0 - w, yb); d.curve_to(x0 - w * 0.3, yb - 7, x0 + w * 0.3, yb - 3, x0 + w, yb)
                d.curve_to(x0 + w * 0.3, yb + 2, x0 - w * 0.3, yb + 3, x0 - w, yb)
                d.set_source_rgba(1, 1, 1, 0.95); d.fill()
            if k == 0:
                star(d, x0, y0 - hgt * 1.02, 9, (1, 0.9, 0.5, 1), 5, 0.45)
                dot(g, x0, y0 - hgt * 1.02, 16, (1, 0.85, 0.4, 0.6 + 0.4 * math.sin(t * TAU)))
    # falling snow just inside the edges
    rng = random.Random(77)
    for i in range(140):
        side = i % 4
        if side < 2:
            x = rng.uniform(FX0, FX0 + FW0)
            y = (rng.uniform(0, FH) + t * FH) % FH
            if not (y < FY0 + 90 or y > FY0 + FH0 - 70):
                if not (x < FX0 + 120 or x > FX0 + FW0 - 120):
                    continue
        else:
            x = rng.uniform(FX0 - 20, FX0 + 120) if side == 2 else rng.uniform(FX0 + FW0 - 120, FX0 + FW0 + 20)
            y = (rng.uniform(0, FH) + t * FH) % FH
        sz = rng.uniform(2, 7)
        if sz > 5.5:
            snowflake(d, x, y, sz, t * 3 + i, (1, 1, 1, 0.9), 1.1)
        else:
            dot(d, x, y, sz * 0.38, (1, 1, 1, 0.85))
    band_stroke(g, 0, BAND, lambda u: (0.35, 0.5, 1, 0.35), 300)
    return frame_compose([base[0], deco[0]], gl[0], 40, 1.3)


def frame_string_lights(t):
    base, deco, gl = surface(FW, FH), surface(FW, FH), surface(FW, FH)
    b, d, g = base[1], deco[1], gl[1]
    # garland band all the way round
    rng = random.Random(13)
    for shade, count in ((0.15, 5200), (0.24, 4400), (0.34, 3200)):
        for _ in range(count):
            x, y, n = perimeter_point(rng.random())
            off = rng.uniform(-BAND + 4, BAND - 4)
            x, y = x + n[0] * off, y + n[1] * off
            ang = rng.uniform(0, TAU)
            ln = rng.uniform(6, 12)
            b.new_path(); b.move_to(x, y); b.line_to(x + math.cos(ang) * ln, y + math.sin(ang) * ln)
            b.set_source_rgba(*hsl(0.36 + rng.uniform(-0.03, 0.03), 0.55, shade + rng.uniform(-0.04, 0.05), 1))
            b.set_line_width(rng.uniform(1.2, 2.0)); b.stroke()
    # swagged light strings along top and bottom
    palette = [hexc("#ff3b4e"), hexc("#ffcf3a"), hexc("#3bd46a"), hexc("#3ba0ff"), hexc("#ff7ad9")]
    step = int(t * 5) % 5
    idx = 0
    for top in (True, False):
        y0 = FY0 + (6 if top else FH0 - 6)
        swags = 9
        span = (FW0 - 120) / swags
        for s_ in range(swags):
            xa = FX0 + 60 + s_ * span
            sag = 34 if top else -30
            d.set_line_width(2); d.new_path(); d.move_to(xa, y0)
            d.curve_to(xa + span * 0.3, y0 + sag * 1.3, xa + span * 0.7, y0 + sag * 1.3, xa + span, y0)
            d.set_source_rgba(0.08, 0.1, 0.08, 1); d.stroke()
            for k in range(5):
                u = (k + 0.5) / 5
                x = xa + span * u
                y = y0 + sag * 1.3 * 3 * u * (1 - u) * 0.75 * 4 / 3
                col = palette[idx % 5]
                lit = (idx + step) % 5 != 0
                bulb(d, x, y, 0 if top else math.pi, col, lit, 1.25)
                if lit:
                    dot(g, x, y + (14 if top else -14), 15, with_alpha(col, 0.95))
                idx += 1
    # holly clusters in the corners
    for cx_, cy_, ang in ((FX0 + 8, FY0 + 8, 2.4), (FX0 + FW0 - 8, FY0 + 8, -2.4), (FX0 + FW0 - 8, FY0 + FH0 - 8, -0.75), (FX0 + 8, FY0 + FH0 - 8, 0.75)):
        holly(d, cx_, cy_, 1.6, ang)
    return frame_compose([base[0], deco[0]], gl[0], 34, 1.7)


def frame_neon_outline(t):
    base, deco, gl = surface(FW, FH), surface(FW, FH), surface(FW, FH)
    b, d, g = base[1], deco[1], gl[1]
    pink, cyan = hexc("#ff3fd8"), hexc("#35e8ff")
    flick = 1.0 if (int(t * FRAMES) % 11) not in (3, 4) else 0.35
    for inset, col, w in ((-13, pink, 9), (13, cyan, 10)):
        band_stroke(b, inset, w + 4, lambda u, c=col: mix(c, (0, 0, 0, 1), 0.55), 400)
        band_stroke(b, inset, w, lambda u, c=col, i=inset: with_alpha(c, flick if (i < 0 and 0.6 < u < 0.68) else 1), 400)
        band_stroke(b, inset, w * 0.35, lambda u, c=col: mix(c, (1, 1, 1, 1), 0.78), 400)
        band_stroke(g, inset, w * 2, lambda u, c=col, i=inset: with_alpha(c, flick if (i < 0 and 0.6 < u < 0.68) else 1), 300)
    # mounting clips
    for i in range(24):
        u = i / 24 + 1 / 48
        for inset in (-13, 13):
            x, y, n = perimeter_point(u, inset)
            d.save(); d.translate(x, y); d.rotate(math.atan2(n[1], n[0]))
            rrect(d, -4, -7, 8, 14, 2); d.set_source_rgba(0.7, 0.73, 0.8, 1); d.fill()
            d.restore()
    # corner brackets with a glowing diamond
    for (cx_, cy_), (sx, sy) in zip(((FX0, FY0), (FX0 + FW0, FY0), (FX0 + FW0, FY0 + FH0), (FX0, FY0 + FH0)), ((1, 1), (-1, 1), (-1, -1), (1, -1))):
        d.set_line_width(4); d.new_path()
        d.move_to(cx_ + sx * 30, cy_ + sy * 110); d.line_to(cx_ + sx * 30, cy_ + sy * 30); d.line_to(cx_ + sx * 110, cy_ + sy * 30)
        d.set_source_rgba(1, 1, 1, 0.9); d.stroke()
        d.save(); d.translate(cx_ + sx * 46, cy_ + sy * 46); d.rotate(math.pi / 4)
        d.rectangle(-6, -6, 12, 12); d.set_source_rgba(1, 1, 1, 1); d.fill(); d.restore()
        dot(g, cx_ + sx * 46, cy_ + sy * 46, 16, with_alpha(cyan, 0.6 + 0.4 * math.sin(t * TAU * 2)))
    # light pulse racing round the inner tube
    for k in range(2):
        u = (t + k / 2) % 1
        for j in range(18):
            x, y, _ = perimeter_point(u - j * 0.0018, 13)
            dot(d, x, y, 5 * (1 - j / 18) + 1, (1, 1, 1, 1 - j / 18))
        dot(g, *perimeter_point(u, 13)[:2], 26, with_alpha(cyan, 1))
    return frame_compose([base[0], deco[0]], gl[0], 40, 1.9)


def frame_neon_circuit(t):
    base, deco, gl = surface(FW, FH), surface(FW, FH), surface(FW, FH)
    b, d, g = base[1], deco[1], gl[1]
    green, cyan = hexc("#3bff9e"), hexc("#35c8ff")
    band_stroke(b, 0, BAND * 2, lambda u: (0.02, 0.09, 0.08, 0.92), 300)
    band_stroke(b, -BAND + 1.5, 2.2, lambda u: mix(green, cyan, 0.5 + 0.5 * math.sin(u * TAU * 2)), 400)
    band_stroke(b, BAND - 1.5, 2.2, lambda u: mix(cyan, green, 0.5 + 0.5 * math.sin(u * TAU * 2)), 400)
    # traces: from the band inward, with right-angle bends and pads
    rng = random.Random(17)
    traces = []
    for i in range(54):
        u = i / 54 + rng.uniform(-0.004, 0.004)
        x, y, n = perimeter_point(u, BAND - 4)
        tx, ty = -n[1], n[0]
        pts = [(x, y)]
        l1 = rng.uniform(14, 40)
        pts.append((pts[-1][0] - n[0] * l1, pts[-1][1] - n[1] * l1))
        turn = rng.choice((-1, 1)) * rng.uniform(16, 50)
        pts.append((pts[-1][0] + tx * turn, pts[-1][1] + ty * turn))
        l2 = rng.uniform(6, 24)
        pts.append((pts[-1][0] - n[0] * l2, pts[-1][1] - n[1] * l2))
        traces.append(pts)
        col = green if i % 2 else cyan
        b.set_line_width(2.2); b.new_path(); b.move_to(*pts[0])
        for p in pts[1:]:
            b.line_to(*p)
        b.set_source_rgba(*with_alpha(col, 0.85)); b.stroke()
        dot(b, *pts[-1], 4.2, with_alpha(col, 1)); dot(b, *pts[-1], 2, (0.02, 0.09, 0.08, 1))
    # chips in the corners and in the middle of each long side
    for cx_, cy_ in ((FX0 + 90, FY0 + 80), (FX0 + FW0 - 90, FY0 + 80), (FX0 + 90, FY0 + FH0 - 80), (FX0 + FW0 - 90, FY0 + FH0 - 80)):
        rrect(d, cx_ - 34, cy_ - 24, 68, 48, 5)
        cg = cairo.LinearGradient(0, cy_ - 24, 0, cy_ + 24)
        cg.add_color_stop_rgba(0, 0.16, 0.2, 0.22, 1); cg.add_color_stop_rgba(1, 0.06, 0.08, 0.09, 1)
        d.set_source(cg); d.fill_preserve(); d.set_source_rgba(*with_alpha(green, 0.9)); d.set_line_width(1.6); d.stroke()
        for k in range(6):
            for sgn in (-1, 1):
                d.rectangle(cx_ - 26 + k * 10, cy_ + sgn * 24 - (3 if sgn < 0 else 0), 4, 3)
        d.set_source_rgba(0.75, 0.8, 0.82, 1); d.fill()
        led = 0.5 + 0.5 * math.sin(t * TAU * 2 + cx_)
        dot(d, cx_ + 20, cy_ - 10, 3, with_alpha(green, 0.4 + 0.6 * led))
        dot(g, cx_ + 20, cy_ - 10, 10, with_alpha(green, led))
    # data packets running along traces
    for i, pts in enumerate(traces):
        segs = list(zip(pts[:-1], pts[1:]))
        lens = [math.dist(a, b_) for a, b_ in segs]
        total = sum(lens)
        f = ((t * 1.0 + i * 0.173) % 1) * total
        for (p0, p1), ln in zip(segs, lens):
            if f <= ln:
                x = p0[0] + (p1[0] - p0[0]) * f / ln
                y = p0[1] + (p1[1] - p0[1]) * f / ln
                dot(d, x, y, 2.8, (1, 1, 1, 1))
                dot(g, x, y, 10, with_alpha(green if i % 2 else cyan, 1))
                break
            f -= ln
    band_stroke(g, 0, 6, lambda u: with_alpha(mix(green, cyan, 0.5 + 0.5 * math.sin(TAU * (u * 2 - t))), 0.8), 300)
    return frame_compose([base[0], deco[0]], gl[0], 36, 1.7)


def frame_aurora_glow(t):
    base, deco, gl = surface(FW, FH), surface(FW, FH), surface(FW, FH)
    b, d, g = base[1], deco[1], gl[1]
    band_stroke(b, 0, BAND * 2, lambda u: (0.03, 0.06, 0.15, 0.92), 300)
    # ribbon waves riding the band
    for k in range(3):
        for i in range(900):
            u = i / 900
            x, y, n = perimeter_point(u)
            wv = math.sin(TAU * (u * 9 + t + k * 0.33))
            off = wv * (BAND - 9)
            p2 = perimeter_point(u + 1 / 900)
            off2 = math.sin(TAU * ((u + 1 / 900) * 9 + t + k * 0.33)) * (BAND - 9)
            b.set_line_width(3 + 4 * (0.5 + 0.5 * math.sin(TAU * (u * 13 - t + k))))
            b.new_path(); b.move_to(x + n[0] * off, y + n[1] * off); b.line_to(p2[0] + p2[2][0] * off2, p2[1] + p2[2][1] * off2)
            b.set_source_rgba(*aurora(u * 2 + k * 0.15, t, 0.55 + 0.15 * k)); b.stroke()
    band_stroke(b, -BAND + 1.2, 2, lambda u: aurora(u * 2, t, 0.95), 500)
    band_stroke(b, BAND - 1.2, 2, lambda u: aurora(u * 2 + 0.3, t, 0.95), 500)
    # curtains of aurora light hanging from the top edge
    for i in range(110):
        x = FX0 + 40 + i * (FW0 - 80) / 109
        u = i / 109
        ln = 30 + 26 * (0.5 + 0.5 * math.sin(TAU * (u * 3 + t)))
        y0 = FY0 + BAND
        gr = cairo.LinearGradient(0, y0, 0, y0 + ln)
        c = aurora(u * 2, t, 0.16)
        gr.add_color_stop_rgba(0, *c); gr.add_color_stop_rgba(1, *with_alpha(c, 0))
        d.rectangle(x - 13, y0, 26, ln); d.set_source(gr); d.fill()
    # stars + a shooting star crossing the top band
    rng = random.Random(23)
    for i in range(160):
        x, y, n = perimeter_point(rng.random())
        off = rng.uniform(-BAND + 3, BAND - 3)
        tw = max(0.0, math.sin(((t * 2 + rng.random()) % 1) * math.pi))
        dot(d, x + n[0] * off, y + n[1] * off, rng.uniform(0.6, 1.5), (1, 1, 1, 0.3 + 0.7 * tw))
    sx = FX0 + (t * 1.4 % 1) * FW0
    sy = FY0 - 6
    for j in range(30):
        dot(d, sx - j * 6, sy - j * 0.6, 3 * (1 - j / 30) + 0.4, (1, 1, 1, 1 - j / 30))
    dot(g, sx, sy, 16, (0.7, 1, 0.9, 1))
    band_stroke(g, 0, BAND * 1.4, lambda u: aurora(u * 2, t, 0.75), 300)
    return frame_compose([base[0], deco[0]], gl[0], 46, 1.5)


DESIGNS = {
    "border-frostbite": border_frostbite,
    "border-snowfall": border_snowfall,
    "border-holiday-lights": border_holiday_lights,
    "border-neon-pulse": border_neon_pulse,
    "border-neon-orbit": border_neon_orbit,
    "border-aurora": border_aurora,
    "frame-frosted-edges": frame_frosted_edges,
    "frame-snowy-night": frame_snowy_night,
    "frame-string-lights": frame_string_lights,
    "frame-neon-outline": frame_neon_outline,
    "frame-neon-circuit": frame_neon_circuit,
    "frame-aurora-glow": frame_aurora_glow,
}

if __name__ == "__main__":
    only = sys.argv[2:] or list(DESIGNS)
    for name in only:
        save(name, DESIGNS[name])
