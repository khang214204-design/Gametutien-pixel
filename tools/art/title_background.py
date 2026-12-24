"""Đưa tranh nền tiêu đề về đúng pixel gốc.

    python3 tools/art/title_background.py <ảnh 2688x1512>

Trong ảnh tạo ra, mỗi pixel nghệ thuật rộng đúng 4x4 điểm. Lấy trung bình 2x2 điểm ở giữa mỗi ô để bỏ viền nhòe,
rồi gom về 255 màu cho file nhẹ. Kết quả: assets/title/thung_lung.png, 672x378.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

BLOCK = 4


def main() -> None:
    image = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(np.uint16)
    height, width, _ = image.shape
    if width % BLOCK or height % BLOCK:
        raise SystemExit(f"Kích thước {width}x{height} không chia hết cho {BLOCK}")
    core = sum(image[y::BLOCK, x::BLOCK] for y in (1, 2) for x in (1, 2)) // 4
    small = Image.fromarray(core.astype(np.uint8))
    small = small.quantize(255, method=Image.Quantize.MEDIANCUT, kmeans=2, dither=Image.Dither.NONE)
    target = Path(__file__).resolve().parents[2] / "assets/title/thung_lung.png"
    small.save(target, optimize=True)
    print(target.name, small.size, target.stat().st_size)


if __name__ == "__main__":
    main()
