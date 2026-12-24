"""Dọn sprite sheet đi bộ 4 hướng của nb3-pixel-character-craft (CC0) thành nhân vật Kiếm Khách.

    git clone https://github.com/cayden970207/nb3-pixel-character-craft <thư mục nb3>
    python3 tools/art/kiem_khach_walk.py <thư mục nb3>

Bản gốc có hơn 7000 màu do ảnh AI thu nhỏ; ở đây gom về 48 màu cho nét sạch.
Mỗi hàng một hướng, xếp theo thứ tự hướng của game: xuống, lên, phải, trái.
"""

import sys
from pathlib import Path

from PIL import Image

CELL, FRAMES, COLORS = 64, 8, 48
SOURCE_ROWS = {"down": 0, "right": 1, "up": 2, "left": 3}
ORDER = ("down", "up", "right", "left")


def main() -> None:
    source = Path(sys.argv[1]) / "samples/topdown4/cn_wuxia_studio_64_walk_4dir.png"
    target = Path(__file__).resolve().parents[2] / "assets/sprites/kiem_khach_walk.png"
    sheet = Image.open(source).convert("RGBA")
    alpha = sheet.getchannel("A")
    # Tô vùng trong suốt bằng đen để nó chỉ chiếm một màu trong bảng.
    flat = Image.new("RGB", sheet.size)
    flat.paste(sheet, mask=alpha)
    clean = flat.quantize(COLORS, method=Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE).convert("RGBA")
    clean.putalpha(alpha)
    clean = Image.composite(clean, Image.new("RGBA", sheet.size), alpha)
    out = Image.new("RGBA", (CELL * FRAMES, CELL * len(ORDER)))
    for row, facing in enumerate(ORDER):
        top = SOURCE_ROWS[facing] * CELL
        out.paste(clean.crop((0, top, CELL * FRAMES, top + CELL)), (0, row * CELL))
    out.save(target)
    print(f"{target.name}: {out.size}, {len(out.getcolors(1 << 16))} màu")


if __name__ == "__main__":
    main()
