"""Công cụ vẽ sprite bằng bản đồ ký tự (pixel sắc nét, không khử răng cưa).

Quy ước bản đồ:
  '.'  trong suốt, được phép tự sinh viền
  ','  trong suốt, KHÔNG tự sinh viền (lỗ khoét, vùng mặt dưới tóc...)
  'o'  viền vẽ tay
  chữ khác: tra trong bảng KEY của từng lớp -> tên màu trong palette.py

Viền tự động: mọi ô '.' kề 4 phía với một ô tô màu (trừ 'o' và các chữ trong
no_outline) sẽ thành màu viền. Mỗi lớp tự có viền riêng nên ghép lớp nào cũng khớp.
"""
from PIL import Image

from palette import PALETTE, SHADOW_RGBA, rgba

FRAME = 48


def parse_block(block, n_layers, width):
    """Tách khối 'lớp1|lớp2|lớp3' theo dòng. Trả về list các lớp, mỗi lớp là list dòng."""
    lines = [ln.strip() for ln in block.strip('\n').splitlines()]
    layers = [[] for _ in range(n_layers)]
    for i, ln in enumerate(lines):
        parts = ln.split('|')
        if len(parts) != n_layers:
            raise ValueError(f'dòng {i}: cần {n_layers} lớp, có {len(parts)}: {ln!r}')
        for li, p in enumerate(parts):
            if len(p) != width:
                raise ValueError(f'dòng {i}, lớp {li}: dài {len(p)} (cần {width}): {p!r}')
            layers[li].append(p)
    return layers


def render(rows, key, x0, y0, no_outline=''):
    im = Image.new('RGBA', (FRAME, FRAME), (0, 0, 0, 0))
    px = im.load()
    fill, blocked = set(), set()
    for r, row in enumerate(rows):
        for c, ch in enumerate(row):
            x, y = x0 + c, y0 + r
            if ch == '.':
                continue
            if ch == ',':
                blocked.add((x, y))
                continue
            name = 'outline' if ch == 'o' else key[ch]
            px[x, y] = rgba(name)
            if ch != 'o' and ch not in no_outline:
                fill.add((x, y))
    line = rgba('outline')
    for (x, y) in fill:
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < FRAME and 0 <= ny < FRAME and (nx, ny) not in blocked and px[nx, ny][3] == 0:
                px[nx, ny] = line
    return im


def foot_shadow(cx, cy, rx, ry):
    """Bóng chân: elip rời rạc, một độ mờ duy nhất."""
    im = Image.new('RGBA', (FRAME, FRAME), (0, 0, 0, 0))
    px = im.load()
    for y in range(FRAME):
        for x in range(FRAME):
            if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1.0:
                px[x, y] = SHADOW_RGBA
    return im


def under(top, bottom):
    out = bottom.copy()
    out.alpha_composite(top)
    return out


def strip(frames):
    sheet = Image.new('RGBA', (FRAME * len(frames), FRAME), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sheet.alpha_composite(f, (i * FRAME, 0))
    return sheet


def compose(layers):
    out = Image.new('RGBA', layers[0].size, (0, 0, 0, 0))
    for l in layers:
        out.alpha_composite(l)
    return out


def check_no_soft_pixels(im, allowed_alpha=(0, 255, SHADOW_RGBA[3])):
    bad = {a for *_, a in im.getdata()} - set(allowed_alpha)
    if bad:
        raise ValueError(f'có độ trong suốt lạ {sorted(bad)} (có thể bị blur)')
