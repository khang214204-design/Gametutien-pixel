"""Vẽ hang tán tu và đồ vật của nhiệm vụ C1-01 đến C1-03 bằng code, chỉ dùng màu trong palette.json.

    python3 tools/art/hang_tan_tu.py

Ra assets/world/cave.png + cave.json (bộ gạch 16 px, cùng cấu trúc với terrain.json)
và assets/world/quest_props.png + quest_props.json (đạo cụ, cùng cấu trúc với props.json).
Mặt đá lặp theo mảng 64x64 nên nền hang không lộ ô vuông.
"""

import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets/world"
PALETTE = json.loads((ROOT / "game/src/data/palette.json").read_text())
TILE, PATCH, PER_ROW = 16, 64, 16
EDGES = ["nw", "n", "ne", "w", "center", "e", "sw", "s", "se", "in_nw", "in_ne", "in_sw", "in_se"]

ROCK = ("ink_0", "stone_0", "stone_1", "stone_2", "stone_3", "stone_4")
FLOOR = ("stone_0", "stone_1", "stone_2", "stone_2", "dye_2", "stone_3")


def rgba(name: str, alpha: int = 255) -> tuple[int, int, int, int]:
    return (*bytes.fromhex(PALETTE[name][1:]), alpha)


# --- Mặt đá ---


def cells(width: int, height: int, count: int, seed: int, stretch: float = 1.0, wrap_y: bool = True):
    """Chia mảng thành các phiến đá: số phiến, khoảng cách tới khe nứt, độ lệch so với tâm phiến."""
    rng = np.random.default_rng(seed)
    points = rng.random((count, 2)) * (width, height)
    ys, xs = np.mgrid[0:height, 0:width] + 0.5
    best = np.full((height, width), np.inf)
    second = best.copy()
    owner = np.zeros((height, width), int)
    off = np.zeros((height, width, 2))
    for i, (px, py) in enumerate(points):
        dx = (xs - px + width / 2) % width - width / 2
        dy = ys - py
        if wrap_y:
            dy = (dy + height / 2) % height - height / 2
        d = np.hypot(dx * stretch, dy)
        near = d < best
        second = np.where(near, best, np.minimum(second, d))
        owner = np.where(near, i, owner)
        off[near] = np.stack([dx * stretch, dy], -1)[near]
        best = np.where(near, d, best)
    return owner, second - best, off, rng


def paint(level: np.ndarray, ramp: tuple[str, ...]) -> np.ndarray:
    table = np.array([rgba(name) for name in ramp], np.uint8)
    return table[np.clip(np.round(level), 0, len(ramp) - 1).astype(int)]


def floor_patch() -> np.ndarray:
    owner, gap, off, rng = cells(PATCH, PATCH, 15, 5)
    tone = rng.choice([1.9, 2.3, 2.7, 3.2], 15)[owner]
    level = tone + np.where(off.sum(-1) < -9, 0.8, 0) - np.where(off.sum(-1) > 11, 0.7, 0)
    level[gap < 1.1] = 1
    level += (rng.random(level.shape) < 0.05) * 1.2 - (rng.random(level.shape) < 0.06) * 1.0
    return paint(level, FLOOR)


def rock_level(width: int, height: int, count: int, seed: int, wrap_y: bool = False) -> np.ndarray:
    """Vách đá dựng: phiến dọc, sáng ở mép trái trên, tối ở mép phải dưới."""
    owner, gap, off, rng = cells(width, height, count, seed, 1.7, wrap_y)
    level = rng.choice([1.9, 2.3, 2.8], count)[owner] - (off[..., 0] + off[..., 1] * 0.8) / 11
    level[gap < 1.5] = 0.6
    return level + (rng.random(level.shape) < 0.05) * 0.8 - (rng.random(level.shape) < 0.05) * 0.8


def face_patch() -> np.ndarray:
    level = rock_level(PATCH, PATCH, 20, 12)
    rows = np.arange(PATCH)[:, None]
    level += np.where(rows < 4, 1.5, 0) - np.where(rows > 52, (rows - 52) / 9, 0) - 0.2
    art = paint(level, ROCK)
    rng = np.random.default_rng(8)
    # Rêu bám ở gờ trên và rủ xuống từng vệt.
    for x in range(PATCH):
        drop = int(rng.integers(1, 5)) + (int(rng.integers(3, 12)) if rng.random() < 0.16 else 0)
        for y in range(drop):
            if rng.random() < 0.72:
                art[y, x] = rgba(["grass_3", "grass_2", "grass_1", "grass_0"][min(3, y * 4 // (drop + 1))])
    return art


def wall_tiles() -> dict[str, np.ndarray]:
    """Phần đỉnh vách: gần như đen, viền đá sáng ở mép giáp nền hang."""
    rng = np.random.default_rng(3)
    base = np.zeros((TILE, TILE, 4), np.uint8)
    base[:] = rgba("ink_0")
    for _ in range(5):
        y, x = rng.integers(1, 15, 2)
        base[y, x : x + 3] = rgba("stone_0")
    out = {}
    for name in EDGES:
        art = base.copy()
        ys, xs = np.mgrid[0:TILE, 0:TILE]
        far = np.full((TILE, TILE), 99.0)
        if name.startswith("in_"):
            cx = 0 if name.endswith("w") else TILE
            cy = 0 if name[3] == "n" else TILE
            far = np.hypot(xs + 0.5 - cx, ys + 0.5 - cy)
        elif name != "center":
            if "n" in name:
                far = np.minimum(far, ys)
            if "s" in name:
                far = np.minimum(far, TILE - 1 - ys)
            if "w" in name:
                far = np.minimum(far, xs)
            if "e" in name:
                far = np.minimum(far, TILE - 1 - xs)
        rough = far + rng.random((TILE, TILE)) * 1.6
        art[rough < 6.5] = rgba("stone_0")
        art[rough < 4.6] = rgba("stone_1")
        art[rough < 3.0] = rgba("stone_2")
        art[rough < 1.5] = rgba("stone_3")
        out[name] = art
    return out


def floor_decals() -> list[np.ndarray]:
    def blank() -> np.ndarray:
        return np.zeros((TILE, TILE, 4), np.uint8)

    pebbles, moss, crack, drops = blank(), blank(), blank(), blank()
    for x, y in ((3, 5), (9, 11), (11, 4)):
        pebbles[y, x : x + 3] = rgba("stone_4")
        pebbles[y + 1, x : x + 3] = rgba("stone_1")
        pebbles[y + 2, x : x + 4] = rgba("stone_0")
    rng = np.random.default_rng(4)
    for _ in range(46):
        a, r = rng.random() * 6.3, rng.random() * 6
        moss[int(8 + r * np.sin(a) * 0.7), int(8 + r * np.cos(a))] = rgba(rng.choice(["grass_1", "grass_2", "grass_0"]))
    for i, (x, y) in enumerate(((2, 9), (3, 8), (4, 8), (5, 7), (6, 7), (7, 8), (8, 8), (9, 7), (10, 6), (11, 6), (12, 5), (8, 9), (9, 10))):
        crack[y, x] = rgba("ink_0" if i % 4 else "stone_0")
    for x, y in ((4, 6), (10, 9)):
        drops[y, x : x + 4] = rgba("water_2")
        drops[y + 1, x - 1 : x + 5] = rgba("water_1")
        drops[y, x + 1] = rgba("water_3")
    return [pebbles, moss, crack, drops, moss[:, ::-1]]


def build_tiles() -> None:
    tiles: list[np.ndarray] = []

    def add(images: list[np.ndarray]) -> list[int]:
        start = len(tiles)
        tiles.extend(images)
        return list(range(start, len(tiles)))

    def cut(patch: np.ndarray) -> list[np.ndarray]:
        return [patch[y : y + TILE, x : x + TILE] for y in range(0, PATCH, TILE) for x in range(0, PATCH, TILE)]

    walls = wall_tiles()
    index = {
        "cave_floor": add(cut(floor_patch())),
        "cave_face": add(cut(face_patch())),
        "decal_cave": add(floor_decals()),
        "cave_wall": dict(zip(EDGES, add([walls[name] for name in EDGES]))),
    }
    rows = -(-len(tiles) // PER_ROW)
    sheet = np.zeros((rows * TILE, PER_ROW * TILE, 4), np.uint8)
    for i, tile in enumerate(tiles):
        y, x = i // PER_ROW * TILE, i % PER_ROW * TILE
        sheet[y : y + TILE, x : x + TILE] = tile
    Image.fromarray(sheet).save(OUT / "cave.png")
    write_json(OUT / "cave.json", {"tileSize": TILE, "count": len(tiles), "tiles": index})


# --- Đạo cụ ---


class Pen:
    def __init__(self, width: int, height: int):
        self.a = np.zeros((height, width, 4), np.uint8)

    def rect(self, x: int, y: int, w: int, h: int, name: str) -> "Pen":
        self.a[max(0, y) : max(0, y + h), max(0, x) : max(0, x + w)] = rgba(name)
        return self

    def oval(self, cx: float, cy: float, rx: float, ry: float, name: str, alpha: int = 255) -> "Pen":
        ys, xs = np.mgrid[0 : self.a.shape[0], 0 : self.a.shape[1]] + 0.5
        self.a[((xs - cx) / rx) ** 2 + ((ys - cy) / ry) ** 2 <= 1] = rgba(name, alpha)
        return self

    def rows(self, x: int, y: int, art: list[str], key: dict[str, str]) -> "Pen":
        for dy, row in enumerate(art):
            for dx, ch in enumerate(row):
                if ch in key:
                    self.a[y + dy, x + dx] = rgba(key[ch])
        return self


def outline(art: np.ndarray, name: str = "ink_1") -> np.ndarray:
    """Viền tối 1 px quanh hình, để vật tách khỏi nền."""
    solid = np.pad(art[..., 3] > 200, 1)
    around = solid[:-2, 1:-1] | solid[2:, 1:-1] | solid[1:-1, :-2] | solid[1:-1, 2:]
    out = art.copy()
    out[around & ~solid[1:-1, 1:-1]] = rgba(name)
    return out


def cave_mouth() -> np.ndarray:
    """Gò đá phủ rêu có cửa hang tối, nhìn từ phía trước."""
    w, h = 150, 116
    level = rock_level(w, h, 46, 21)
    ys, xs = np.mgrid[0:h, 0:w] + 0.5
    rng = np.random.default_rng(6)
    bumps = np.interp(np.arange(w), np.linspace(0, w, 16), rng.random(16) * 11)
    top = 7 + bumps + np.abs(np.arange(w) - w / 2) ** 2.3 / 330
    art = paint(level + np.where(ys < top + 5, 1.5, 0) - np.where(ys > h - 16, 0.8, 0), ROCK)
    art[(ys < top) | (ys > h - 6 - np.abs(xs - w / 2) * 0.05)] = 0
    # Cửa hang: vòm lệch, trong tối dần.
    arch = np.hypot((xs - 75) / 27, np.minimum(0, ys - 72) / 34)
    rough = arch + (rng.random((h, w)) - 0.5) * 0.05
    inside = (rough < 1) & (ys < h - 7)
    art[(rough < 1.13) & (ys < h - 7)] = rgba("stone_0")
    art[inside] = rgba("ink_0")
    ground = inside & (ys > h - 22 + np.abs(xs - 75) * 0.2)
    art[ground] = rgba("stone_0")
    art[ground & (ys > h - 14)] = rgba("stone_1")
    # Cỏ và rêu trên đỉnh, dây leo rủ trước cửa.
    for x in range(w):
        start = int(top[x])
        drop = 3 + int(rng.integers(0, 6)) + (int(rng.integers(6, 22)) if rng.random() < 0.14 else 0)
        for y in range(start, min(h - 8, start + drop)):
            if art[y, x, 3] and rng.random() < 0.85:
                art[y, x] = rgba(["grass_4", "grass_3", "grass_2", "grass_1", "grass_0"][min(4, (y - start) // 2)])
    for x in range(50, 101, 5):
        x += int(rng.integers(-2, 3))
        start = int(72 - 34 * np.sqrt(max(0, 1 - ((x - 75) / 27) ** 2)))
        for y in range(start - 3, start + int(rng.integers(4, 15))):
            art[y, x] = rgba("grass_1" if y % 3 else "grass_3")
    return outline(art)


BONE = {"#": "ink_1", "w": "linen_3", "b": "linen_2", "d": "linen_0", "o": "ink_0", "r": "dye_2", "s": "dye_1", "t": "dye_3", "g": "brass_1"}
SKELETON = [
    "..........wwwwww............",
    ".........wbbbbbbw...........",
    "........wbbbbbbbbd..........",
    "........wboobboobd..........",
    "........wboobboobd..........",
    "........dbbbddbbbd..........",
    ".........dbwbwbwd...........",
    "..........ddddd.............",
    "........tt.dbd.tt...........",
    "......ttrrrwbwrrrtt.........",
    ".....trrrbbbwbbbrrrt........",
    ".....trr.d.dbd.d.rrs........",
    ".....trrbbbbwbbbbrrs........",
    "....trrr.d.dbd.d.rrrs.......",
    "....trrsbbbbwbbb.srrs.......",
    "....tbds..ddbdd..sbds.......",
    "....tbdrr..dbd..rrbds.......",
    ".....bdrrgggggggrrbd........",
    ".....bdrrrrrrrrrrrbd........",
    "......bbdrrsrrrsrdbb........",
    "......trrrrrsrrrrrrrstt.....",
    ".....trrrrrrrsrrrrrrrrsbbd..",
    "....trrrsrrrrrrssrrrrrsdbbb.",
    "...tbbbrrssrrrrrrsssrrs.ddd.",
    "..dbbddrrrrsssssssrrrss.....",
    "...ddd.ssssssssssssss.......",
]


def grave() -> np.ndarray:
    pen = Pen(44, 46)
    rng = np.random.default_rng(2)
    pen.rect(19, 4, 8, 30, "wood_2").rect(19, 4, 2, 30, "wood_3").rect(25, 4, 2, 30, "wood_0").rect(18, 3, 10, 2, "wood_1")
    for y in (9, 14, 19):
        pen.rect(22, y, 3, 1, "ink_1").rect(21, y + 2, 4, 1, "ink_1").rect(22, y + 1, 1, 1, "ink_1")
    pen.oval(22, 37, 20, 8, "earth_0").oval(22, 35, 18, 7, "earth_1")
    for _ in range(26):
        a, r = rng.random() * 6.3, np.sqrt(rng.random())
        x, y = 22 + r * 16 * np.cos(a), 35 + r * 5.5 * np.sin(a)
        size = 2.5 + rng.random() * 2
        pen.oval(x, y + 1, size, size * 0.75, "stone_0").oval(x, y, size, size * 0.7, "stone_2").oval(x - 0.6, y - 0.8, size * 0.55, size * 0.35, "stone_4")
    return outline(pen.a)


def broken_bow() -> np.ndarray:
    pen = Pen(42, 26)
    for cx, cy, rx, ry in ((21, 16, 15, 7), (32, 20, 5, 3), (9, 11, 4, 2)):
        pen.oval(cx, cy, rx, ry, "crimson_0", 190)
    pen.oval(20, 16, 9, 4, "crimson_1", 210)
    art = pen.a
    bow = Pen(42, 26)
    for i in range(15):
        y = 6 + round(9 * (1 - (i / 14) ** 2) * 0.9)
        bow.rect(4 + i, 20 - y, 2, 2, "wood_3").rect(4 + i, 22 - y, 2, 1, "wood_1")
        bow.rect(23 + i, 7 + round(i * i / 24), 2, 2, "wood_3").rect(23 + i, 9 + round(i * i / 24), 2, 1, "wood_1")
    for i in range(12):
        bow.rect(5 + i, 21 - i // 4, 1, 1, "linen_1").rect(26 + i, 18 + (i % 4 == 0), 1, 1, "linen_1")
    line = outline(bow.a)
    art[line[..., 3] > 0] = line[line[..., 3] > 0]
    return art


def footprints() -> np.ndarray:
    pen = Pen(40, 26)
    for x, y in ((6, 20), (13, 13), (22, 13), (29, 6)):
        pen.oval(x, y, 3, 2, "earth_0", 200).oval(x + 4, y - 2, 1.6, 1.3, "earth_0", 200)
    return pen.a


def spirit_spot() -> np.ndarray:
    """Điểm linh khí: khe đất sáng ngọc, tinh thể nhỏ mọc quanh."""
    pen = Pen(64, 44)
    pen.oval(32, 28, 30, 14, "aura_0", 90).oval(32, 28, 23, 10, "aura_1", 90).oval(32, 28, 15, 6.5, "aura_2", 100)
    for points in ([(32, 28), (24, 25), (17, 26), (9, 23)], [(32, 28), (40, 31), (47, 30), (55, 34)], [(32, 28), (35, 22), (42, 19)], [(32, 28), (27, 33), (20, 36)]):
        for (x0, y0), (x1, y1) in zip(points, points[1:]):
            for t in np.linspace(0, 1, 14):
                x, y = round(x0 + (x1 - x0) * t), round(y0 + (y1 - y0) * t)
                pen.rect(x, y + 1, 1, 1, "aura_1").rect(x, y, 1, 1, "aura_3")
    crystals = Pen(64, 44)
    for x, y, h in ((7, 24, 11), (12, 28, 7), (55, 30, 12), (50, 27, 7), (44, 40, 8), (19, 40, 7)):
        for i in range(h):
            half = min(2, i // 2, h - 1 - i + 1)
            crystals.rect(x - half, y - h + i, half * 2 + 1, 1, "aura_1").rect(x - half, y - h + i, max(1, half), 1, "aura_3")
            crystals.rect(x, y - h + i, 1, 1, "aura_2")
    line = outline(crystals.a, "aura_0")
    pen.a[line[..., 3] > 0] = line[line[..., 3] > 0]
    return pen.a


def mushrooms() -> np.ndarray:
    pen = Pen(28, 24)
    for x, y, r, h in ((9, 10, 6.5, 10), (19, 14, 5, 7), (4, 17, 3, 4)):
        pen.rect(x - 1, y, 3, h, "linen_1").rect(x + 1, y, 1, h, "linen_0")
        pen.oval(x + 0.5, y, r, r * 0.62, "aura_1").oval(x, y - 0.8, r * 0.75, r * 0.4, "aura_2").rect(x - 2, y - 2, 2, 1, "aura_3")
        pen.a[y + 1 : y + 5, x - 7 if x > 7 else 0 : x - 1] = np.where(pen.a[y + 1 : y + 5, x - 7 if x > 7 else 0 : x - 1, 3:] > 0, rgba("aura_0"), 0)
    return outline(pen.a)


def stalagmite(width: int, height: int, seed: int) -> np.ndarray:
    level = rock_level(width, height, 9, seed) + 0.5
    ys, xs = np.mgrid[0:height, 0:width] + 0.5
    art = np.zeros((height, width, 4), np.uint8)
    for cx, tall, wide in ((width * 0.42, height - 3, width * 0.3), (width * 0.74, height * 0.55, width * 0.2)):
        down = (ys - (height - 2 - tall)) / tall
        half = wide * np.clip(down, 0, 1) ** 0.75 + 0.6
        mask = (down > 0) & (np.abs(xs - cx) < half) & (ys < height - 1 - ((xs - cx) / wide) ** 2)
        shade = level - (xs - cx) / wide * 1.3
        art[mask] = paint(shade, ROCK)[mask]
    return outline(art)


def cushion() -> np.ndarray:
    """Bồ đoàn cói để ngồi thiền."""
    pen = Pen(36, 24)
    pen.oval(18, 14, 16, 8, "earth_1").oval(18, 11, 16, 8, "earth_3")
    for r, name in ((13, "earth_2"), (12, "earth_4"), (9, "earth_2"), (8, "earth_3"), (5, "earth_2"), (4, "earth_4")):
        pen.oval(18, 11, r, r / 2, name)
    return outline(pen.a)


def signpost() -> np.ndarray:
    pen = Pen(34, 38)
    pen.rect(15, 6, 4, 29, "wood_1").rect(15, 6, 1, 29, "wood_3").rect(18, 6, 1, 29, "wood_0")
    pen.rect(4, 8, 24, 10, "wood_2").rect(4, 8, 24, 1, "wood_3").rect(4, 17, 24, 1, "wood_0")
    for i in range(5):
        pen.rect(28 + i, 8 + i, 1, 10 - i * 2, "wood_2")
    for x in (8, 14, 20):
        pen.rect(x, 11, 4, 1, "ink_1").rect(x + 1, 13, 3, 1, "ink_1").rect(x + 1, 11, 1, 4, "ink_1")
    pen.oval(17, 35, 6, 2, "grass_1")
    return outline(pen.a)


BOOK = [
    "...cccccccc...",
    "..ceeeeeeeec..",
    "..celllllec.c.",
    ".ceeeeeeeeccc.",
    ".cellllec.cmm.",
    ".ceeeeeec.cmc.",
    "cceeeee.cccm..",
    "cmccccccccmc..",
    ".cmmmmmmmmc...",
    "..cccccccc....",
]
RING = [
    "....aa....",
    "...axxa...",
    "...axxa...",
    "..gbaabg..",
    ".gb....bg.",
    ".gb....bg.",
    ".gb....bg.",
    ".sgb..bgs.",
    "..sggggs..",
    "...ssss...",
]
BOTTLE = [
    "....cc....",
    "...cccc...",
    "....ww....",
    "....ww....",
    "...wbbd...",
    "..wbaabd..",
    ".wbaaaabd.",
    ".wbaaaabd.",
    ".wbbaabbd.",
    "..dbbbbd..",
    "...dddd...",
]
KNIFE = [
    "..........h",
    ".........hv",
    "........hvv",
    ".......hvvn",
    "......hvvn.",
    ".....hvvn..",
    "....hvvn...",
    "...bvnn....",
    "..tob......",
    ".tto.......",
    "tto........",
    "to.........",
]
BANDAGE = [
    "...ddddddd..",
    "..dwwwwwwwd.",
    ".dwddddwwwwd",
    ".dwdwwdwwwwd",
    ".dwdwddwwwed",
    ".dwdddwwwwed",
    "..dwwwwwwed.",
    "...dddddwwd.",
    ".......dwwed",
    "........dddd",
]
SMALL = {
    "c": "crimson_1", "e": "linen_2", "l": "ink_2", "m": "crimson_0", "a": "aura_1", "x": "aura_3", "g": "brass_2",
    "b": "brass_3", "s": "brass_0", "w": "linen_3", "d": "linen_0",
    "h": "stone_4", "v": "stone_3", "n": "stone_1", "t": "leather_2", "o": "leather_1",
}


def small(art: list[str], **swap: str) -> np.ndarray:
    pen = Pen(len(art[0]) + 2, len(art) + 2)
    return outline(pen.rows(1, 1, art, {**SMALL, **swap}).a)


def build_props() -> None:
    skeleton = Pen(30, 28).rows(1, 1, SKELETON, BONE).a
    #: Tên, hình, điểm chân.
    items = [
        ("cave_mouth", cave_mouth(), (75, 106)),
        ("skeleton", outline(skeleton), (14, 24)),
        ("grave", grave(), (22, 39)),
        ("broken_bow", broken_bow(), (21, 16)),
        ("footprints", footprints(), (20, 13)),
        ("spirit_spot", spirit_spot(), (32, 28)),
        ("mushrooms", mushrooms(), (12, 20)),
        ("stalagmite_large", stalagmite(34, 50, 31), (17, 46)),
        ("stalagmite_small", stalagmite(24, 28, 37), (12, 25)),
        ("cushion", cushion(), (18, 13)),
        ("signpost", signpost(), (17, 34)),
        ("book", small(BOOK), (8, 9)),
        ("ring", small(RING), (6, 9)),
        ("qi_bottle", small(BOTTLE, b="linen_2", a="aura_2", c="crimson_2"), (6, 10)),
        ("bandage", small(BANDAGE), (7, 10)),
        ("hunting_knife", small(KNIFE), (6, 12)),
    ]
    write_atlas("quest_props", items)


def write_atlas(sheet: str, items: list[tuple[str, np.ndarray, tuple[int, int]]]) -> None:
    """Xếp các đạo cụ vào một tấm hình kèm bảng khung."""
    width, x, y, line = 256, 0, 0, 0
    placed, frames = [], {}
    for name, art, pivot in sorted(items, key=lambda item: -item[1].shape[0]):
        h, w = art.shape[:2]
        if x + w > width:
            x, y, line = 0, y + line, 0
        placed.append((art, x, y))
        frames[name] = {"x": x, "y": y, "width": w, "height": h, "pivot": {"x": pivot[0], "y": pivot[1]}}
        x, line = x + w, max(line, h)
    atlas = np.zeros((y + line, width, 4), np.uint8)
    for art, px, py in placed:
        atlas[py : py + art.shape[0], px : px + art.shape[1]] = art
    Image.fromarray(atlas).save(OUT / f"{sheet}.png")
    write_json(OUT / f"{sheet}.json", {"frames": frames})


def write_json(path: Path, data: object) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    build_tiles()
    build_props()
