"""Tách trực tiếp & chuẩn hóa sprite Nam & Nữ Tu Tiên 64x64 từ ảnh mẫu.

Nguồn ảnh gốc (không commit lên git):
  docs/tham-khao/mau-nhan-vat-tu-tien.jpg (2000x1125)

Quy trình tái tạo 100% deterministic:
  1. Tách nền bằng flood-fill từ mép ngoài (không ăn viền tối, không thủng váy xanh-xám
     của Nữ, xóa sạch bóng gốc và viền halo xanh-xám, bỏ qua hoàn toàn góc watermark).
  2. Thu gọn theo lưới 64x64 (tỉ lệ 5.0x -> chiều cao 54-58 px, giữ nguyên dáng thanh thoát),
     căn ngang pivot x=32, đáy chân đồng nhất y=61.
  3. Lượng tử hóa màu sạch theo bảng màu ấm/đỏ thẫm/nâu đen/vàng/xám lam của ảnh mẫu
     (lọc sạch sạn JPEG) + tinh chỉnh tay từng pixel vùng nhạy cảm (mắt, lông mày, miệng,
     trâm cài vàng, viền vàng áo, tay, giày).
  4. Tách 3 lớp khớp tuyệt đối (body -> outfit -> hair): lớp body có thân/đầu/cổ/vai đầy đủ
     sạch sẽ không hở lỗ (dùng mẫu hàng 3 cho Nam down và hình thể giải phẫu tương ứng cho
     các hướng & Nữ), lớp outfit có áo liền vai/lưng dưới tóc, ghép 3 lớp khớp 0 pixel lệch
     với bản composite.

Chạy:
  python3 tools/art/extract_hero_64.py
"""
from collections import deque
import json
from pathlib import Path
import random

import numpy as np
from PIL import Image, ImageDraw

from palette import PALETTE as PROJ_PALETTE, SHADOW_RGBA, font, rgba as proj_rgba

ROOT = Path(__file__).resolve().parents[2]
REF_PATH = ROOT / 'docs/tham-khao/mau-nhan-vat-tu-tien.jpg'
OUT_SPRITES = ROOT / 'assets/sprites'
OUT_PREVIEW = ROOT / 'docs/xem-thu/hero-idle-x6.png'

FRAME = 64
PIVOT = (32, 61)
DIRS = ('down', 'up', 'right', 'left')

# Tọa độ cắt (y0, y1, x0, x1) từng nhân vật trên ảnh gốc 2000x1125
CELLS = {
    'male_down':    (50, 370, 140, 360),
    'male_up':      (50, 370, 640, 860),
    'male_right':   (50, 370, 1130, 1350),
    'male_left':    (50, 370, 1650, 1870),
    'female_down':  (425, 745, 130, 370),
    'female_up':    (425, 745, 630, 870),
    'female_right': (425, 745, 1130, 1350),
    'female_left':  (425, 745, 1650, 1870),
}
R3_BODY_CELL = (826, 1098, 155, 345)

# Bảng màu tinh gọn trực tiếp từ ảnh mẫu mau-nhan-vat-tu-tien.jpg
PAL_HEX = {
    'ink_0': '#181117', 'ink_1': '#251C22',
    'hair_0': '#292023', 'hair_1': '#3A2E30', 'hair_2': '#4E3F3E', 'hair_3': '#67544F', 'hair_4': '#856E64',
    'brow_0': '#3B231D', 'brow_1': '#5C372B',
    'red_0': '#461A22', 'red_1': '#68232A', 'red_2': '#8B2F34', 'red_3': '#AE4342', 'red_4': '#C75E51',
    'gold_0': '#84592F', 'gold_1': '#BA8745', 'gold_2': '#DFB164', 'gold_3': '#F4D68E',
    'mskin_0': '#8B5443', 'mskin_1': '#BC8162', 'mskin_2': '#E3B089', 'mskin_3': '#F4CCA6',
    'fskin_0': '#A26B5C', 'fskin_1': '#D29B84', 'fskin_2': '#EFC9AF', 'fskin_3': '#FCE3CE',
    'linen_0': '#9F9694', 'linen_1': '#C9C2BC', 'linen_2': '#E8E3DC', 'linen_3': '#FAF7F2',
    'slate_0': '#282E38', 'slate_1': '#3B434E', 'slate_2': '#515B66', 'slate_3': '#6A7682',
    'dark_0': '#2D2429', 'dark_1': '#433539', 'dark_2': '#5C4847', 'dark_3': '#7A5E53',
}

PAL_RGBA = {
    k: (int(v[1:3], 16), int(v[3:5], 16), int(v[5:7], 16), 255)
    for k, v in PAL_HEX.items()
}
PAL_RGB_F = {
    k: np.array(PAL_RGBA[k][:3], dtype=np.float32)
    for k in PAL_HEX
}

MALE_KEYS = [
    'ink_0', 'ink_1',
    'hair_0', 'hair_1', 'hair_2', 'hair_3', 'hair_4',
    'brow_0', 'brow_1',
    'red_0', 'red_1', 'red_2', 'red_3', 'red_4',
    'gold_0', 'gold_1', 'gold_2', 'gold_3',
    'mskin_0', 'mskin_1', 'mskin_2', 'mskin_3',
    'linen_0', 'linen_1', 'linen_2', 'linen_3',
    'dark_0', 'dark_1', 'dark_2', 'dark_3',
]
FEMALE_KEYS = [
    'ink_0', 'ink_1',
    'hair_0', 'hair_1', 'hair_2', 'hair_3', 'hair_4',
    'brow_0', 'brow_1',
    'red_0', 'red_1', 'red_2', 'red_3', 'red_4',
    'gold_0', 'gold_1', 'gold_2', 'gold_3',
    'fskin_0', 'fskin_1', 'fskin_2', 'fskin_3',
    'linen_0', 'linen_1', 'linen_2', 'linen_3',
    'slate_0', 'slate_1', 'slate_2', 'slate_3',
    'dark_0', 'dark_1', 'dark_2', 'dark_3',
]
FEMALE_HEAD_KEYS = [k for k in FEMALE_KEYS if not k.startswith('slate_')]


def keep_largest_cc(mask):
    h, w = mask.shape
    vis = np.zeros_like(mask)
    best = []
    for y in range(h):
        for x in range(w):
            if mask[y, x] and not vis[y, x]:
                comp = []
                q = deque([(y, x)])
                vis[y, x] = True
                while q:
                    cy, cx = q.popleft()
                    comp.append((cy, cx))
                    for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not vis[ny, nx]:
                            vis[ny, nx] = True
                            q.append((ny, nx))
                if len(comp) > len(best):
                    best = comp
    out = np.zeros_like(mask)
    for y, x in best:
        out[y, x] = True
    return out


def extract_fg_rgba(crop, shadow_y=302, is_checker=False):
    """Tách nền từ mép ngoài bằng flood-fill, giữ trọn viền tối & váy lam-xám."""
    h, w, _ = crop.shape
    R = crop[:, :, 0].astype(int)
    G = crop[:, :, 1].astype(int)
    B = crop[:, :, 2].astype(int)
    lum = (R + G + B) / 3.0

    min_r = 40 if is_checker else 36
    is_bg_strict = (B - R >= 7) & (B >= G + 2) & (G >= R + 2) & (R >= min_r) & (G >= 44) & (B >= 54) & (B <= 112)
    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg_strict[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg_strict[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg_strict[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    if not is_checker:
        # Xóa bóng đất mờ bên dưới đế giày (chỉ từ shadow_y trở xuống để không chạm gấu váy Nữ)
        is_shadow = (B - R >= 7) & (B >= G + 1) & (G >= R + 1) & (R >= 18) & (lum >= 25) & (B <= 95)
        q2 = deque()
        for y in range(shadow_y, h):
            for x in range(w):
                if not visited[y, x] and is_shadow[y, x]:
                    for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                        if 0 <= ny < h and 0 <= nx < w and visited[ny, nx]:
                            visited[y, x] = True
                            q2.append((y, x))
                            break
        while q2:
            y, x = q2.popleft()
            for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if shadow_y <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_shadow[ny, nx]:
                    visited[ny, nx] = True
                    q2.append((ny, nx))
    else:
        # Xóa khe caro giữa cánh tay và thân của r3_body
        for sy in range(110, 195, 5):
            for sx in (55, 60, 130, 135):
                if 0 <= sy < h and 0 <= sx < w and is_bg_strict[sy, sx] and not visited[sy, sx]:
                    visited[sy, sx] = True
                    q.append((sy, sx))
        while q:
            y, x = q.popleft()
            for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg_strict[ny, nx]:
                    visited[ny, nx] = True
                    q.append((ny, nx))

    # Gọt tối đa 2 lớp halo xanh-xám bám ngoài viền tối (không đụng pixel tối lum < 34)
    for _ in range(2):
        adj = np.zeros((h, w), dtype=bool)
        adj[1:, :] |= visited[:-1, :]
        adj[:-1, :] |= visited[1:, :]
        adj[:, 1:] |= visited[:, :-1]
        adj[:, :-1] |= visited[:, 1:]
        visited |= (~visited) & adj & (B - R >= 7) & (B >= G + 2) & (lum >= 34)

    fg = keep_largest_cc(~visited)
    if not is_checker:
        for y in range(304, h):
            for x in range(w):
                if fg[y, x] and (B[y, x] - R[y, x] >= 6) and (y > 0 and not fg[y - 1, x]):
                    fg[y, x] = False
        fg = keep_largest_cc(fg)

    out = np.zeros((h, w, 4), dtype=np.uint8)
    out[:, :, :3] = crop
    out[:, :, 3] = np.where(fg, 255, 0)
    return out


def quantize_key(rgb, pal_keys):
    pal_arr = np.array([PAL_RGB_F[k] for k in pal_keys], dtype=np.float32)
    r_bar = 0.5 * (rgb[0] + pal_arr[:, 0])
    dr = rgb[0] - pal_arr[:, 0]
    dg = rgb[1] - pal_arr[:, 1]
    db = rgb[2] - pal_arr[:, 2]
    d2 = (2.0 + r_bar / 256.0) * dr * dr + 4.0 * dg * dg + (2.0 + (255.0 - r_bar) / 256.0) * db * db
    return pal_keys[int(np.argmin(d2))]


def downsample_keys(rgba, pal_keys, head_keys=None, scale=5.0, pivot_x=32, bottom_y=61, dir_name='down'):
    """Thu gọn về lưới 64x64 bằng medoid giữ biên sắc + bảo toàn điểm nhấn viền vàng & trâm."""
    fg = rgba[:, :, 3] > 0
    ys, xs = np.where(fg)
    y0, y1 = ys.min(), ys.max()
    if dir_name in ('down', 'up'):
        cx = (xs.min() + xs.max() + 1) / 2.0
    else:
        foot_mask = ys >= (y1 - 22)
        fxs = xs[foot_mask]
        cx_foot = (fxs.min() + fxs.max() + 1) / 2.0
        body_mask = (ys >= y0 + 50) & (ys <= y1 - 30)
        bxs = xs[body_mask]
        cx = 0.75 * cx_foot + 0.25 * ((bxs.min() + bxs.max() + 1) / 2.0)

    by = y1 + 1.0
    grid = [[None] * FRAME for _ in range(FRAME)]
    H, W = rgba.shape[:2]
    for oy in range(FRAME):
        sy0 = by - (bottom_y + 1 - oy) * scale
        sy1 = sy0 + scale
        iy0, iy1 = max(0, int(np.floor(sy0))), min(H, int(np.ceil(sy1)))
        if iy1 <= iy0:
            continue
        row_keys = head_keys if (head_keys is not None and oy <= 25) else pal_keys
        for ox in range(FRAME):
            sx0 = cx + (ox - pivot_x) * scale
            sx1 = sx0 + scale
            ix0, ix1 = max(0, int(np.floor(sx0))), min(W, int(np.ceil(sx1)))
            if ix1 <= ix0:
                continue
            wy = np.minimum(np.arange(iy0 + 1, iy1 + 1), sy1) - np.maximum(np.arange(iy0, iy1), sy0)
            wx = np.minimum(np.arange(ix0 + 1, ix1 + 1), sx1) - np.maximum(np.arange(ix0, ix1), sx0)
            w2d = wy[:, None] * wx[None, :]
            patch = rgba[iy0:iy1, ix0:ix1]
            mask = patch[:, :, 3] > 0
            cov = (w2d * mask).sum() / (scale * scale)
            thresh = 0.34 if oy <= 12 else 0.42
            if cov >= thresh:
                fg_px = patch[:, :, :3][mask].astype(float)
                R, G, B = fg_px[:, 0], fg_px[:, 1], fg_px[:, 2]
                is_gold = (R >= 140) & (G >= 100) & (B <= 118) & (R - B >= 50) & (R - G <= 65) & (G - B >= 22)
                if oy <= 14:
                    is_gold |= (R >= 150) & (G >= 130) & (B >= 95) & (R - B >= 22) & (R - G <= 35)
                if is_gold.mean() >= 0.22:
                    gp = fg_px[is_gold]
                    col = np.median(gp, axis=0).astype(np.float32)
                    target_keys = ['gold_1', 'gold_2', 'gold_3'] if oy <= 14 else row_keys
                    k = quantize_key(col, target_keys)
                else:
                    med = np.median(fg_px, axis=0)
                    d = np.abs(fg_px - med).sum(axis=1)
                    col = fg_px[d.argmin()].astype(np.float32)
                    k = quantize_key(col, row_keys)
                grid[oy][ox] = k
    return grid


def put_pixels(grid, edits):
    for (x, y), k in edits.items():
        grid[y][x] = k


def polish_composite(name, grid):
    """Tinh chỉnh sắc nét từng pixel vùng nhạy cảm (mắt, lông mày, miệng, trâm cài, viền cổ)."""
    g = [row[:] for row in grid]

    if name == 'male_down':
        put_pixels(g, {
            # Trâm cài vàng & mão đỉnh búi tóc
            (31, 7): 'gold_2', (32, 7): 'gold_3',
            (25, 8): 'ink_0', (26, 8): 'gold_1', (27, 8): 'gold_2', (28, 8): 'gold_3',
            (35, 8): 'gold_3', (36, 8): 'gold_2', (37, 8): 'gold_1', (38, 8): 'ink_0',
            # Trán sáng sạch
            (28, 16): 'mskin_2', (29, 16): 'mskin_3', (30, 16): 'mskin_3',
            (31, 16): 'mskin_3', (32, 16): 'mskin_3', (33, 16): 'mskin_3',
            (34, 16): 'mskin_3', (35, 16): 'mskin_2',
            (27, 17): 'mskin_2', (28, 17): 'mskin_3', (29, 17): 'mskin_3', (30, 17): 'mskin_3',
            (31, 17): 'mskin_3', (32, 17): 'mskin_3', (33, 17): 'mskin_3', (34, 17): 'mskin_3',
            (35, 17): 'mskin_3', (36, 17): 'mskin_2',
            # Lông mày cương nghị (y=18)
            (27, 18): 'mskin_2', (28, 18): 'brow_0', (29, 18): 'brow_0', (30, 18): 'brow_1',
            (31, 18): 'mskin_3', (32, 18): 'mskin_3',
            (33, 18): 'brow_1', (34, 18): 'brow_0', (35, 18): 'brow_0', (36, 18): 'mskin_2',
            # Đôi mắt sắc có tròng trắng gọn (y=19..20)
            (27, 19): 'mskin_2', (28, 19): 'ink_0', (29, 19): 'ink_0', (30, 19): 'mskin_2',
            (31, 19): 'mskin_3', (32, 19): 'mskin_3',
            (33, 19): 'mskin_2', (34, 19): 'ink_0', (35, 19): 'ink_0', (36, 19): 'mskin_2',
            (27, 20): 'mskin_2', (28, 20): 'linen_2', (29, 20): 'ink_0', (30, 20): 'mskin_3',
            (31, 20): 'mskin_3', (32, 20): 'mskin_3',
            (33, 20): 'mskin_3', (34, 20): 'ink_0', (35, 20): 'linen_2', (36, 20): 'mskin_2',
            # Má & miệng thanh (y=21..25)
            (27, 21): 'mskin_2', (28, 21): 'mskin_3', (29, 21): 'mskin_3', (30, 21): 'mskin_3',
            (31, 21): 'mskin_3', (32, 21): 'mskin_3', (33, 21): 'mskin_3', (34, 21): 'mskin_3',
            (35, 21): 'mskin_3', (36, 21): 'mskin_2',
            (28, 22): 'mskin_2', (29, 22): 'mskin_3', (30, 22): 'mskin_3', (31, 22): 'mskin_3',
            (32, 22): 'mskin_3', (33, 22): 'mskin_3', (34, 22): 'mskin_3', (35, 22): 'mskin_2',
            (28, 23): 'mskin_2', (29, 23): 'mskin_3', (30, 23): 'mskin_3',
            (31, 23): 'mskin_1', (32, 23): 'mskin_1',
            (33, 23): 'mskin_3', (34, 23): 'mskin_3', (35, 23): 'mskin_2',
            (29, 24): 'mskin_2', (30, 24): 'mskin_3', (31, 24): 'mskin_3',
            (32, 24): 'mskin_3', (33, 24): 'mskin_3', (34, 24): 'mskin_2',
            (30, 25): 'mskin_1', (31, 25): 'mskin_2', (32, 25): 'mskin_2', (33, 25): 'mskin_1',
            # Tai hai bên rõ
            (24, 19): 'mskin_1', (24, 20): 'mskin_2',
            (39, 19): 'mskin_1', (39, 20): 'mskin_2',
            # Cổ áo trắng chữ V sắc nét
            (30, 27): 'linen_2', (31, 27): 'linen_3', (32, 27): 'linen_3', (33, 27): 'linen_2',
            (31, 28): 'linen_2', (32, 28): 'linen_3',
        })

    elif name == 'male_right':
        put_pixels(g, {
            (28, 7): 'gold_2', (29, 8): 'gold_3', (28, 8): 'gold_2', (28, 9): 'gold_1',
            (35, 17): 'mskin_2', (36, 17): 'mskin_3', (37, 17): 'mskin_3', (38, 17): 'mskin_2',
            (35, 18): 'brow_0', (36, 18): 'brow_0', (37, 18): 'brow_0', (38, 18): 'mskin_2',
            (35, 19): 'mskin_2', (36, 19): 'ink_0', (37, 19): 'ink_0', (38, 19): 'mskin_3',
            (35, 20): 'mskin_2', (36, 20): 'linen_3', (37, 20): 'ink_0', (38, 20): 'mskin_3',
            (35, 21): 'mskin_3', (36, 21): 'mskin_3', (37, 21): 'mskin_3', (38, 21): 'mskin_3',
            (35, 22): 'mskin_3', (36, 22): 'mskin_3', (37, 22): 'mskin_3', (38, 22): 'mskin_3',
            (35, 23): 'mskin_3', (36, 23): 'mskin_3', (37, 23): 'mskin_3', (38, 23): 'mskin_2',
            (35, 24): 'mskin_2', (36, 24): 'mskin_3', (37, 24): 'mskin_2', (38, 24): 'mskin_1',
            (30, 20): 'mskin_2', (30, 21): 'mskin_1',
        })

    elif name == 'male_left':
        put_pixels(g, {
            (35, 7): 'gold_2', (34, 8): 'gold_3', (35, 8): 'gold_2', (35, 9): 'gold_1',
            (25, 17): 'mskin_2', (26, 17): 'mskin_3', (27, 17): 'mskin_3', (28, 17): 'mskin_2',
            (25, 18): 'mskin_2', (26, 18): 'brow_0', (27, 18): 'brow_0', (28, 18): 'brow_0',
            (25, 19): 'mskin_3', (26, 19): 'ink_0', (27, 19): 'ink_0', (28, 19): 'mskin_2',
            (25, 20): 'mskin_3', (26, 20): 'ink_0', (27, 20): 'linen_3', (28, 20): 'mskin_2',
            (25, 21): 'mskin_3', (26, 21): 'mskin_3', (27, 21): 'mskin_3', (28, 21): 'mskin_3',
            (25, 22): 'mskin_3', (26, 22): 'mskin_3', (27, 22): 'mskin_3', (28, 22): 'mskin_3',
            (25, 23): 'mskin_2', (26, 23): 'mskin_3', (27, 23): 'mskin_3', (28, 23): 'mskin_3',
            (25, 24): 'mskin_1', (26, 24): 'mskin_2', (27, 24): 'mskin_3', (28, 24): 'mskin_2',
            (33, 20): 'mskin_2', (33, 21): 'mskin_1',
        })

    elif name == 'female_down':
        put_pixels(g, {
            # 4 trâm cài vàng thanh mảnh + trâm giữa búi tóc
            (31, 8): 'gold_2', (32, 8): 'gold_3',
            (23, 7): 'ink_0', (24, 7): 'gold_2', (25, 7): 'gold_3',
            (25, 8): 'gold_2', (26, 8): 'gold_3', (27, 8): 'gold_1',
            (37, 8): 'gold_1', (38, 8): 'gold_3', (39, 8): 'gold_2',
            (39, 7): 'gold_3', (40, 7): 'gold_2', (41, 7): 'ink_0',
            (24, 11): 'gold_1', (25, 11): 'gold_2', (26, 11): 'gold_1',
            (38, 11): 'gold_1', (39, 11): 'gold_2', (40, 11): 'gold_1',
            # Trán sáng mịn
            (29, 16): 'fskin_2', (30, 16): 'fskin_3', (31, 16): 'fskin_3',
            (32, 16): 'fskin_3', (33, 16): 'fskin_3', (34, 16): 'fskin_2',
            (28, 17): 'fskin_2', (29, 17): 'fskin_3', (30, 17): 'fskin_3', (31, 17): 'fskin_3',
            (32, 17): 'fskin_3', (33, 17): 'fskin_3', (34, 17): 'fskin_3', (35, 17): 'fskin_2',
            # Lông mày thanh nhẹ (y=18)
            (27, 18): 'fskin_2', (28, 18): 'brow_1', (29, 18): 'brow_1', (30, 18): 'fskin_3',
            (31, 18): 'fskin_3', (32, 18): 'fskin_3',
            (33, 18): 'fskin_3', (34, 18): 'brow_1', (35, 18): 'brow_1', (36, 18): 'fskin_2',
            # Đôi mắt tròn hiền hòa, sáng trong (y=19..20)
            (27, 19): 'fskin_2', (28, 19): 'ink_0', (29, 19): 'ink_0', (30, 19): 'fskin_3',
            (31, 19): 'fskin_3', (32, 19): 'fskin_3',
            (33, 19): 'fskin_3', (34, 19): 'ink_0', (35, 19): 'ink_0', (36, 19): 'fskin_2',
            (27, 20): 'fskin_2', (28, 20): 'linen_3', (29, 20): 'ink_0', (30, 20): 'fskin_3',
            (31, 20): 'fskin_3', (32, 20): 'fskin_3',
            (33, 20): 'fskin_3', (34, 20): 'ink_0', (35, 20): 'linen_3', (36, 20): 'fskin_2',
            # Má sáng & môi nhỏ dịu dàng (y=21..26)
            (27, 21): 'fskin_2', (28, 21): 'fskin_3', (29, 21): 'fskin_3', (30, 21): 'fskin_3',
            (31, 21): 'fskin_3', (32, 21): 'fskin_3', (33, 21): 'fskin_3', (34, 21): 'fskin_3',
            (35, 21): 'fskin_3', (36, 21): 'fskin_2',
            (27, 22): 'fskin_2', (28, 22): 'fskin_3', (29, 22): 'fskin_3', (30, 22): 'fskin_3',
            (31, 22): 'fskin_3', (32, 22): 'fskin_3', (33, 22): 'fskin_3', (34, 22): 'fskin_3',
            (35, 22): 'fskin_3', (36, 22): 'fskin_2',
            (28, 23): 'fskin_2', (29, 23): 'fskin_3', (30, 23): 'fskin_3', (31, 23): 'fskin_3',
            (32, 23): 'fskin_3', (33, 23): 'fskin_3', (34, 23): 'fskin_3', (35, 23): 'fskin_2',
            (29, 24): 'fskin_2', (30, 24): 'fskin_3', (31, 24): 'fskin_1', (32, 24): 'fskin_1',
            (33, 24): 'fskin_3', (34, 24): 'fskin_2',
            (29, 25): 'fskin_2', (30, 25): 'fskin_2', (31, 25): 'fskin_3', (32, 25): 'fskin_3',
            (33, 25): 'fskin_2', (34, 25): 'fskin_2',
            (30, 26): 'fskin_1', (31, 26): 'fskin_2', (32, 26): 'fskin_2', (33, 26): 'fskin_1',
        })

    elif name == 'female_up':
        put_pixels(g, {
            (24, 9): 'gold_1', (25, 9): 'gold_2', (26, 10): 'gold_3', (27, 10): 'gold_2',
            (37, 10): 'gold_2', (38, 10): 'gold_3', (39, 9): 'gold_2', (40, 9): 'gold_1',
            (24, 13): 'gold_2', (25, 13): 'gold_3', (26, 12): 'gold_1',
            (38, 12): 'gold_1', (39, 13): 'gold_3', (40, 13): 'gold_2',
        })

    elif name == 'female_right':
        put_pixels(g, {
            (28, 9): 'gold_2', (29, 10): 'gold_3', (28, 10): 'gold_2', (28, 11): 'gold_1',
            (22, 15): 'gold_1', (23, 15): 'gold_2', (24, 14): 'gold_1',
            (36, 18): 'fskin_2', (37, 18): 'fskin_3', (38, 18): 'fskin_3',
            (35, 19): 'fskin_2', (36, 19): 'brow_1', (37, 19): 'brow_1', (38, 19): 'fskin_3',
            (35, 20): 'fskin_2', (36, 20): 'ink_0', (37, 20): 'ink_0', (38, 20): 'fskin_3',
            (35, 21): 'fskin_2', (36, 21): 'linen_3', (37, 21): 'ink_0', (38, 21): 'fskin_3',
            (35, 22): 'fskin_2', (36, 22): 'fskin_3', (37, 22): 'fskin_3', (38, 22): 'fskin_3',
            (35, 23): 'fskin_2', (36, 23): 'fskin_3', (37, 23): 'fskin_3', (38, 23): 'fskin_3', (39, 23): 'fskin_2',
            (35, 24): 'fskin_2', (36, 24): 'fskin_3', (37, 24): 'fskin_3', (38, 24): 'fskin_3',
            (35, 25): 'fskin_2', (36, 25): 'fskin_3', (37, 25): 'fskin_2', (38, 25): 'fskin_1',
            (30, 22): 'fskin_2', (30, 23): 'fskin_1',
        })

    elif name == 'female_left':
        put_pixels(g, {
            (35, 9): 'gold_2', (34, 10): 'gold_3', (35, 10): 'gold_2', (35, 11): 'gold_1',
            (40, 14): 'gold_1', (41, 15): 'gold_2', (42, 15): 'gold_1',
            (25, 18): 'fskin_3', (26, 18): 'fskin_3', (27, 18): 'fskin_2',
            (25, 19): 'fskin_3', (26, 19): 'brow_1', (27, 19): 'brow_1', (28, 19): 'fskin_2',
            (25, 20): 'fskin_3', (26, 20): 'ink_0', (27, 20): 'ink_0', (28, 20): 'fskin_2',
            (25, 21): 'fskin_3', (26, 21): 'ink_0', (27, 21): 'linen_3', (28, 21): 'fskin_2',
            (25, 22): 'fskin_3', (26, 22): 'fskin_3', (27, 22): 'fskin_3', (28, 22): 'fskin_2',
            (24, 23): 'fskin_2', (25, 23): 'fskin_3', (26, 23): 'fskin_3', (27, 23): 'fskin_3', (28, 23): 'fskin_2',
            (25, 24): 'fskin_3', (26, 24): 'fskin_3', (27, 24): 'fskin_3', (28, 24): 'fskin_2',
            (25, 25): 'fskin_1', (26, 25): 'fskin_2', (27, 25): 'fskin_3', (28, 25): 'fskin_2',
            (33, 22): 'fskin_2', (33, 23): 'fskin_1',
        })

    return g


def grid_to_image(grid):
    im = Image.new('RGBA', (FRAME, FRAME), (0, 0, 0, 0))
    px = im.load()
    for y in range(FRAME):
        for x in range(FRAME):
            k = grid[y][x]
            if k is not None:
                px[x, y] = PAL_RGBA[k]
    return im


def foot_shadow_img(cx=32, cy=61, rx=9.0, ry=2.2):
    im = Image.new('RGBA', (FRAME, FRAME), (0, 0, 0, 0))
    px = im.load()
    for y in range(FRAME):
        for x in range(FRAME):
            if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1.0:
                px[x, y] = SHADOW_RGBA
    return im


def is_in_visible_skin_zone(variant, dname, x, y, pad=0):
    """Chỉ định chính xác vùng giải phẫu có da hở (mặt, tai, cổ, vai trần Nữ, bàn tay, kẽ chân Nữ)
    để màu nâu ấm của áo/đai/giày không bao giờ bị nhầm sang lớp body."""
    if dname == 'down':
        if 15 <= y <= 26 and 24 <= x <= 39:
            return True  # mặt + tai + cằm
        if variant == 'female' and 26 <= y <= 31 and 29 <= x <= 34:
            return True  # cổ & ngực chữ V Nữ
        if variant == 'female' and 29 <= y <= 34 and (23 <= x <= 26 or 37 <= x <= 40):
            return True  # vai hở áo tiên nữ
        if (38 - pad) <= y <= (45 + pad) and ((17 - pad) <= x <= (22 + pad) or (41 - pad) <= x <= (46 + pad)):
            return True  # bàn tay trái & phải
        return False
    if dname == 'up':
        if 18 <= y <= 22 and (24 <= x <= 26 or 37 <= x <= 39):
            return True  # tai ló nhẹ
        if (38 - pad) <= y <= (45 + pad) and ((17 - pad) <= x <= (22 + pad) or (41 - pad) <= x <= (46 + pad)):
            return True  # bàn tay
        return False
    if dname == 'right':
        if 16 <= y <= 26 and 29 <= x <= 40:
            return True  # mặt nghiêng + tai + cổ
        if variant == 'female' and 26 <= y <= 33 and 30 <= x <= 37:
            return True  # cổ & vai trần
        if (38 - pad) <= y <= (45 + pad) and (29 - pad) <= x <= (35 + pad):
            return True  # bàn tay
        if variant == 'female' and 49 <= y <= 57 and 32 <= x <= 36:
            return True  # kẽ xẻ tà váy lộ chân
        return False
    if dname == 'left':
        if 16 <= y <= 26 and 23 <= x <= 34:
            return True
        if variant == 'female' and 26 <= y <= 33 and 26 <= x <= 33:
            return True
        if (38 - pad) <= y <= (45 + pad) and (28 - pad) <= x <= (34 + pad):
            return True
        if variant == 'female' and 49 <= y <= 57 and 27 <= x <= 31:
            return True
        return False
    return False


def is_in_hand_zone(dname, x, y):
    if dname in ('down', 'up'):
        return 39 <= y <= 46 and (16 <= x <= 22 or 41 <= x <= 47)
    if dname == 'right':
        return 39 <= y <= 46 and 29 <= x <= 35
    if dname == 'left':
        return 39 <= y <= 46 and 28 <= x <= 34
    return False


def classify_visible_owners(variant, dname, grid):
    """Phân loại rạch ròi mọi pixel composite thành 'body' | 'outfit' | 'hair' không lấm chấm."""
    skin_set = {
        'mskin_0', 'mskin_1', 'mskin_2', 'mskin_3',
        'fskin_0', 'fskin_1', 'fskin_2', 'fskin_3',
        'brow_0', 'brow_1',
    }
    red_set = {'red_0', 'red_1', 'red_2', 'red_3', 'red_4'}
    slate_set = {'slate_0', 'slate_1', 'slate_2', 'slate_3'}
    hair_strong = {'hair_0', 'hair_1', 'hair_2', 'hair_3', 'hair_4'}

    owner = [[None] * FRAME for _ in range(FRAME)]
    outfit_min_y = 26 if variant == 'male' else 27
    hair_max_y = 40 if variant == 'male' else 43
    if dname == 'up':
        hair_max_y = 43 if variant == 'male' else 47

    def slate_is_outfit(x, y):
        # Váy/cổ tay/cổ áo xám-lam chỉ nằm ở thân áo (không bao gồm đuôi tóc sau lưng hướng ngang!)
        if y >= 43:
            return True
        if dname == 'right' and x < 30:
            return False  # vùng tóc bay phía sau lưng
        if dname == 'left' and x > 33:
            return False  # vùng tóc bay phía sau lưng
        return y >= 28

    # Bước 1: Gán pixel chắc chắn theo chất liệu + vùng giải phẫu
    for y in range(FRAME):
        for x in range(FRAME):
            k = grid[y][x]
            if k is None:
                continue
            if is_in_visible_skin_zone(variant, dname, x, y):
                if k in skin_set:
                    owner[y][x] = 'body'
                    continue
                if dname == 'down' and 18 <= y <= 21 and 27 <= x <= 36 and k in {'ink_0', 'ink_1', 'linen_2', 'linen_3'}:
                    owner[y][x] = 'body'
                    continue
                if dname == 'right' and 18 <= y <= 22 and 35 <= x <= 38 and k in {'ink_0', 'ink_1', 'linen_2', 'linen_3'}:
                    owner[y][x] = 'body'
                    continue
                if dname == 'left' and 18 <= y <= 22 and 25 <= x <= 28 and k in {'ink_0', 'ink_1', 'linen_2', 'linen_3'}:
                    owner[y][x] = 'body'
                    continue

            if y < outfit_min_y:
                owner[y][x] = 'hair'
            elif y >= hair_max_y:
                owner[y][x] = 'outfit'
            elif k in red_set or (k in slate_set and slate_is_outfit(x, y)) or (k.startswith('gold_') and y >= outfit_min_y) or (k.startswith('linen_') and y >= outfit_min_y):
                owner[y][x] = 'outfit'
            elif k in skin_set:
                owner[y][x] = 'outfit'

    # Bước 1b: Viền tối bao quanh bàn tay (kề trực tiếp pixel da bàn tay) thuộc về body, không bám vào outfit!
    for y in range(38, 47):
        for x in range(FRAME):
            if grid[y][x] is None or owner[y][x] is not None:
                continue
            if is_in_hand_zone(dname, x, y) and grid[y][x] in {'ink_0', 'ink_1', 'dark_0', 'hair_0'}:
                touches_skin = any(
                    0 <= ny < FRAME and 0 <= nx < FRAME and owner[ny][nx] == 'body'
                    for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1))
                )
                touches_red = any(
                    0 <= ny < FRAME and 0 <= nx < FRAME and grid[ny][nx] in red_set
                    for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1))
                )
                if touches_skin and not touches_red:
                    owner[y][x] = 'body'

    # Bước 2: Phân biệt lọn tóc dài (y in outfit_min_y..hair_max_y) vs đai/áo tối bằng flood-fill từ trên đầu
    hair_q = deque()
    for y in range(outfit_min_y):
        for x in range(FRAME):
            if owner[y][x] == 'hair':
                hair_q.append((y, x))

    while hair_q:
        cy, cx = hair_q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if outfit_min_y <= ny < hair_max_y and 0 <= nx < FRAME and grid[ny][nx] is not None and owner[ny][nx] is None:
                k = grid[ny][nx]
                if k in hair_strong or k in {'dark_0', 'dark_1', 'dark_2', 'dark_3'} or (k in slate_set and not slate_is_outfit(nx, ny)):
                    if dname == 'down' and ny >= 33 and 23 <= nx <= 40:
                        continue
                    if dname == 'right' and ny >= 32 and 31 <= nx <= 38:
                        continue
                    if dname == 'left' and ny >= 32 and 25 <= nx <= 32:
                        continue
                    owner[ny][nx] = 'hair'
                    hair_q.append((ny, nx))

    # Bước 3: Gán mọi pixel viền (ink_0/ink_1) & dark_* còn sót theo láng giềng
    for _ in range(10):
        changed = False
        new_owner = [row[:] for row in owner]
        for y in range(FRAME):
            for x in range(FRAME):
                if grid[y][x] is None or owner[y][x] is not None:
                    continue
                nbrs = []
                for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                    if 0 <= ny < FRAME and 0 <= nx < FRAME and owner[ny][nx] is not None:
                        nbrs.append(owner[ny][nx])
                if not nbrs:
                    continue
                if is_in_hand_zone(dname, x, y) and 'body' in nbrs and 'outfit' not in nbrs:
                    new_owner[y][x] = 'body'
                elif 'outfit' in nbrs and (y >= 34 and dname != 'up'):
                    new_owner[y][x] = 'outfit'
                elif 'hair' in nbrs and y < hair_max_y:
                    if 'outfit' in nbrs and nbrs.count('outfit') >= 3 and y >= outfit_min_y + 2:
                        new_owner[y][x] = 'outfit'
                    else:
                        new_owner[y][x] = 'hair'
                elif 'outfit' in nbrs:
                    new_owner[y][x] = 'outfit'
                else:
                    new_owner[y][x] = 'body'
                changed = True
        owner = new_owner
        if not changed:
            break

    for y in range(FRAME):
        for x in range(FRAME):
            if grid[y][x] is not None and owner[y][x] is None:
                owner[y][x] = 'hair' if y < outfit_min_y else 'outfit'

    return owner


def build_base_body_grid(variant, dname, comp_grid, r3_body_grid=None):
    """Tạo lớp body giải phẫu mượt mà, có viền 1-px gọn bên ngoài, nằm trọn trong silhouette composite."""
    s0, s1, s2, s3 = ('mskin_0', 'mskin_1', 'mskin_2', 'mskin_3') if variant == 'male' else ('fskin_0', 'fskin_1', 'fskin_2', 'fskin_3')

    if variant == 'male' and dname == 'down' and r3_body_grid is not None:
        body = [[None] * FRAME for _ in range(FRAME)]
        for y in range(FRAME):
            for x in range(FRAME):
                if comp_grid[y][x] is not None and r3_body_grid[y][x] is not None:
                    k = r3_body_grid[y][x]
                    # Làm sạch hạt sạn nhỏ trong vùng trán & ngực/đùi của r3_body
                    if 10 <= y <= 16 and 28 <= x <= 35 and k not in {'mskin_1', 'mskin_2', 'mskin_3'}:
                        k = 'mskin_3' if x <= 33 else 'mskin_2'
                    elif 27 <= y <= 40 and 27 <= x <= 36 and k not in {'mskin_1', 'mskin_2', 'mskin_3'}:
                        k = 'mskin_3' if x <= 34 else 'mskin_2'
                    body[y][x] = k
        return body

    part = [[None] * FRAME for _ in range(FRAME)]  # 'skin' | 'under'

    def mark_oval(cx, cy, rx, ry, kind='skin'):
        for y in range(FRAME):
            for x in range(FRAME):
                if comp_grid[y][x] is None:
                    continue
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0:
                    part[y][x] = kind

    def mark_rect(x0, y0, x1, y1, kind='skin'):
        for y in range(max(0, y0), min(FRAME, y1 + 1)):
            for x in range(max(0, x0), min(FRAME, x1 + 1)):
                if comp_grid[y][x] is not None:
                    part[y][x] = kind

    is_f = (variant == 'female')
    hy = 18.5 if not is_f else 19.5

    if dname in ('down', 'up'):
        # Đầu trọc oval thanh thoát + đôi tai gọn
        mark_oval(31.5, hy, 5.7 if not is_f else 5.5, 7.0, 'skin')
        mark_rect(25, int(hy + 1), 26, int(hy + 3), 'skin')
        mark_rect(37, int(hy + 1), 38, int(hy + 3), 'skin')
        # Cổ gọn
        mark_rect(30, int(hy + 6), 33, 28, 'skin')
        # Vai bo tròn tự nhiên
        mark_oval(31.5, 29.0, 7.2 if not is_f else 6.5, 2.7, 'skin')
        # Thân trên thanh mảnh
        for y in range(28, 43):
            if is_f:
                hw = 4.8 if y < 34 else (4.1 if y < 38 else 4.9)
            else:
                hw = 5.4 if y < 36 else 4.9
            mark_rect(int(round(31.5 - hw)), y, int(round(31.5 + hw)), y, 'skin')
        # Hai cánh tay đầy đặn tự nhiên (rộng 3.5-4 px để có da sáng giữa hai mép viền)
        for y in range(29, 43):
            t = (y - 29) / 13.0
            ax_l = int(round((24.8 if not is_f else 25.4) - t * (3.2 if not is_f else 4.2)))
            ax_r = int(round((38.2 if not is_f else 37.6) + t * (3.2 if not is_f else 4.2)))
            mark_rect(ax_l - 2, y, ax_l + 1, y, 'skin')
            mark_rect(ax_r - 1, y, ax_r + 2, y, 'skin')
        # Đùi & chân thon đến đế bàn chân (y=60)
        mark_rect(27, 42, 30, 59, 'skin')
        mark_rect(33, 42, 36, 59, 'skin')
        mark_rect(26, 58, 30, 60, 'skin')
        mark_rect(33, 58, 37, 60, 'skin')
        # Nội y trắng thanh lịch
        if is_f:
            mark_rect(28, 31, 35, 34, 'under')
        mark_rect(27, 41, 36, 45, 'under')
    else:
        dir_sign = 1 if dname == 'right' else -1
        hcx = 34.0 if dname == 'right' else 29.0
        tcx = 33 if dname == 'right' else 30
        mark_oval(hcx, hy, 5.2, 6.8, 'skin')
        mark_rect(tcx - 1, int(hy + 6), tcx + 1, 28, 'skin')
        mark_oval(tcx, 29.5, 4.2 if not is_f else 3.9, 2.5, 'skin')
        mark_rect(tcx - 3, 29, tcx + 3, 44, 'skin')
        mark_rect(tcx - 1, 30, tcx + 1, 43, 'skin')
        mark_rect(tcx - 2, 44, tcx + 2, 59, 'skin')
        fx0 = tcx - 2 if dir_sign > 0 else tcx - 3
        fx1 = tcx + 3 if dir_sign > 0 else tcx + 2
        mark_rect(fx0, 58, fx1, 60, 'skin')
        if is_f:
            mark_rect(tcx - 2, 31, tcx + 2, 34, 'under')
        mark_rect(tcx - 2, 41, tcx + 2, 45, 'under')

    # Tô bóng mượt (nắng trên-trái) + sinh viền ấm đậm gọn quanh chu vi ngoài (giống r3_body)
    body = [[None] * FRAME for _ in range(FRAME)]
    for y in range(FRAME):
        for x in range(FRAME):
            kind = part[y][x]
            if kind is None:
                continue
            is_border = any(
                not (0 <= ny < FRAME and 0 <= nx < FRAME and part[ny][nx] is not None)
                for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1))
            )
            if is_border:
                body[y][x] = 'ink_1' if kind == 'under' else 'brow_0'
            elif kind == 'under':
                right_edge = (x + 2 >= FRAME or part[y][x + 2] is None)
                body[y][x] = 'linen_1' if right_edge else 'linen_2'
            else:
                right_edge = (x + 2 >= FRAME or part[y][x + 2] is None)
                under_chin = (25 <= y <= 27)
                if under_chin:
                    body[y][x] = s1
                elif right_edge:
                    body[y][x] = s2
                else:
                    body[y][x] = s3

    return body


def build_three_layers(variant, dname, comp_grid, r3_body_grid=None):
    """Tách thành 3 ảnh RGBA (body, outfit, hair) sao cho ghép lên khớp 0 pixel lệch."""
    owner = classify_visible_owners(variant, dname, comp_grid)

    body_grid = build_base_body_grid(variant, dname, comp_grid, r3_body_grid=r3_body_grid)
    outfit_grid = [[None] * FRAME for _ in range(FRAME)]
    hair_grid = [[None] * FRAME for _ in range(FRAME)]

    for y in range(FRAME):
        for x in range(FRAME):
            k = comp_grid[y][x]
            if k is None:
                continue
            ow = owner[y][x]
            if ow == 'body':
                body_grid[y][x] = k
            elif ow == 'outfit':
                outfit_grid[y][x] = k
            elif ow == 'hair':
                hair_grid[y][x] = k

    # Điền phần vai/cổ/lưng áo BÊN DƯỚI tóc trên lớp outfit (chỉ ở ô hair != None -> 0 px lệch!)
    for y in range(26, 47):
        for x in range(FRAME):
            if hair_grid[y][x] is None:
                continue
            if dname == 'up':
                # Cổ áo & vai bo mềm tự nhiên khi nhìn từ sau lưng
                if y == 27:
                    half_w = 3.5
                elif y == 28:
                    half_w = 5.2
                elif y == 29:
                    half_w = 6.5
                elif y < 35:
                    half_w = 7.4
                else:
                    half_w = 8.0
                if 27 <= y <= 45 and abs(x - 31.5) <= half_w:
                    if y == 27 or abs(x - 31.5) >= half_w - 0.8:
                        outfit_grid[y][x] = 'ink_0'
                    elif y == 28 and abs(x - 31.5) <= 2.5:
                        outfit_grid[y][x] = 'linen_1' if variant == 'male' else 'red_0'
                    elif y == 28 or abs(x - 31.5) >= half_w - 1.8:
                        outfit_grid[y][x] = 'red_1'
                    else:
                        outfit_grid[y][x] = 'red_2'
            elif dname == 'down':
                if 27 <= y <= 35 and (23 <= x <= 29 or 34 <= x <= 40):
                    has_in = any(
                        outfit_grid[y][xx] is not None
                        for xx in (range(x + 1, min(FRAME, x + 5)) if x < 32 else range(max(0, x - 4), x))
                    )
                    has_dn = any(outfit_grid[yy][x] is not None for yy in range(y + 1, min(FRAME, y + 5)))
                    if has_in and has_dn:
                        outfit_grid[y][x] = 'red_1'
            else:
                if 27 <= y <= 35:
                    has_dn = any(outfit_grid[yy][x] is not None for yy in range(y + 1, min(FRAME, y + 5)))
                    has_sd = any(outfit_grid[y][xx] is not None for xx in range(max(0, x - 3), min(FRAME, x + 4)))
                    if has_dn and has_sd:
                        outfit_grid[y][x] = 'red_1'

    body_im = grid_to_image(body_grid)
    outfit_im = grid_to_image(outfit_grid)
    hair_im = grid_to_image(hair_grid)
    comp_im = grid_to_image(comp_grid)

    shadow = foot_shadow_img(PIVOT[0], PIVOT[1], rx=9.0 if variant == 'male' else 9.5, ry=2.2)
    b_with_sh = shadow.copy()
    b_with_sh.alpha_composite(body_im)
    c_with_sh = shadow.copy()
    c_with_sh.alpha_composite(comp_im)

    rebuilt = b_with_sh.copy()
    rebuilt.alpha_composite(outfit_im)
    rebuilt.alpha_composite(hair_im)
    diff = np.abs(np.array(rebuilt, dtype=int) - np.array(c_with_sh, dtype=int)).max(axis=2)
    n_diff = int((diff > 0).sum())
    assert n_diff == 0, f'{variant}_{dname}: lệch {n_diff} pixel khi ghép 3 lớp!'

    return {'body': b_with_sh, 'outfit': outfit_im, 'hair': hair_im, 'full': rebuilt}


def check_no_soft_pixels(im):
    allowed = {0, 255, SHADOW_RGBA[3]}
    alphas = set(np.unique(np.array(im)[:, :, 3]).tolist())
    bad = alphas - allowed
    if bad:
        raise ValueError(f'Có pixel bán trong suốt không hợp lệ: {sorted(bad)}')


def make_strip(frames):
    sheet = Image.new('RGBA', (FRAME * len(frames), FRAME), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sheet.alpha_composite(f, (i * FRAME, 0))
    return sheet


# --- Nền cỏ & đất xem thử (nhất quán với bang-mau.png & hero_idle.py) ---
def tile_grass(seed):
    rnd = random.Random(seed)
    t = Image.new('RGBA', (32, 32), proj_rgba('grass_2'))
    p = t.load()
    for _ in range(28):
        p[rnd.randrange(32), rnd.randrange(32)] = proj_rgba('grass_1')
    for _ in range(18):
        p[rnd.randrange(32), rnd.randrange(32)] = proj_rgba('grass_3')
    for _ in range(5):
        x, y = rnd.randrange(1, 30), rnd.randrange(2, 31)
        p[x, y] = proj_rgba('grass_3')
        p[x, y - 1] = proj_rgba('grass_4')
        p[x + 1, y - 1] = proj_rgba('grass_4')
        if y + 1 < 32:
            p[x, y + 1] = proj_rgba('grass_1')
    return t


def tile_dirt(seed):
    rnd = random.Random(seed)
    t = Image.new('RGBA', (32, 32), proj_rgba('earth_2'))
    p = t.load()
    for _ in range(30):
        p[rnd.randrange(32), rnd.randrange(32)] = proj_rgba('earth_1')
    for _ in range(14):
        p[rnd.randrange(32), rnd.randrange(32)] = proj_rgba('earth_3')
    for _ in range(3):
        x, y = rnd.randrange(1, 30), rnd.randrange(1, 30)
        p[x, y] = proj_rgba('earth_4')
        p[x + 1, y] = proj_rgba('earth_3')
        p[x, y + 1] = proj_rgba('earth_1')
        p[x + 1, y + 1] = proj_rgba('earth_1')
    return t


def ground_mixed(w, h, seed):
    g = Image.new('RGBA', (w, h))
    half = w // 2
    for ty in range(0, h, 32):
        for tx in range(0, w, 32):
            maker = tile_grass if tx < half else tile_dirt
            g.alpha_composite(maker(seed + tx * 7 + ty * 13), (tx, ty))
    return g


def checker(w, h):
    g = Image.new('RGBA', (w, h))
    d = ImageDraw.Draw(g)
    for y in range(0, h, 4):
        for x in range(0, w, 4):
            d.rectangle(
                (x, y, x + 3, y + 3),
                fill=PROJ_PALETTE['stone_3'] if (x + y) // 4 % 2 else PROJ_PALETTE['stone_4'],
            )
    return g


def export_preview(all_frames, path, scale=6):
    cell_w, row_h = 96, 80
    w = cell_w * 4
    base = Image.new('RGBA', (w, row_h * 4), proj_rgba('ink_0'))
    for r, vname in enumerate(('male', 'female')):
        g = ground_mixed(w, row_h, 11 + r * 101)
        frames = all_frames[vname]
        for i, dname in enumerate(DIRS):
            g.alpha_composite(frames[dname]['full'], (i * cell_w + 48 - PIVOT[0], 72 - PIVOT[1]))
        base.alpha_composite(g, (0, r * row_h))
    for r, vname in enumerate(('male', 'female')):
        g = checker(w, row_h)
        d = all_frames[vname]['down']
        parts = [d['body'], d['outfit'], d['hair'], d['full']]
        for i, im in enumerate(parts):
            g.alpha_composite(im, (i * cell_w + 48 - PIVOT[0], 72 - PIVOT[1]))
        base.alpha_composite(g, (0, (2 + r) * row_h))

    big = base.resize((w * scale, base.height * scale), Image.Resampling.NEAREST).convert('RGB')
    dr = ImageDraw.Draw(big)
    f = font(30)
    labels = [
        ['down', 'up', 'right', 'left'],
        ['down', 'up', 'right', 'left'],
        ['thân', 'áo + giày', 'tóc', 'ghép 3 lớp'],
        ['thân', 'áo + giày', 'tóc', 'ghép 3 lớp'],
    ]
    titles = ['Nam 64x64 · cỏ/đất', 'Nữ 64x64 · cỏ/đất', 'Tách 3 lớp Nam', 'Tách 3 lớp Nữ']
    for r in range(4):
        for i, t in enumerate(labels[r]):
            txt = f'{titles[r]} · {t}' if i == 0 else t
            x, y = i * cell_w * scale + 10, r * row_h * scale + 6
            bb = dr.textbbox((x, y), txt, font=f)
            dr.rectangle((bb[0] - 4, bb[1] - 3, bb[2] + 4, bb[3] + 3), fill=PROJ_PALETTE['ink_0'])
            dr.text((x, y), txt, font=f, fill=PROJ_PALETTE['sun_3'])
    path.parent.mkdir(parents=True, exist_ok=True)
    big.save(path)


def export_variant(out_dir, prefix, frames):
    sheets = {k: make_strip([frames[d][k] for d in DIRS]) for k in ('body', 'outfit', 'hair', 'full')}
    names = {
        'body': f'{prefix}_body_idle.png',
        'outfit': f'{prefix}_outfit_idle.png',
        'hair': f'{prefix}_hair_idle.png',
        'full': f'{prefix}_idle.png',
    }
    for k, im in sheets.items():
        check_no_soft_pixels(im)
        assert im.size == (FRAME * 4, FRAME), im.size
        im.save(out_dir / names[k])
    rebuilt = sheets['body'].copy()
    rebuilt.alpha_composite(sheets['outfit'])
    rebuilt.alpha_composite(sheets['hair'])
    diff = int((np.abs(np.array(rebuilt, dtype=int) - np.array(sheets['full'], dtype=int)).max(axis=2) > 0).sum())
    assert diff == 0, f'{prefix}: strip 256x64 lệch {diff} px!'
    return names


def main():
    img = Image.open(REF_PATH).convert('RGB')
    arr = np.array(img)

    y0, y1, x0, x1 = R3_BODY_CELL
    r3_rgba = extract_fg_rgba(arr[y0:y1, x0:x1].copy(), is_checker=True)
    r3_body_grid = downsample_keys(r3_rgba, MALE_KEYS, scale=5.0, pivot_x=32, bottom_y=61, dir_name='down')

    all_frames = {'male': {}, 'female': {}}
    for name, (y0, y1, x0, x1) in CELLS.items():
        variant, dname = name.split('_')
        crop = arr[y0:y1, x0:x1].copy()
        rgba = extract_fg_rgba(crop, shadow_y=302, is_checker=False)
        pal_keys = MALE_KEYS if variant == 'male' else FEMALE_KEYS
        head_keys = None if variant == 'male' else FEMALE_HEAD_KEYS
        raw_grid = downsample_keys(
            rgba, pal_keys, head_keys=head_keys,
            scale=5.0, pivot_x=PIVOT[0], bottom_y=PIVOT[1], dir_name=dname,
        )
        polished = polish_composite(name, raw_grid)
        layers = build_three_layers(
            variant, dname, polished,
            r3_body_grid=r3_body_grid if (variant == 'male' and dname == 'down') else None,
        )
        all_frames[variant][dname] = layers
        comp_a = np.array(layers['full'])[:, :, 3] == 255
        ys, xs = np.where(comp_a)
        print(f'{name:14s}: w={xs.max()-xs.min()+1:2d}, h={ys.max()-ys.min()+1:2d}, y=[{ys.min():2d}..{ys.max():2d}]')

    OUT_SPRITES.mkdir(parents=True, exist_ok=True)
    male_names = export_variant(OUT_SPRITES, 'hero_male', all_frames['male'])
    female_names = export_variant(OUT_SPRITES, 'hero_female', all_frames['female'])
    default_names = export_variant(OUT_SPRITES, 'hero', all_frames['male'])

    meta = {
        'frameWidth': FRAME,
        'frameHeight': FRAME,
        'frames': {d: i for i, d in enumerate(DIRS)},
        'defaultVariant': 'male',
        'layers': [default_names['body'], default_names['outfit'], default_names['hair']],
        'layerOrder': 'body -> outfit -> hair (vẽ từ dưới lên)',
        'composite': default_names['full'],
        'variants': {
            'male': {
                'label': 'Nam Tu Tiên',
                'layers': [male_names['body'], male_names['outfit'], male_names['hair']],
                'composite': male_names['full'],
            },
            'female': {
                'label': 'Nữ Tu Tiên',
                'layers': [female_names['body'], female_names['outfit'], female_names['hair']],
                'composite': female_names['full'],
            },
        },
        'pivot': {'x': PIVOT[0], 'y': PIVOT[1]},
        'origin': {'x': PIVOT[0] / FRAME, 'y': PIVOT[1] / FRAME},
        'note': 'Khung 64x64 tách & dọn pixel trực tiếp từ ảnh mẫu. Đặt điểm chân tại (ôX*32+16, ôY*32+28). Phóng to số nguyên, pixelArt: true.',
    }
    (OUT_SPRITES / 'hero_idle.json').write_text(
        json.dumps(meta, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )

    export_preview(all_frames, OUT_PREVIEW, scale=6)
    print('Exported 12 sprites + hero_idle.json +', OUT_PREVIEW)


if __name__ == '__main__':
    main()
