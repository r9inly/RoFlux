"""RoFlux winter + neon cosmetics drop: 6 avatar borders and 6 profile frames.

Borders: 512x512, drawn at 124% of the avatar, so the avatar circle has a
radius of ~206px around the centre; decorations stay outside it.
Frames: 1536x512 (3:1) with a thin transparent margin, stretched over the
profile banner; decoration hugs the edges and the middle stays clear.

Each design is rendered as a static .webp and a looping animated .webp.
"""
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

FRAMES = 24
DURATION = 70  # ms per frame, ~1.7s loop
TAU = math.tau

B = 512
BC = B / 2
AVATAR_R = B / 1.24 / 2  # ~206

FW, FH = 1536, 512
FM = 16  # transparent margin


# ---------------------------------------------------------------- helpers


def hsl(h, s, l, a=1.0):
    """h in [0,1); returns cairo rgba tuple."""
    import colorsys

    r, g, b = colorsys.hls_to_rgb(h % 1.0, l, s)
    return (r, g, b, a)


def hexc(h, a=1.0):
    h = h.lstrip("#")
    return (int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255, a)


def surface(w, h):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
    return s, cairo.Context(s)


def to_array(s):
    """Premultiplied BGRA uint8 -> premultiplied RGBA float32 [0,1]."""
    s.flush()
    buf = np.frombuffer(s.get_data(), np.uint8).reshape(s.get_height(), s.get_stride() // 4, 4)
    buf = buf[:, : s.get_width(), :].astype(np.float32) / 255.0
    return buf[..., [2, 1, 0, 3]].copy()


def glow(arr, radius, strength):
    """Soft glow from a premultiplied RGBA layer, blurred at quarter size."""
    h, w = arr.shape[:2]
    small = cv2.resize(arr, (max(1, w // 4), max(1, h // 4)), interpolation=cv2.INTER_AREA)
    k = max(3, int(radius / 4) * 2 + 1)
    small = cv2.GaussianBlur(small, (k, k), 0)
    big = cv2.resize(small, (w, h), interpolation=cv2.INTER_LINEAR)
    return np.clip(big * strength, 0, 1)


def over(top, bottom):
    return top + bottom * (1 - top[..., 3:4])


def finish(shape, glow_radius=36, glow_strength=1.6, clear_circle=None):
    out = over(shape, glow(shape, glow_radius, glow_strength))
    if clear_circle is not None:
        # Keep the avatar fully visible: fade anything inside the avatar circle
        cx, cy, r = clear_circle
        h, w = out.shape[:2]
        yy, xx = np.mgrid[0:h, 0:w]
        d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
        keep = np.clip((d - (r - 10)) / 10, 0, 1)[..., None]
        out = out * keep
    return out


def to_image(arr):
    a = np.clip(arr[..., 3:4], 1e-6, 1)
    rgb = np.where(arr[..., 3:4] > 0, arr[..., :3] / a, 0)
    straight = np.concatenate([np.clip(rgb, 0, 1), np.clip(arr[..., 3:4], 0, 1)], axis=-1)
    return Image.fromarray((straight * 255 + 0.5).astype(np.uint8), "RGBA")


def save(name, render, static_t=0.0):
    still = to_image(render(static_t))
    still.save(OUT / f"{name}.webp", quality=92, method=6)
    frames = [to_image(render(i / FRAMES)) for i in range(FRAMES)]
    frames[0].save(
        OUT / f"{name}-animated.webp",
        save_all=True,
        append_images=frames[1:],
        duration=DURATION,
        loop=0,
        quality=72,
        method=6,
    )
    print("saved", name)


def snowflake(ctx, x, y, r, rot=0.0, width=2.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.set_line_width(width)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    for i in range(6):
        ctx.save()
        ctx.rotate(i * TAU / 6)
        ctx.move_to(0, 0)
        ctx.line_to(0, -r)
        for f in (0.45, 0.72):
            ctx.move_to(0, -r * f)
            ctx.line_to(r * 0.28, -r * (f + 0.2))
            ctx.move_to(0, -r * f)
            ctx.line_to(-r * 0.28, -r * (f + 0.2))
        ctx.restore()
    ctx.stroke()
    ctx.restore()


def gradient_ring(ctx, cx, cy, r, width, color_at, segments=180):
    ctx.set_line_width(width)
    ctx.set_line_cap(cairo.LINE_CAP_BUTT)
    for i in range(segments):
        a0 = i / segments * TAU
        a1 = (i + 1.05) / segments * TAU
        ctx.set_source_rgba(*color_at(i / segments))
        ctx.arc(cx, cy, r, a0, a1)
        ctx.stroke()


def rounded_rect(ctx, x, y, w, h, r):
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -TAU / 4, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, TAU / 4)
    ctx.arc(x + r, y + h - r, r, TAU / 4, TAU / 2)
    ctx.arc(x + r, y + r, r, TAU / 2, TAU * 3 / 4)
    ctx.close_path()


def rect_point(t, x, y, w, h):
    """Point at fraction t along a rectangle's perimeter (clockwise from top-left)."""
    per = 2 * (w + h)
    d = (t % 1) * per
    if d < w:
        return x + d, y
    d -= w
    if d < h:
        return x + w, y + d
    d -= h
    if d < w:
        return x + w - d, y + h
    d -= w
    return x, y + h - d


def gradient_rect_stroke(ctx, x, y, w, h, width, color_at, segments=400):
    ctx.set_line_width(width)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    for i in range(segments):
        p0 = rect_point(i / segments, x, y, w, h)
        p1 = rect_point((i + 1) / segments, x, y, w, h)
        ctx.set_source_rgba(*color_at(i / segments))
        ctx.move_to(*p0)
        ctx.line_to(*p1)
        ctx.stroke()


# ---------------------------------------------------------------- borders

RING_R = AVATAR_R + 8


def border_frostbite(t):
    s, ctx = surface(B, B)
    gradient_ring(
        ctx, BC, BC, RING_R, 12,
        lambda u: hsl(0.55 + 0.03 * math.sin(u * TAU * 2), 0.85, 0.78 + 0.12 * math.sin((u + t) * TAU * 3)),
    )
    ctx.set_source_rgba(1, 1, 1, 0.9)
    ctx.set_line_width(2)
    ctx.arc(BC, BC, RING_R + 9, 0, TAU)
    ctx.stroke()
    for i in range(8):
        a = i / 8 * TAU + TAU / 16
        twinkle = 0.78 + 0.22 * math.sin((t + i / 8) * TAU)
        x = BC + math.cos(a) * (RING_R + 22)
        y = BC + math.sin(a) * (RING_R + 22)
        ctx.set_source_rgba(0.85, 0.95, 1, twinkle)
        snowflake(ctx, x, y, 15 if i % 2 else 11, rot=t * TAU / 6, width=2.4)
    # moving glint
    ga = t * TAU
    ctx.set_source_rgba(1, 1, 1, 0.95)
    ctx.set_line_width(6)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.arc(BC, BC, RING_R, ga, ga + 0.18)
    ctx.stroke()
    return finish(to_array(s), 30, 1.4, (BC, BC, AVATAR_R - 4))


def border_snowfall(t):
    s, ctx = surface(B, B)
    ctx.set_source_rgba(0.93, 0.97, 1, 0.95)
    ctx.set_line_width(10)
    ctx.arc(BC, BC, RING_R, 0, TAU)
    ctx.stroke()
    # snow cap resting on top of the ring
    ctx.set_source_rgba(1, 1, 1, 1)
    for i in range(9):
        a = -TAU / 4 + (i - 4) * 0.13
        x = BC + math.cos(a) * (RING_R + 6)
        y = BC + math.sin(a) * (RING_R + 6)
        ctx.arc(x, y, 14 - abs(i - 4) * 1.6, 0, TAU)
        ctx.fill()
    rng = random.Random(7)
    flakes = [(rng.uniform(0, TAU), rng.uniform(RING_R + 14, BC - 6), rng.uniform(2, 4.5), rng.random()) for _ in range(46)]
    for a, rad, size, phase in flakes:
        x = BC + math.cos(a) * rad
        y0 = BC + math.sin(a) * rad
        y = y0 + ((t + phase) % 1) * 40 - 20
        d = math.hypot(x - BC, y - BC)
        if d < RING_R + 10 or d > BC - 2:
            continue
        ctx.set_source_rgba(1, 1, 1, 0.9)
        ctx.arc(x, y, size, 0, TAU)
        ctx.fill()
    return finish(to_array(s), 26, 1.1, (BC, BC, AVATAR_R - 4))


BULBS = ["#ff4d5e", "#ffd166", "#3ddc84", "#4cc9f0"]


def border_holiday_lights(t):
    s, ctx = surface(B, B)
    ctx.set_source_rgba(*hexc("#1f6b3a"))
    ctx.set_line_width(5)
    n = 16
    ctx.move_to(BC + RING_R + 4, BC)
    for i in range(n * 8 + 1):
        a = i / (n * 8) * TAU
        r = RING_R + 4 + 5 * math.sin(a * n)
        ctx.line_to(BC + math.cos(a) * r, BC + math.sin(a) * r)
    ctx.stroke()
    for i in range(n):
        a = (i + 0.5) / n * TAU
        on = 0.35 + 0.65 * (0.5 + 0.5 * math.sin((t * 2 - i / 4) * TAU))
        x = BC + math.cos(a) * (RING_R + 18)
        y = BC + math.sin(a) * (RING_R + 18)
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(a + TAU / 4)
        ctx.set_source_rgba(*hexc("#2b3a2f"))
        ctx.rectangle(-4, -12, 8, 6)
        ctx.fill()
        ctx.set_source_rgba(*hexc(BULBS[i % 4], on))
        ctx.scale(1, 1.35)
        ctx.arc(0, 2, 8, 0, TAU)
        ctx.fill()
        ctx.restore()
    return finish(to_array(s), 34, 2.0, (BC, BC, AVATAR_R - 4))


def border_neon_pulse(t):
    s, ctx = surface(B, B)
    pulse = 0.6 + 0.4 * (0.5 + 0.5 * math.sin(t * TAU))
    gradient_ring(ctx, BC, BC, RING_R, 7, lambda u: hsl(0.52 + 0.33 * (0.5 + 0.5 * math.sin((u + t) * TAU)), 1, 0.6, pulse))
    gradient_ring(ctx, BC, BC, RING_R + 16, 4, lambda u: hsl(0.85 - 0.33 * (0.5 + 0.5 * math.sin((u - t) * TAU)), 1, 0.62, pulse * 0.9))
    return finish(to_array(s), 40, 1.6 + pulse, (BC, BC, AVATAR_R - 4))


def border_neon_orbit(t):
    s, ctx = surface(B, B)
    ctx.set_source_rgba(*hexc("#a78bfa", 0.85))
    ctx.set_line_width(4)
    ctx.arc(BC, BC, RING_R + 4, 0, TAU)
    ctx.stroke()
    head = t * TAU - TAU / 8
    for k in range(40):
        a = head - k * 0.03
        alpha = (1 - k / 40) ** 1.6
        ctx.set_source_rgba(*hsl(0.75 - k * 0.004, 1, 0.75, alpha))
        ctx.arc(BC + math.cos(a) * (RING_R + 4), BC + math.sin(a) * (RING_R + 4), 9 * (1 - k / 55), 0, TAU)
        ctx.fill()
    ctx.set_source_rgba(1, 1, 1, 1)
    ctx.arc(BC + math.cos(head) * (RING_R + 4), BC + math.sin(head) * (RING_R + 4), 5, 0, TAU)
    ctx.fill()
    return finish(to_array(s), 36, 2.0, (BC, BC, AVATAR_R - 4))


def aurora_color(u, t, a=1.0):
    return hsl(0.36 + 0.42 * (0.5 + 0.5 * math.sin((u * 2 + t) * TAU)), 0.95, 0.6, a)


def border_aurora(t):
    s, ctx = surface(B, B)
    gradient_ring(ctx, BC, BC, RING_R + 4, 14, lambda u: aurora_color(u, t))
    gradient_ring(ctx, BC, BC, RING_R + 22, 3, lambda u: aurora_color(u + 0.25, t, 0.6))
    return finish(to_array(s), 44, 1.8, (BC, BC, AVATAR_R - 4))


# ---------------------------------------------------------------- frames

X0, Y0, W0, H0 = FM, FM, FW - 2 * FM, FH - 2 * FM


def frame_base_rect(ctx, width, rgba, r=36):
    ctx.set_source_rgba(*rgba)
    ctx.set_line_width(width)
    rounded_rect(ctx, X0 + width / 2, Y0 + width / 2, W0 - width, H0 - width, r)
    ctx.stroke()


def frost_branch(ctx, x, y, angle, length, depth, rng):
    if depth == 0 or length < 4:
        return
    x2 = x + math.cos(angle) * length
    y2 = y + math.sin(angle) * length
    ctx.set_line_width(max(1, depth * 0.9))
    ctx.move_to(x, y)
    ctx.line_to(x2, y2)
    ctx.stroke()
    for side in (-1, 1):
        frost_branch(ctx, x + (x2 - x) * 0.55, y + (y2 - y) * 0.55, angle + side * rng.uniform(0.6, 0.9), length * 0.5, depth - 1, rng)
    frost_branch(ctx, x2, y2, angle + rng.uniform(-0.2, 0.2), length * 0.72, depth - 1, rng)


def frame_frosted_edges(t):
    s, ctx = surface(FW, FH)
    frame_base_rect(ctx, 4, (0.8, 0.93, 1, 0.9))
    rng = random.Random(3)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    for cx, cy, base in ((X0, Y0, 0), (X0 + W0, Y0, TAU / 4), (X0 + W0, Y0 + H0, TAU / 2), (X0, Y0 + H0, TAU * 3 / 4)):
        for k in range(5):
            ctx.set_source_rgba(0.85, 0.95, 1, 0.85)
            frost_branch(ctx, cx, cy, base + TAU / 32 + k * TAU / 20, 70, 4, rng)
    # icicles along the top edge
    for i in range(34):
        x = X0 + 60 + i * (W0 - 120) / 33
        length = 18 + 22 * abs(math.sin(i * 1.7))
        ctx.set_source_rgba(0.88, 0.96, 1, 0.92)
        ctx.move_to(x - 6, Y0 + 3)
        ctx.line_to(x + 6, Y0 + 3)
        ctx.line_to(x, Y0 + 3 + length)
        ctx.close_path()
        ctx.fill()
    # glint sliding along the frame
    gx, gy = rect_point(t, X0, Y0, W0, H0)
    g = cairo.RadialGradient(gx, gy, 0, gx, gy, 40)
    g.add_color_stop_rgba(0, 1, 1, 1, 1)
    g.add_color_stop_rgba(1, 1, 1, 1, 0)
    ctx.set_source(g)
    ctx.arc(gx, gy, 40, 0, TAU)
    ctx.fill()
    return finish(to_array(s), 26, 1.2)


def frame_snowy_night(t):
    s, ctx = surface(FW, FH)
    frame_base_rect(ctx, 3, (1, 1, 1, 0.85))
    # snow drifts along the bottom
    ctx.set_source_rgba(1, 1, 1, 1)
    ctx.move_to(X0, Y0 + H0)
    for i in range(0, W0 + 1, 8):
        y = Y0 + H0 - 14 - 10 * (0.5 + 0.5 * math.sin(i / 90)) - 6 * math.sin(i / 37)
        ctx.line_to(X0 + i, y)
    ctx.line_to(X0 + W0, Y0 + H0)
    ctx.close_path()
    ctx.fill()
    rng = random.Random(11)
    for _ in range(140):
        side = rng.random()
        if side < 0.4:
            x = rng.uniform(X0 + 8, X0 + 230)
        elif side < 0.8:
            x = rng.uniform(X0 + W0 - 230, X0 + W0 - 8)
        else:
            x = rng.uniform(X0 + 230, X0 + W0 - 230)
        y_base = rng.uniform(Y0, Y0 + H0)
        size = rng.uniform(1.6, 3.6)
        y = Y0 + ((y_base - Y0 + t * H0 * (0.6 + size / 6)) % H0)
        if side >= 0.8 and y > Y0 + 70:
            continue  # keep the middle clear except a strip along the top
        sway = 6 * math.sin((t + y_base / H0) * TAU)
        ctx.set_source_rgba(1, 1, 1, 0.85)
        ctx.arc(x + sway, y, size, 0, TAU)
        ctx.fill()
    return finish(to_array(s), 22, 1.0)


def frame_string_lights(t):
    s, ctx = surface(FW, FH)
    frame_base_rect(ctx, 3, (0.3, 0.55, 0.38, 0.7))
    n_swags = 8
    ctx.set_source_rgba(*hexc("#1f6b3a"))
    ctx.set_line_width(4)
    pts = []
    for sw in range(n_swags):
        xa = X0 + 20 + sw * (W0 - 40) / n_swags
        xb = X0 + 20 + (sw + 1) * (W0 - 40) / n_swags
        for k in range(21):
            u = k / 20
            x = xa + (xb - xa) * u
            y = Y0 + 12 + 34 * math.sin(u * math.pi)
            if k == 0 and sw == 0:
                ctx.move_to(x, y)
            else:
                ctx.line_to(x, y)
            if k in (4, 10, 16):
                pts.append((x, y))
    ctx.stroke()
    for i, (x, y) in enumerate(pts):
        on = 0.3 + 0.7 * (0.5 + 0.5 * math.sin((t * 2 - i / 6) * TAU))
        ctx.set_source_rgba(*hexc("#2b3a2f"))
        ctx.rectangle(x - 4, y, 8, 6)
        ctx.fill()
        ctx.save()
        ctx.translate(x, y + 16)
        ctx.scale(1, 1.35)
        ctx.set_source_rgba(*hexc(BULBS[i % 4], on))
        ctx.arc(0, 0, 8, 0, TAU)
        ctx.fill()
        ctx.restore()
    return finish(to_array(s), 34, 2.0)


def frame_neon_outline(t):
    s, ctx = surface(FW, FH)
    pulse = 0.6 + 0.4 * (0.5 + 0.5 * math.sin(t * TAU))
    gradient_rect_stroke(ctx, X0 + 14, Y0 + 14, W0 - 28, H0 - 28, 6, lambda u: hsl(0.52 + 0.33 * (0.5 + 0.5 * math.sin((u * 2 + t) * TAU)), 1, 0.6, pulse))
    gradient_rect_stroke(ctx, X0 + 30, Y0 + 30, W0 - 60, H0 - 60, 2, lambda u: hsl(0.85 - 0.3 * (0.5 + 0.5 * math.sin((u * 2 - t) * TAU)), 1, 0.65, pulse * 0.7))
    return finish(to_array(s), 40, 1.5 + pulse)


def frame_neon_circuit(t):
    s, ctx = surface(FW, FH)
    rng = random.Random(5)
    traces = []
    corners = ((X0 + 12, Y0 + 12, 1, 1), (X0 + W0 - 12, Y0 + 12, -1, 1), (X0 + W0 - 12, Y0 + H0 - 12, -1, -1), (X0 + 12, Y0 + H0 - 12, 1, -1))
    for cx, cy, dx, dy in corners:
        for k in range(5):
            path = [(cx, cy + dy * (10 + k * 22))]
            x, y = path[0]
            x += dx * rng.uniform(80, 180)
            path.append((x, y))
            step = rng.uniform(20, 50)
            x += dx * step
            y += dy * step
            path.append((x, y))
            x += dx * rng.uniform(60, 160)
            path.append((x, y))
            traces.append(path)
            path2 = [(cx + dx * (10 + k * 26), cy)]
            x, y = path2[0]
            y += dy * rng.uniform(50, 110)
            path2.append((x, y))
            traces.append(path2)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    for path in traces:
        ctx.set_source_rgba(*hexc("#22d3ee", 0.75))
        ctx.set_line_width(3)
        ctx.move_to(*path[0])
        for p in path[1:]:
            ctx.line_to(*p)
        ctx.stroke()
        ex, ey = path[-1]
        ctx.set_source_rgba(*hexc("#e0f2fe"))
        ctx.arc(ex, ey, 5, 0, TAU)
        ctx.fill()
    # pulses travelling along each trace
    for i, path in enumerate(traces):
        segs = list(zip(path, path[1:]))
        lengths = [math.dist(a, b) for a, b in segs]
        total = sum(lengths)
        d = ((t + i * 0.13) % 1) * total
        for (a, b), ln in zip(segs, lengths):
            if d <= ln:
                u = d / ln if ln else 0
                px, py = a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u
                ctx.set_source_rgba(1, 1, 1, 1)
                ctx.arc(px, py, 4.5, 0, TAU)
                ctx.fill()
                break
            d -= ln
    frame_base_rect(ctx, 2, hexc("#22d3ee", 0.5))
    return finish(to_array(s), 30, 1.8)


def frame_aurora_glow(t):
    s, ctx = surface(FW, FH)
    gradient_rect_stroke(ctx, X0 + 16, Y0 + 16, W0 - 32, H0 - 32, 12, lambda u: aurora_color(u * 1.5, t))
    gradient_rect_stroke(ctx, X0 + 36, Y0 + 36, W0 - 72, H0 - 72, 2, lambda u: aurora_color(u * 1.5 + 0.3, t, 0.5))
    return finish(to_array(s), 48, 1.8)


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
