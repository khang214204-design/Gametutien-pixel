"""Đưa đồ hoạ của kho Du-an-1 sang game này: chọn hình, đổi màu, xếp lại sheet.

    python3 tools/art/nhap_du_an_1.py <thư mục Du-an-1>

Bộ gạch và đạo cụ gốc vẽ cho cảnh đêm nên được đổi từng màu sang bảng màu chung (cảnh chiều nắng).
Nhà và đền phóng 2 lần bằng Scale2x để cửa vừa tầm nhân vật 45-58 px mà nét vẫn mịn.
"""

import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PALETTE = json.loads((ROOT / "game/src/data/palette.json").read_text())

GROUND = {
    "0c1a19": "grass_1", "122623": "grass_2", "19342e": "grass_2", "22463d": "grass_3", "2d5b4e": "grass_3",
    "3c7460": "grass_4",
    "181312": "earth_0", "261e1b": "earth_1", "362b25": "earth_2", "493a31": "earth_2", "5e4c40": "earth_3",
    "26241f": "earth_1", "363128": "earth_2", "4a4033": "earth_3",
    "07141f": "water_1", "0e2434": "water_1", "173a4f": "water_2", "265870": "water_2", "4b8fa3": "water_3",
    "86cbd6": "water_3",
    "07111a": "grass_0",
    "1b110d": "wood_0", "2d1d15": "wood_0", "432c20": "wood_1", "5d3e2d": "wood_2", "7a543d": "wood_3",
}
PROPS = {
    # Tán lá
    "081414": "ink_1", "091513": "grass_0", "0f2220": "grass_0", "122923": "grass_0", "18352f": "grass_1",
    "1e4236": "grass_1", "234b40": "grass_1", "2f614d": "grass_2", "326656": "grass_2", "468567": "grass_3",
    "47856e": "grass_3",
    # Gỗ
    "160e0b": "ink_1", "291a13": "wood_0", "3f291e": "wood_1", "593b2a": "wood_2", "78523b": "wood_3",
    "966c51": "wood_3",
    # Đá và ngói xám
    "07111a": "ink_1", "0c131c": "ink_1", "101720": "stone_0", "17222f": "stone_0", "1b2531": "stone_1",
    "243445": "stone_1", "293746": "stone_1", "364c62": "stone_2", "3c4e61": "stone_2", "516b85": "stone_3",
    "556b80": "stone_3", "7a91a6": "stone_4",
    # Tường vôi
    "2e3238": "cloth_0", "484d54": "cloth_1", "6c7276": "cloth_2", "919594": "linen_1", "babbb3": "linen_2",
    # Ngói ngọc, linh quang
    "091c1b": "ink_1", "12312d": "aura_0", "1e4c44": "aura_0", "2e6d61": "aura_1", "489685": "aura_2",
    "1a7365": "aura_1", "3ec9a7": "aura_2", "7fffd4": "aura_3", "d9fff2": "linen_3",
    # Sơn son, đèn
    "731d21": "crimson_1", "a83234": "crimson_2", "c94a4a": "crimson_3", "994613": "brass_1",
    "d97a24": "danger_2", "ffb347": "sun_1", "ffe296": "sun_2", "fff8de": "sun_3",
}

TILE, TILES_PER_ROW = 16, 16
EDGES = ["nw", "n", "ne", "w", "center", "e", "sw", "s", "se", "in_nw", "in_ne", "in_sw", "in_se"]
#: Bộ gạch tự nối mép: tên trong game -> chỉ số ô đầu tiên trong forest_tileset.
AUTOTILES = {"dirt": 16, "water": 48, "forest": 80}
SINGLES = {
    "grass": [0, 1, 2, 3], "meadow": [4, 5, 6, 7], "needles": [8, 9, 10, 11],
    "decal_grass": [96, 97, 98], "decal_forest": [99, 103, 104, 105, 106],
}
BRIDGE = [128, 129, 130, 131]

TREES = ["pine_small", "pine_medium", "pine_large", "bamboo_medium", "bamboo_large", "stump_mossy", "bush_dark",
         "bush_berry", "boulder_mossy"]
VILLAGE = {"village_house_small": 2, "stone_well": 1, "lantern_post_lit": 1, "herb_drying_rack": 1,
           "notice_board": 1, "wooden_table_tea": 1}
#: Quán trong làng: cùng hình nhà nhưng lợp ngói đỏ. Chỉ đổi màu phần mái, tính theo hàng pixel gốc.
SHOP_NAME, SHOP_ROOF_BOTTOM = "village_shop", 42
SHOP_ROOF = {"stone_0": "roof_0", "stone_1": "roof_1", "stone_2": "roof_2", "stone_3": "roof_3", "stone_4": "sun_1"}

#: Sói thường trong rừng: lông xám nâu, vuốt trắng, không mang linh quang.
WOLF_RAMP = ("ink_0", "stone_1", "leather_0", "cloth_0", "cloth_1", "linen_0", "linen_2")
#: Tiểu Vân là cô gái hái thuốc: thay áo lụa xanh trắng bằng vải mộc xanh lá.
HERBALIST_RAMP = ("grass_0", "grass_1", "grass_2", "cloth_2", "cloth_3", "linen_2")
#: Bà Từ là trưởng làng lớn tuổi (hình tạm): tóc bạc, áo vải nâu đỏ.
ELDER_HAIR = ("stone_2", "stone_3", "stone_4", "linen_2")
ELDER_ROBE = ("crimson_0", "leather_1", "leather_2", "cloth_1", "cloth_2", "linen_1")
#: Mộc Sinh là thợ săn lớn tuổi (hình tạm): tóc và râu bạc, áo da nâu, cung đeo sau lưng.
HUNTER_HAIR = ("stone_1", "stone_2", "stone_3", "stone_4", "linen_2")
HUNTER_LEATHER = ("leather_0", "leather_0", "leather_1", "leather_2", "leather_3")
HUNTER_COAT = ("leather_1", "cloth_0", "cloth_1", "cloth_1", "cloth_2")
HUNTER_BEARD = {21: (34, 38), 22: (34, 38), 23: (35, 38), 24: (36, 37), 25: (36, 36)}
#: Biểu tượng vật phẩm 16x16 lấy từ item_icons, theo thứ tự trong assets/ui/item_icons.png.
ITEM_ICONS = {"linh_thach": 0, "linh_khi": 3}


def rgb(name: str) -> tuple[int, int, int]:
    return tuple(bytes.fromhex(PALETTE[name][1:]))


def recolor(image: Image.Image, table: dict[str, str]) -> Image.Image:
    out = image.convert("RGBA")
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a == 0:
                px[x, y] = (0, 0, 0, 0)
                continue
            name = table.get(f"{r:02x}{g:02x}{b:02x}")
            if name is None:
                name = min(PALETTE, key=lambda n: sum((p - q) ** 2 for p, q in zip(rgb(n), (r, g, b))))
            px[x, y] = (*rgb(name), a)
    return out


def scale2x(image: Image.Image) -> Image.Image:
    """Phóng gấp đôi, chỉ bo các góc xiên; không sinh màu mới."""
    src = image.load()
    w, h = image.size
    out = Image.new("RGBA", (w * 2, h * 2))
    dst = out.load()
    for y in range(h):
        for x in range(w):
            p = src[x, y]
            up = src[x, y - 1] if y else p
            down = src[x, y + 1] if y < h - 1 else p
            left = src[x - 1, y] if x else p
            right = src[x + 1, y] if x < w - 1 else p
            smooth = up != down and left != right
            dst[2 * x, 2 * y] = left if smooth and left == up else p
            dst[2 * x + 1, 2 * y] = right if smooth and up == right else p
            dst[2 * x, 2 * y + 1] = left if smooth and left == down else p
            dst[2 * x + 1, 2 * y + 1] = right if smooth and down == right else p
    return out


def write_json(path: Path, data: object) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")


def build_terrain(source: Path, out: Path) -> None:
    sheet = Image.open(source / "tiles/forest_tileset.png").convert("RGBA")

    def cell(i: int) -> Image.Image:
        x, y = i % 16 * TILE, i // 16 * TILE
        return recolor(sheet.crop((x, y, x + TILE, y + TILE)), GROUND)

    tiles: list[Image.Image] = []
    index: dict[str, object] = {}

    def add(images: list[Image.Image]) -> list[int]:
        start = len(tiles)
        tiles.extend(images)
        return list(range(start, len(tiles)))

    for name, ids in SINGLES.items():
        index[name] = add([cell(i) for i in ids])
    for name, first in AUTOTILES.items():
        index[name] = dict(zip(EDGES, add([cell(first + k) for k in range(len(EDGES))])))
    # Cầu gốc chỉ cao 16 px, phóng đôi cho vừa đường đi: mỗi đoạn thành 2x2 ô.
    quads = []
    for i in BRIDGE:
        big = scale2x(cell(i))
        quads.append(add([big.crop((x, y, x + TILE, y + TILE)) for y in (0, TILE) for x in (0, TILE)]))
    index["bridge"] = dict(zip(("left", "mid_a", "mid_b", "right"), quads))

    rows = -(-len(tiles) // TILES_PER_ROW)
    image = Image.new("RGBA", (TILE * TILES_PER_ROW, TILE * rows))
    for i, tile in enumerate(tiles):
        image.paste(tile, (i % TILES_PER_ROW * TILE, i // TILES_PER_ROW * TILE))
    image.save(out / "terrain.png")
    write_json(out / "terrain.json", {"tileSize": TILE, "count": len(tiles), "tiles": index})


def shop_roof(house: Image.Image) -> Image.Image:
    out = house.copy()
    px = out.load()
    swap = {rgb(a): rgb(b) for a, b in SHOP_ROOF.items()}
    for y in range(SHOP_ROOF_BOTTOM):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            px[x, y] = (*swap.get((r, g, b), (r, g, b)), a)
    return out


def dye(image: Image.Image, ramp: tuple[str, ...], hues: tuple[int, int], floor: int = 0) -> Image.Image:
    """Nhuộm các pixel có sắc độ trong khoảng `hues` (độ) theo dải màu tối đến sáng."""
    out = image.convert("RGBA")
    hsv = out.convert("RGB").convert("HSV").load()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            h, s, _ = hsv[x, y]
            light = (r * 3 + g * 6 + b) // 10
            if a and s > 12 and light >= floor and hues[0] <= h * 360 // 255 <= hues[1]:
                step = min(len(ramp) - 1, (light - floor) * len(ramp) // (256 - floor))
                px[x, y] = (*rgb(ramp[step]), a)
    return out


def build_props(source: Path, out: Path) -> None:
    wanted = [("trees", name, 1) for name in TREES] + [("village_props", name, k) for name, k in VILLAGE.items()]
    sheets = {}
    for sheet in ("trees", "village_props"):
        meta = json.loads((source / f"props/{sheet}.json").read_text())
        sheets[sheet] = (Image.open(source / f"props/{sheet}.png").convert("RGBA"), {s["id"]: s for s in meta["sprites"]})
    width, x, y, line = 512, 0, 0, 0
    placed, frames = [], {}
    items = []
    for sheet, name, scale in wanted:
        image, meta = sheets[sheet]
        s = meta[name]
        art = recolor(image.crop((s["x"], s["y"], s["x"] + s["w"], s["y"] + s["h"])), PROPS)
        pivot = {k: v * scale for k, v in s["anchor"].items()}
        if name == "village_house_small":
            items.append((SHOP_NAME, scale2x(shop_roof(art)), pivot))
        items.append((name, scale2x(art) if scale == 2 else art, pivot))
    for name, art, pivot in sorted(items, key=lambda item: -item[1].height):
        if x + art.width > width:
            x, y, line = 0, y + line, 0
        placed.append((art, (x, y)))
        frames[name] = {"x": x, "y": y, "width": art.width, "height": art.height, "pivot": pivot}
        x, line = x + art.width, max(line, art.height)
    atlas = Image.new("RGBA", (width, y + line))
    for art, at in placed:
        atlas.paste(art, at)
    atlas.save(out / "props.png")
    write_json(out / "props.json", {"frames": frames})


def reorder_rows(source: Path, target: Path, cell: int) -> None:
    """Bản gốc xếp hàng xuống, phải, lên, trái; game dùng xuống, lên, phải, trái."""
    sheet = Image.open(source).convert("RGBA")
    out = Image.new("RGBA", sheet.size)
    for row, origin in enumerate((0, 2, 1, 3)):
        out.paste(sheet.crop((0, origin * cell, sheet.width, (origin + 1) * cell)), (0, row * cell))
    out.save(target)


def build_sprites(source: Path, out: Path) -> None:
    reorder_rows(source / "sprites/hero_attack.png", out / "kiem_khach_actions.png", 64)
    wolf = out / "soi_hoang.png"
    reorder_rows(source / "sprites/mob_wind_wolf.png", wolf, 64)
    dye(Image.open(wolf), WOLF_RAMP, (140, 260)).save(wolf)
    # Hàng đầu của sheet người hái thuốc: 4 khung trò chuyện, mặt quay về phía người chơi.
    talk = Image.open(source / "sprites/npc_herbalist_chat.png").convert("RGBA").crop((0, 0, 256, 64))
    dye(talk, HERBALIST_RAMP, (130, 230), floor=60).save(out / "tieu_van.png")
    build_elder(talk).save(out / "ba_tu.png")


def build_elder(talk: Image.Image) -> Image.Image:
    """Đổi dáng cô hái thuốc thành Bà Từ: tóc đen thành bạc, váy lụa thành áo vải."""
    src = talk.load()
    out = dye(talk, ELDER_ROBE, (130, 230), floor=60)
    px = out.load()
    for y in range(1, out.height - 1):
        for x in range(1, out.width - 1):
            r, g, b, a = src[x, y]
            light = (r * 3 + g * 6 + b) // 10
            edge = any(src[x + i, y + j][3] == 0 for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if not a or edge:
                continue
            if y < 40 and light < 90 and max(r, g, b) - min(r, g, b) < 70:
                px[x, y] = (*rgb(ELDER_HAIR[min(3, light // 18)]), 255)
            elif y > 25 and light > 215:
                px[x, y] = (*rgb("cloth_2" if light < 245 else "cloth_3"), 255)
    return out


def build_hunter(source: Path, out: Path) -> None:
    """Sửa một khung đứng của nb3 thành Mộc Sinh, rồi thêm nhịp thở thành 4 khung."""
    art = Image.open(source / "sprites/npc_scout_bow.png").convert("RGBA").crop((0, 0, 64, 64))
    hsv = art.convert("RGB").convert("HSV").load()
    src = art.load()
    body = Image.new("RGBA", (64, 64))
    px = body.load()

    def shade(ramp: tuple[str, ...], light: int, top: int) -> tuple[int, int, int]:
        return rgb(ramp[min(len(ramp) - 1, light * len(ramp) // top)])

    for y in range(1, 63):
        for x in range(1, 63):
            r, g, b, a = src[x, y]
            if not a:
                continue
            hue, sat, light = hsv[x, y]
            hue = hue * 360 // 255
            edge = any(src[x + i, y + j][3] == 0 for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            face = 33 <= x <= 39 and 15 <= y <= 22
            if edge and light < 40:
                tone = rgb("ink_1")
            elif hue < 40 and sat > 60 and light > 120:
                tone = rgb(min(("skin_0", "skin_1", "skin_2", "skin_3"), key=lambda n: abs(rgb(n)[1] - g + 24)))
            elif face:
                tone = rgb("ink_1" if light < 110 or 90 < hue < 200 else "linen_2")
            elif y < 23 or (x < 29 and y < 32):
                tone = shade(HUNTER_HAIR, light, 150)
            elif light > 130 and sat < 90:
                tone = shade(HUNTER_COAT, light - 130, 126)
            else:
                tone = shade(HUNTER_LEATHER, light, 140)
            px[x, y] = (*tone, 255)
    for y, (left, right) in HUNTER_BEARD.items():
        for x in range(left, right + 1):
            px[x, y] = (*rgb("linen_1" if (x + y) % 3 else "stone_4"), 255)

    frame = Image.new("RGBA", (64, 64))
    bow = frame.load()
    for y in range(9, 47):
        x = round(25 - 8 * (1 - ((y - 27.5) / 18.5) ** 2))
        for i, name in enumerate(("ink_1", "wood_3", "wood_1", "ink_1")):
            bow[x + i, y] = (*rgb(name), 255)
        if bow[27, y][3] == 0:
            bow[27, y] = (*rgb("linen_1"), 255)
    still = frame.copy()
    still.alpha_composite(body)
    # Hít vào: phần trên thắt lưng hạ 1 px, chân đứng yên.
    breath = still.copy()
    breath.paste((0, 0, 0, 0), (0, 0, 64, 32))
    breath.alpha_composite(still.crop((0, 0, 64, 32)), (0, 1))
    sheet = Image.new("RGBA", (256, 64))
    for i, pose in enumerate((still, still, breath, breath)):
        sheet.paste(pose, (i * 64, 0))
    sheet.save(out / "moc_sinh.png")


def build_icons(source: Path, out: Path) -> None:
    """Lấy phần hình bên trong khung vuông của biểu tượng để đặt lên nút tròn."""
    sheet = Image.open(source / "ui/skill_icons.png").convert("RGBA")
    result = Image.new("RGBA", (20 * 3, 20))
    for i, index in enumerate((0, 4, 5)):  # kiếm khí, thân pháp, linh hỏa
        icon = sheet.crop((index * 24 + 2, 2, index * 24 + 22, 22))
        px = icon.load()
        for y in range(20):
            for x in range(20):
                if max(px[x, y][:3]) < 60:
                    px[x, y] = (0, 0, 0, 0)
        result.paste(icon, (i * 20, 0))
    result.save(out / "action_icons.png")

    items = Image.open(source / "ui/item_icons.png").convert("RGBA")
    result = Image.new("RGBA", (16 * len(ITEM_ICONS), 16))
    for i, index in enumerate(ITEM_ICONS.values()):
        x, y = index % 8 * 16, index // 8 * 16
        result.paste(recolor(items.crop((x, y, x + 16, y + 16)), {}), (i * 16, 0))
    result.save(out / "item_icons.png")


def main() -> None:
    source = Path(sys.argv[1]) / "public/assets"
    world, sprites, ui = (ROOT / "assets" / name for name in ("world", "sprites", "ui"))
    for folder in (world, sprites, ui):
        folder.mkdir(parents=True, exist_ok=True)
    build_terrain(source, world)
    build_props(source, world)
    build_sprites(source, sprites)
    build_hunter(source, sprites)
    build_icons(source, ui)


if __name__ == "__main__":
    main()
