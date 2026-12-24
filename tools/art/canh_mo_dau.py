"""Vẽ cảnh mở đầu (phố đêm sau mưa, người đi bộ, xe tải) bằng code, chỉ dùng màu trong palette.json.

    python3 tools/art/canh_mo_dau.py

Ra assets/intro/street.png, walker.png (4 khung bước, quay phải), truck.png (đầu xe quay trái).
"""

import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets/intro"
PALETTE = json.loads((ROOT / "game/src/data/palette.json").read_text())
WIDTH, HEIGHT = 640, 220
#: Mép trên của vỉa hè, lòng đường.
WALK_Y, ROAD_Y = 138, 160


def rgba(name: str, alpha: int = 255) -> tuple[int, int, int, int]:
    return (*bytes.fromhex(PALETTE[name][1:]), alpha)


class Pen:
    def __init__(self, width: int, height: int):
        self.a = np.zeros((height, width, 4), np.uint8)

    def rect(self, x: int, y: int, w: int, h: int, name: str) -> "Pen":
        self.a[max(0, y) : max(0, y + h), max(0, x) : max(0, x + w)] = rgba(name)
        return self

    def save(self, name: str) -> None:
        Image.fromarray(self.a).save(OUT / name)


def buildings(pen: Pen, seed: int, base: int, heights: tuple[int, int], wall: str, edge: str, lit: float) -> None:
    rng = np.random.default_rng(seed)
    x = -int(rng.integers(0, 20))
    while x < WIDTH:
        w = int(rng.integers(38, 74))
        h = int(rng.integers(*heights))
        pen.rect(x, base - h, w - 2, h, wall).rect(x, base - h, w - 2, 2, edge).rect(x, base - h, 1, h, edge)
        if rng.random() < 0.6:
            pen.rect(x + 8, base - h - 8, 12, 8, wall).rect(x + 8, base - h - 8, 12, 1, edge)
        for wy in range(base - h + 8, base - 10, 11):
            for wx in range(x + 6, x + w - 9, 9):
                roll = rng.random()
                pen.rect(wx, wy, 5, 6, ("sun_1" if roll < lit * 0.6 else "sun_0") if roll < lit else "ink_0")
        x += w


def shopfront(pen: Pen, x: int, w: int, awning: str, glow: str) -> None:
    pen.rect(x, 84, w, WALK_Y - 84, "ink_2").rect(x, 84, w, 1, "ink_3")
    pen.rect(x + 5, 102, w - 28, 30, glow).rect(x + 5, 102, w - 28, 2, "sun_3")
    for sx in range(x + 9, x + w - 28, 11):
        pen.rect(sx, 114, 7, 18, "sun_0").rect(sx + 1, 110, 5, 4, "crimson_2").rect(sx, 122, 7, 1, "wood_1")
    pen.rect(x + w - 19, 102, 14, WALK_Y - 102, "wood_0").rect(x + w - 17, 105, 10, 18, "sun_1").rect(x + w - 9, 122, 2, 2, "brass_2")
    for i in range(0, w, 8):
        pen.rect(x + i, 92, min(8, w - i), 8, awning if i % 16 else "linen_2").rect(x + i, 100, min(8, w - i), 1, "ink_1")
    pen.rect(x, 91, w, 1, "ink_1")


def street() -> None:
    pen = Pen(WIDTH, HEIGHT)
    for y, name in ((0, "ink_0"), (26, "stone_0"), (58, "water_0"), (92, "water_1")):
        pen.rect(0, y, WIDTH, HEIGHT - y, name)
    # Rìa hai dải trời chấm xen kẽ cho mềm.
    for y, name in ((26, "stone_0"), (58, "water_0"), (92, "water_1")):
        for k, gap in ((1, 2), (2, 2), (3, 4), (5, 4), (8, 8)):
            pen.a[y - k, (k % 2) :: gap] = rgba(name)
    buildings(pen, 3, WALK_Y, (64, 108), "stone_0", "stone_1", 0.10)
    buildings(pen, 9, WALK_Y, (34, 74), "ink_1", "ink_2", 0.24)
    shopfront(pen, 44, 112, "crimson_2", "sun_2")
    shopfront(pen, 420, 96, "aura_0", "sun_2")

    # Vỉa hè lát gạch, bó vỉa, lòng đường ướt.
    pen.rect(0, WALK_Y, WIDTH, ROAD_Y - WALK_Y, "stone_2").rect(0, WALK_Y, WIDTH, 2, "stone_1")
    for x in range(0, WIDTH, 20):
        pen.rect(x, WALK_Y + 2, 1, 9, "stone_1").rect(x + 10, WALK_Y + 11, 1, 8, "stone_1")
    pen.rect(0, WALK_Y + 10, WIDTH, 1, "stone_1").rect(0, ROAD_Y - 4, WIDTH, 2, "stone_3").rect(0, ROAD_Y - 2, WIDTH, 3, "stone_0")
    pen.rect(0, ROAD_Y + 1, WIDTH, HEIGHT - ROAD_Y, "stone_0")
    rng = np.random.default_rng(1)
    for _ in range(420):
        x, y = int(rng.integers(0, WIDTH)), int(rng.integers(ROAD_Y + 2, HEIGHT))
        pen.rect(x, y, int(rng.integers(2, 9)), 1, "stone_1" if rng.random() < 0.7 else "ink_1")
    for x in range(10, WIDTH, 70):
        pen.rect(x, 192, 38, 3, "linen_0")
    # Vạch qua đường ngay chỗ người đi bộ băng qua.
    for i in range(5):
        pen.rect(292 + i * 15 - i, ROAD_Y + 6 + i * 11, 74 - i, 5, "linen_1")

    # Đèn đường và vệt sáng in xuống mặt đường ướt.
    for x in (30, 214, 398, 582):
        pen.rect(x, 52, 3, WALK_Y - 46, "ink_1").rect(x, 52, 1, WALK_Y - 46, "ink_3").rect(x - 2, WALK_Y + 4, 7, 4, "ink_1")
        pen.rect(x - 16, 50, 19, 3, "ink_1").rect(x - 18, 53, 10, 3, "sun_3").rect(x - 17, 56, 8, 1, "sun_2")
        reflect(pen, rng, x - 13, 15, "sun_1", "sun_0")
    for x, w in ((58, 72), (434, 60)):
        for dx in range(6, w, 14):
            reflect(pen, rng, x + dx, 7, "sun_0", "leather_1")
    pen.save("street.png")


def reflect(pen: Pen, rng: np.random.Generator, x: int, wide: int, near: str, far: str) -> None:
    for y in range(ROAD_Y + 2, HEIGHT - 6, 2):
        part = (y - ROAD_Y) / (HEIGHT - ROAD_Y)
        if rng.random() < part * 0.75:
            continue
        w = max(2, int(wide * (1 - part * 0.7) * (0.5 + rng.random() * 0.6)))
        pen.rect(x - w // 2 + int(rng.integers(-1, 2)), y, w, 1, near if part < 0.4 else far)


UPPER = [
    ".....hhhhhh.....",
    "....hhhhhhhh....",
    "...hhhhhhhhhh...",
    "...hhhhhhsshh...",
    "...hhhhhssssh...",
    "...hhhhsssossk..",
    "...hhhkssssssk..",
    "....hhksssssk...",
    ".....kksssss....",
    "....jjjkkkk.....",
    "...jjjjjwjjj....",
    "..bbjjjjwjjjj...",
    "..bbjjjjwjjjj...",
    ".bbbjJjjwjjJj...",
    ".bbbjJjjjjjJjj..",
    ".bbbjJjjjjjjJjjp",
    ".bbbjjJjjjjjjsPP",
    ".bbbjjJjjjjjssPP",
    "..bbjjjJJjjjj.p.",
    "..bbjjjjjjjjj...",
    "...jjjjjjjjjj...",
    "...JJJJJJJJJJ...",
]
KEY = {
    "h": "hair_0", "s": "skin_2", "k": "skin_1", "o": "ink_0", "j": "water_1", "J": "water_0", "w": "linen_2",
    "b": "leather_1", "p": "aura_2", "P": "aura_3",
}


def walker() -> None:
    """Người trẻ mặc áo khoác, đeo ba lô, vừa đi vừa nhìn điện thoại."""
    pen = Pen(24 * 4, 46)
    # Độ lệch bàn chân trước và sau trong bốn khung.
    for frame, (front, back, bob) in enumerate(((5, -5, 0), (1, -1, 1), (-5, 5, 0), (-1, 1, 1))):
        left = frame * 24 + 3
        for leg, tone in ((back, "ink_1"), (front, "stone_1")):
            for i in range(16):
                x = left + 6 + round(leg * i / 15)
                lift = 1 if leg < 0 and i > 11 else 0
                pen.rect(x, 24 + i - lift, 4, 1, tone)
            x = left + 6 + leg
            pen.rect(x, 40 - (leg < 0), 6, 3, "linen_1").rect(x, 42 - (leg < 0), 6, 1, "ink_0")
        for y, row in enumerate(UPPER):
            for x, ch in enumerate(row):
                if ch in KEY:
                    pen.a[y + 2 + bob, left + x] = rgba(KEY[ch])
    solid = np.pad(pen.a[..., 3] > 0, 1)
    around = solid[:-2, 1:-1] | solid[2:, 1:-1] | solid[1:-1, :-2] | solid[1:-1, 2:]
    pen.a[around & ~solid[1:-1, 1:-1]] = rgba("ink_0")
    pen.save("walker.png")


def truck() -> None:
    """Xe tải nhìn ngang, đầu xe bên trái."""
    pen = Pen(196, 92)
    pen.rect(58, 4, 136, 68, "ink_0").rect(59, 5, 134, 66, "stone_2").rect(59, 5, 134, 3, "stone_4").rect(59, 62, 134, 9, "stone_1")
    for x in range(70, 192, 12):
        pen.rect(x, 9, 1, 52, "stone_1").rect(x + 1, 9, 1, 52, "stone_3")
    pen.rect(59, 30, 134, 10, "crimson_2").rect(59, 30, 134, 1, "crimson_3")
    # Cabin
    pen.rect(6, 22, 52, 52, "ink_0")
    for i in range(12):
        pen.a[22 + i, 6 : 6 + (12 - i) // 2] = 0
    pen.rect(8, 34, 49, 38, "crimson_1").rect(14, 24, 43, 10, "crimson_1").rect(14, 24, 43, 2, "crimson_3").rect(8, 48, 49, 2, "crimson_3")
    pen.rect(12, 28, 20, 18, "ink_0").rect(14, 29, 17, 16, "water_0").rect(16, 30, 4, 8, "water_2").rect(21, 30, 2, 5, "water_2")
    pen.rect(36, 28, 16, 18, "ink_0").rect(37, 29, 14, 16, "water_0").rect(39, 30, 3, 9, "water_1").rect(34, 28, 1, 42, "crimson_0")
    pen.rect(47, 52, 5, 2, "stone_4").rect(3, 66, 56, 8, "ink_0").rect(4, 67, 54, 5, "stone_3").rect(4, 67, 54, 1, "stone_4")
    pen.rect(5, 53, 7, 9, "ink_0").rect(4, 54, 7, 7, "sun_3").rect(3, 55, 2, 5, "danger_4").rect(6, 62, 5, 3, "danger_2")
    pen.rect(0, 74, 194, 5, "ink_0").rect(58, 72, 136, 3, "stone_0")
    ys, xs = np.mgrid[0:92, 0:196] + 0.5
    for cx in (28, 128, 160):
        d = np.hypot(xs - cx, ys - 78)
        for r, name in ((13, "ink_0"), (11, "ink_1"), (6, "stone_2"), (4.5, "stone_3"), (2, "ink_1")):
            pen.a[d < r] = rgba(name)
    pen.save("truck.png")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    street()
    walker()
    truck()
