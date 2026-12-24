"""Vẽ đồ vật của nhiệm vụ C1-07 đến C1-10 và linh khuyển non (hình tạm) bằng code, chỉ dùng màu trong palette.json.

    python3 tools/art/rung_bien_gioi.py

Ra assets/world/forest_props.png + forest_props.json (cùng cấu trúc với quest_props.json)
và assets/sprites/linh_khuyen_non.png (đổi màu từ soi_hoang.png, cùng cách xếp khung).
"""

import numpy as np
from PIL import Image

from hang_tan_tu import ROCK, ROOT, Pen, outline, paint, rgba, rock_level, small, write_atlas

#: Lông xanh thẫm, mắt và chóp đuôi ngả màu ngọc: yêu thú đã nhiễm linh khí. Màu báo đòn giữ nguyên của sói.
HOUND = {
    "stone_1": "water_1", "leather_0": "water_0", "cloth_0": "water_2", "linen_0": "aura_2", "linen_2": "aura_3",
}
HOUND_EYES = "aura_3"


def boulder(width: int, height: int, seed: int) -> np.ndarray:
    """Tảng đá đứng, đỉnh tròn, chân bám cỏ."""
    ys, xs = np.mgrid[0:height, 0:width] + 0.5
    cx, base = width / 2, height - 4
    mask = (np.abs(xs - cx) / (width / 2 - 2)) ** 3 + np.clip((base - ys) / (base - 2), 0, 1) ** 3 < 1
    mask &= ys < base + 1.5 - ((xs - cx) / (width / 2)) ** 2 * 3
    art = np.zeros((height, width, 4), np.uint8)
    level = rock_level(width, height, 7, seed) + 0.5 - (xs - cx) / width * 1.6
    art[mask] = paint(level, ROCK)[mask]
    rng = np.random.default_rng(seed)
    for x in range(3, width - 3):
        column = np.flatnonzero(mask[:, x])
        for y in column[: int(rng.integers(1, 5))]:
            art[y, x] = rgba(["grass_3", "grass_2", "grass_1"][min(2, y - column[0])])
        if rng.random() < 0.5:
            art[column[-1] - int(rng.integers(0, 3)) : column[-1] + 1, x] = rgba("grass_1")
    return art


def carved_stone() -> np.ndarray:
    """Mười hai vạch khắc: mười vạch liền, hai vạch cuối đứt quãng."""
    art = boulder(48, 44, 12)
    pen = Pen(48, 44)
    pen.a = art
    for i in range(12):
        x, y = 11 + i % 6 * 5, 13 + i // 6 * 11
        for dy in range(8):
            if i >= 10 and dy in (3, 4):
                continue
            pen.rect(x, y + dy, 2, 1, "ink_0").rect(x + 2, y + dy, 1, 1, "stone_4")
    return outline(pen.a)


def slashed_stone() -> np.ndarray:
    """Tảng đá có một vết chém dài, thẳng, ăn sâu."""
    pen = Pen(46, 38)
    pen.a = boulder(46, 38, 23)
    for i in range(27):
        x, y = 9 + i, 27 - round(i * 0.62)
        thick = 3 if 6 < i < 21 else 2
        pen.rect(x, y, 1, thick, "ink_0").rect(x, y + thick, 1, 1, "stone_4")
    for i in range(9):
        pen.rect(24 + i, 25 - i // 2, 1, 2, "ink_0").rect(24 + i, 27 - i // 2, 1, 1, "stone_4")
    return outline(pen.a)


def old_camp() -> np.ndarray:
    """Đống tro cũ quây đá, một mảnh áo rách vắt bên cạnh."""
    pen = Pen(48, 28)
    pen.oval(22, 16, 13, 7, "stone_0").oval(22, 16, 10, 5, "stone_2").oval(20, 15, 6, 3, "stone_3")
    for x, y, w in ((15, 13, 12), (18, 17, 11)):
        pen.rect(x, y, w, 2, "ink_0").rect(x + 1, y, w - 3, 1, "wood_0")
    for i in range(9):
        a = i * 2 * np.pi / 9 + 0.2
        x, y = 22 + 14 * np.cos(a), 16 + 8 * np.sin(a)
        pen.oval(x, y + 1, 3.4, 2.6, "stone_1").oval(x, y, 3.2, 2.2, "stone_3").oval(x - 0.8, y - 0.7, 1.4, 0.8, "stone_4")
    pen.rows(35, 14, ["..rrr......", ".rtttrr....", "rttrttsr...", ".rtrrtssr..", "..srssr.s..", "...s..s...."], {"r": "dye_2", "t": "dye_3", "s": "dye_1"})
    return outline(pen.a)


def chest(opened: bool) -> np.ndarray:
    pen = Pen(36, 32)
    if opened:
        pen.rect(4, 3, 28, 12, "wood_1").rect(5, 4, 26, 9, "wood_0").rect(4, 3, 28, 2, "wood_3")
        pen.rect(4, 15, 28, 13, "wood_2").rect(5, 14, 26, 5, "ink_0")
    else:
        pen.rect(5, 7, 26, 1, "wood_3").rect(4, 8, 28, 8, "wood_2").rect(4, 8, 28, 2, "wood_3").rect(4, 16, 28, 12, "wood_2")
        pen.rect(4, 15, 28, 1, "ink_1")
    pen.rect(4, 22, 28, 1, "wood_0").rect(4, 27, 28, 1, "wood_0").rect(5, 20, 9, 1, "wood_3").rect(20, 25, 8, 1, "wood_3")
    top = 19 if opened else 8
    for x in (7, 26):
        pen.rect(x, top, 3, 28 - top, "brass_1").rect(x, top, 1, 28 - top, "brass_3")
        if opened:
            pen.rect(x, 3, 3, 11, "brass_0")
    if not opened:
        pen.rect(15, 13, 6, 7, "brass_2").rect(15, 13, 6, 1, "brass_3").rect(17, 16, 2, 2, "ink_0")
    for x in (3, 12, 29):
        pen.rect(x, 27, 3, 2, "grass_1").rect(x + 1, 26, 1, 1, "grass_3")
    return outline(pen.a)


def claw_marks() -> np.ndarray:
    """Thân cây đổ chắn lối, ba vết cào lớn ăn vào gỗ."""
    pen = Pen(104, 46)
    pen.oval(52, 40, 50, 5, "ink_1", 70)
    for x in range(6, 92):
        top = 14 + round(np.sin(x / 13) * 1.5)
        pen.rect(x, top, 1, 25, "wood_1").rect(x, top, 1, 3, "wood_3").rect(x, top + 3, 1, 6, "wood_2").rect(x, top + 20, 1, 5, "wood_0")
        if x % 7 < 3:
            pen.rect(x, top + 11 + x % 5, 1, 2, "wood_0")
        if x % 11 < 5:
            pen.rect(x, top - 1, 1, 3, "grass_2").rect(x, top - 1, 1, 1, "grass_3")
    pen.oval(93, 26, 7, 12.5, "wood_1").oval(93, 26, 5.4, 10.5, "wood_3").oval(93, 26, 3.6, 7.5, "wood_2").oval(93, 26, 1.8, 4, "wood_3")
    pen.rect(20, 5, 5, 11, "wood_1").rect(20, 5, 2, 11, "wood_3").rect(64, 7, 4, 9, "wood_1").rect(64, 7, 1, 9, "wood_3")
    for k in range(4):
        for i in range(19):
            x, y = 36 + k * 8 + i // 3, 16 + i
            pen.rect(x, y, 3 if 3 < i < 14 else 2, 1, "ink_0").rect(x + 3, y, 1, 1, "earth_4")
    return outline(pen.a)


HERB = [
    ".........a......",
    "....ll..aha..l..",
    "...lhgl..g.lhl..",
    "..lhggl..glhgl..",
    "..lggdl.lgggl...",
    "...ldg.lhgdl.ll.",
    "ll..dgllggl.lhgl",
    "lhl..dggd..lhggl",
    "lggl..gd..lggdl.",
    ".lggd.gd.dgdl...",
    "..lgddgdddd.....",
    "....ddgdd.......",
    "......dd........",
]
LEAF = ["......hh.", "....hggh.", "...hgghd.", "..hgwgd..", "..ggwgd..", ".hgwgd...", ".gwgd....", ".dgd.....", "d........"]
MAP = [
    "eeeeeeeeeeee",
    "elllllllllle",
    ".ellgglllle.",
    ".elgllrlle..",
    ".ellrrllle..",
    ".elrlllgle..",
    "ellrllgglle.",
    "ellxllllllle",
    "eeeeeeeeeeee",
]
SCROLL = [
    "...bbbbbbo..",
    "..bllllllbo.",
    "..blaalallo.",
    "..bllllllo..",
    "..blalaalo..",
    "..bllllll...",
    "..blaalko...",
    ".bllllok....",
    ".bllako.....",
    "..kok.......",
]
JADE = ["...rr...", "...rr...", "..gggg..", ".ghhaag.", "ghhaaadg", "ghaaaadg", "gaaadddg", ".gaaddg.", "..gddg..", "...gg..."]


def props() -> list[tuple[str, np.ndarray, tuple[int, int]]]:
    herb = small(HERB, l="grass_2", h="grass_4", g="grass_3", d="grass_1", a="danger_3")
    return [
        ("fallen_tree", claw_marks(), (52, 38)),
        ("carved_stone", carved_stone(), (24, 39)),
        ("slashed_stone", slashed_stone(), (23, 33)),
        ("old_camp", old_camp(), (22, 18)),
        ("chest", chest(False), (18, 28)),
        ("chest_open", chest(True), (18, 28)),
        ("herb", herb, (8, 13)),
        ("herb_leaf", small(LEAF, h="grass_4", g="grass_3", w="linen_2", d="grass_1"), (5, 9)),
        ("rough_map", small(MAP, e="earth_2", l="earth_4", g="grass_2", r="leather_1", x="crimson_2"), (7, 9)),
        ("burnt_scroll", small(SCROLL, b="earth_2", l="earth_4", a="leather_1", o="danger_0", k="ink_0"), (6, 10)),
        ("jade_shard", small(JADE, r="crimson_2", g="aura_0", h="aura_3", a="aura_2", d="aura_1"), (5, 10)),
    ]


def hound() -> None:
    art = np.array(Image.open(ROOT / "assets/sprites/soi_hoang.png").convert("RGBA"))
    out = art.copy()
    for old, new in HOUND.items():
        out[(art[..., :3] == rgba(old)[:3]).all(-1), :3] = rgba(new)[:3]
    # Mắt sói là vài pixel đỏ tươi, đục hẳn; vệt đỏ mờ là hiệu ứng báo đòn nên để nguyên.
    r, g, b, a = (art[..., i].astype(int) for i in range(4))
    out[(r > 200) & (g < 120) & (b < 125) & (a == 255), :3] = rgba(HOUND_EYES)[:3]
    Image.fromarray(out).save(ROOT / "assets/sprites/linh_khuyen_non.png")


if __name__ == "__main__":
    write_atlas("forest_props", props())
    hound()
