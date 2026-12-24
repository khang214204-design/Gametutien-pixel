"""Cắt ảnh nhân vật phụ do Gemini vẽ (2 hàng x 4 bản, nền hồng) thành sprite đứng thở 8 khung.

    python3 tools/art/nhan_vat_gemini.py <ảnh gốc> <tên sprite> [--height 56] [--blink 5]

Ảnh gốc phải theo lưới 256x192 pixel gốc như câu lệnh mẫu, tức mỗi bản nằm trong ô 64x96.
Các bản trong ảnh lệch nhau vài sắc độ nên không dùng thẳng làm hoạt hình (sẽ nhấp nháy):
lấy bản đầu làm hình chuẩn, chỉ mượn mắt nhắm ở bản `--blink`, còn nhịp thở thì tự dựng.
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
GRID_W, GRID_H = 64, 96
FRAME, FOOT, COLORS = 64, 61, 32
#: Vị trí mắt, miệng, thắt lưng theo tỉ lệ chiều cao nhân vật.
EYES, MOUTH, WAIST = (0.21, 0.27), (0.285, 0.36), 0.56
#: Thứ tự khung: thở ra, hít vào; khung cuối chớp mắt.
CYCLE = ("still", "still", "breath", "breath", "still", "still", "breath", "blink")


def read_cell(sheet: Image.Image, index: int) -> np.ndarray:
    """Đọc một bản về đúng lưới pixel gốc; nền hồng thành trong suốt."""
    w, h = sheet.width / 4, sheet.height / 2
    x, y = index % 4 * w, index // 4 * h
    # Phóng về bội số 9 rồi lấy trung vị phần giữa mỗi ô, bỏ mép bị nhòe.
    cell = sheet.resize((GRID_W * 9, GRID_H * 9), Image.Resampling.BOX, box=(x, y, x + w, y + h))
    blocks = np.asarray(cell).reshape(GRID_H, 9, GRID_W, 9, 3)[:, 2:7, :, 2:7]
    rgb = np.median(blocks.transpose(0, 2, 1, 3, 4).reshape(GRID_H, GRID_W, 25, 3), axis=2).astype(int)
    pink = np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1] > 60
    return np.dstack([rgb, np.where(pink, 0, 255)]).astype(np.uint8)


def shrink(cell: np.ndarray, height: int) -> np.ndarray:
    """Thu nhỏ: lấy màu chiếm nhiều chỗ nhất để giữ nét viền; riêng miệng và râu lấy màu trung bình cho khỏi đứt nét."""
    rows, _ = cell.shape[:2]
    width = round(GRID_W * height / rows / 2) * 2
    out = np.zeros((height, width, 4), np.uint8)
    for y in range(height):
        y0, y1 = y * rows / height, (y + 1) * rows / height
        for x in range(width):
            x0, x1 = x * GRID_W / width, (x + 1) * GRID_W / width
            parts = [
                ((min(y1, j + 1) - max(y0, j)) * (min(x1, i + 1) - max(x0, i)), cell[j, i, :3].astype(int), cell[j, i, 3])
                for j in range(int(y0), min(rows, int(np.ceil(y1))))
                for i in range(int(x0), min(GRID_W, int(np.ceil(x1))))
            ]
            solid = [(area, tone) for area, tone, alpha in parts if alpha]
            covered = sum(area for area, _ in solid)
            if covered * 2 < sum(part[0] for part in parts):
                continue
            if height * MOUTH[0] <= y < height * MOUTH[1]:
                tone = sum(area * tone for area, tone in solid) / covered
            else:
                def weight(tone: np.ndarray) -> float:
                    near = sum(area for area, other in solid if np.abs(other - tone).sum() < 70)
                    return near * (1.25 if tone.sum() < 200 else 1)
                tone = max((tone for _, tone in solid), key=weight)
            out[y, x] = (*np.round(tone).astype(int), 255)
    return out


def main() -> None:
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("source", type=Path)
    args.add_argument("name")
    args.add_argument("--height", type=int, default=56)
    args.add_argument("--blink", type=int, default=5, help="bản nhắm mắt, đếm từ 0")
    opt = args.parse_args()

    sheet = Image.open(opt.source).convert("RGB")
    cells = [read_cell(sheet, i) for i in (0, opt.blink)]
    rows = np.flatnonzero(cells[0][..., 3].any(axis=1))
    still, closed = (shrink(cell[rows[0]:rows[-1] + 1], opt.height) for cell in cells)
    height, width = still.shape[:2]

    blink = still.copy()
    top, bottom = (round(height * part) for part in EYES)
    skin = slice(width // 2 - 6, width // 2 + 6)
    blink[top:bottom, skin] = closed[top:bottom, skin]

    # Hít vào: phần trên thắt lưng hạ 1 px, chân đứng yên.
    def inhale(pose: np.ndarray) -> np.ndarray:
        waist = round(height * WAIST)
        out = pose.copy()
        out[1:waist + 1] = pose[:waist]
        out[0] = 0
        return out

    poses = {"still": still, "breath": inhale(still), "blink": inhale(blink)}
    strip = np.zeros((FRAME, FRAME * len(CYCLE), 4), np.uint8)
    left = (FRAME - width) // 2
    for i, pose in enumerate(CYCLE):
        x = i * FRAME + left
        strip[FOOT + 1 - height:FOOT + 1, x:x + width] = poses[pose]
    alpha = strip[..., 3:]
    flat = Image.fromarray(strip[..., :3]).quantize(COLORS, Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE)
    clean = np.dstack([np.asarray(flat.convert("RGB")) * (alpha > 0), alpha]).astype(np.uint8)
    target = ROOT / f"assets/sprites/{opt.name}.png"
    Image.fromarray(clean).save(target)
    print(f"{target.name}: {len(CYCLE)} khung, cao {height} px, chân ở hàng {FOOT}")


if __name__ == "__main__":
    main()
