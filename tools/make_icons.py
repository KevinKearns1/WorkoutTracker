"""Generate the app's PNG icons using only the Python standard library.

No Pillow, no Node, no image editor. Shapes are drawn as signed-distance
fields so the edges come out antialiased, then encoded straight to PNG.

    python tools/make_icons.py
"""

import math
import os
import struct
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(os.path.dirname(HERE), "icons")

BG_TOP = (0x16, 0x1B, 0x26)
BG_BOTTOM = (0x0A, 0x0C, 0x11)
ACCENT = (0xFF, 0x5F, 0x1F)
ACCENT_DIM = (0xC9, 0x40, 0x0C)


def clamp(v, lo=0.0, hi=1.0):
    return lo if v < lo else hi if v > hi else v


def mix(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def rounded_rect_sd(px, py, cx, cy, hw, hh, r):
    """Signed distance to a rounded rectangle. Negative means inside."""
    qx = abs(px - cx) - (hw - r)
    qy = abs(py - cy) - (hh - r)
    outside = math.hypot(max(qx, 0.0), max(qy, 0.0))
    inside = min(max(qx, qy), 0.0)
    return outside + inside - r


def barbell_sd(px, py):
    """Signed distance to the barbell glyph, in a 0..1 coordinate space."""
    parts = [
        rounded_rect_sd(px, py, 0.50, 0.50, 0.380, 0.032, 0.032),  # bar
        rounded_rect_sd(px, py, 0.255, 0.50, 0.055, 0.185, 0.045),  # inner plate L
        rounded_rect_sd(px, py, 0.745, 0.50, 0.055, 0.185, 0.045),  # inner plate R
        rounded_rect_sd(px, py, 0.135, 0.50, 0.045, 0.115, 0.038),  # outer plate L
        rounded_rect_sd(px, py, 0.865, 0.50, 0.045, 0.115, 0.038),  # outer plate R
    ]
    return min(parts)


def render(size, glyph_scale, corner_radius_frac):
    """Return RGBA bytes for one square icon."""
    px_bytes = bytearray()
    inv = 1.0 / size
    # Edge softness in glyph-space units; one pixel wide.
    aa = inv * 1.2

    for y in range(size):
        v = (y + 0.5) * inv
        row_bg = mix(BG_TOP, BG_BOTTOM, v)
        for x in range(size):
            u = (x + 0.5) * inv

            # Warm glow behind the glyph so the icon is not flat black.
            glow = clamp(1.0 - math.hypot(u - 0.5, v - 0.42) / 0.72)
            base = mix(row_bg, ACCENT_DIM, 0.16 * glow * glow)

            # Glyph, scaled about the centre so maskable icons stay in the safe zone.
            gx = (u - 0.5) / glyph_scale + 0.5
            gy = (v - 0.5) / glyph_scale + 0.5
            d = barbell_sd(gx, gy) * glyph_scale
            cov = clamp(0.5 - d / aa)
            # Vertical sheen across the metal.
            metal = mix(ACCENT, (0xFF, 0xA1, 0x63), clamp((0.62 - v) / 0.45))
            col = mix(base, metal, cov)

            # Rounded outer corner (transparent outside), 0 radius means full bleed.
            if corner_radius_frac > 0:
                od = rounded_rect_sd(u, v, 0.5, 0.5, 0.5, 0.5, corner_radius_frac)
                alpha = clamp(0.5 - od / aa)
            else:
                alpha = 1.0

            px_bytes += bytes(
                (
                    int(clamp(col[0] / 255) * 255 + 0.5),
                    int(clamp(col[1] / 255) * 255 + 0.5),
                    int(clamp(col[2] / 255) * 255 + 0.5),
                    int(alpha * 255 + 0.5),
                )
            )
    return bytes(px_bytes)


def chunk(tag, data):
    return (
        struct.pack(">I", len(data))
        + tag
        + data
        + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    )


def write_png(path, size, rgba):
    stride = size * 4
    raw = b"".join(b"\x00" + rgba[y * stride : (y + 1) * stride] for y in range(size))
    png = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )
    with open(path, "wb") as f:
        f.write(png)
    return len(png)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    jobs = [
        ("icon-192.png", 192, 0.74, 0.0),
        ("icon-512.png", 512, 0.74, 0.0),
        # Maskable: Android crops to a circle, so shrink the glyph into the safe zone.
        ("icon-maskable-512.png", 512, 0.56, 0.0),
        # iOS applies its own mask to the home-screen icon, so this one is square too.
        ("apple-touch-icon.png", 180, 0.74, 0.0),
    ]
    for name, size, scale, radius in jobs:
        path = os.path.join(OUT_DIR, name)
        n = write_png(path, size, render(size, scale, radius))
        print(f"  {name:<26} {size}x{size}  {n / 1024:.1f} KB")
    print(f"\nWrote {len(jobs)} icons to {OUT_DIR}")


if __name__ == "__main__":
    main()
