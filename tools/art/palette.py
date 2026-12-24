"""Bảng màu chung của Tu Tiên Pixel RPG.

Mọi hình (nhân vật, quái, bản đồ, giao diện, hiệu ứng) chỉ dùng màu trong file này.
Mỗi dải màu xếp từ tối đến sáng: <ten>_0 là tối nhất.
Ánh sáng chuẩn: nắng ấm chiếu từ trên-trái; bóng ngả xuống phải, hơi tím/lạnh,
vùng sáng ngả vàng.

Chạy: python3 tools/art/palette.py  -> xuất docs/xem-thu/bang-mau.png
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
FONT_PATH = ROOT / 'assets/fonts/vt323/font.ttf'  # VT323, giấy phép OFL (assets/fonts/vt323/OFL.txt)

# (khóa, tên hiển thị, công dụng, [màu tối -> sáng])
RAMPS = [
    ('ink', 'Viền & bóng', 'viền ngoài, mắt, bóng đổ',
     ['#1F1619', '#2E2124', '#4A3A3E', '#7A6A68']),
    ('skin', 'Da (mặc định)', 'da nhân vật, NPC',
     ['#7A3F36', '#B0644C', '#D9906B', '#F2C29A']),
    ('hair', 'Tóc nâu sẫm', 'tóc mặc định, lông thú tối',
     ['#2B1D1D', '#45302A', '#654535', '#8E6446']),
    ('crimson', 'Áo bào đỏ thẫm', 'áo bào tu tiên, dải lụa, vạt áo',
     ['#461A24', '#6F262E', '#9A3538', '#C4554C']),
    ('cloth', 'Vải thô mộc', 'áo vải, bao bố, rèm',
     ['#6E5A48', '#97806A', '#C0AB8A', '#E2D3B0']),
    ('dye', 'Vải nhuộm sẫm', 'quần, viền áo, đai vải',
     ['#2F2A2E', '#47403F', '#655A54', '#857768']),
    ('leather', 'Da thuộc', 'giày, thắt lưng, bao tay',
     ['#3F2620', '#653D2C', '#8E5A3B', '#B98055']),
    ('linen', 'Vải trắng / giấy', 'lòng trắng mắt, giấy, mây',
     ['#A8957A', '#CFBFA0', '#EADDC2', '#FBF3E2']),
    ('brass', 'Đồng thau', 'khóa, trang sức, đồng tiền',
     ['#5E4320', '#94702F', '#C9A04A', '#EED27E']),
    ('wood', 'Gỗ', 'nhà, hàng rào, khung giao diện',
     ['#3E2A20', '#64442F', '#8C6443', '#B78A5E']),
    ('roof', 'Ngói đỏ đất', 'mái nhà, đồ gốm',
     ['#4A2026', '#743330', '#A04C3A', '#C77450']),
    ('grass', 'Cỏ & lá', 'cỏ, cây, bụi',
     ['#2B4430', '#3F6237', '#5C8441', '#86A94E', '#B6C96A']),
    ('earth', 'Đất & đường', 'đường đất, ruộng, bờ',
     ['#4F3A2E', '#77573F', '#9E7955', '#C6A274', '#E3C796']),
    ('stone', 'Đá', 'vách đá, tường, hang',
     ['#2A2A31', '#3B3D40', '#5C5F5C', '#82847A', '#AEAD9C']),
    ('water', 'Nước', 'suối, giếng, ao',
     ['#1F3345', '#2C5468', '#43818C', '#86BFB8']),
    ('aura', 'Linh khí', 'linh khí, thiền định, chiêu thức',
     ['#245C5E', '#3F9690', '#6FCFB6', '#C4F5DF']),
    ('danger', 'Báo đòn nguy hiểm', 'vùng sát thương, tụ lực, cảnh báo',
     ['#5E1A24', '#B23A36', '#E87A34', '#F6C64A', '#FFF6DC']),
    ('sun', 'Nắng ấm & giao diện', 'vệt nắng, chữ nổi, giấy cuộn',
     ['#9C5A33', '#E9A752', '#F7D28A', '#FFF1C9']),
]

PALETTE = {f'{key}_{i}': c for key, _, _, cols in RAMPS for i, c in enumerate(cols)}

# Tên vai trò hay dùng.
PALETTE['outline'] = PALETTE['ink_1']
SHADOW_RGBA = (0x2E, 0x21, 0x24, 96)  # bóng chân dưới nhân vật, cùng màu viền, độ mờ cố định (không gradient)


def rgba(name_or_hex, alpha=255):
    h = PALETTE.get(name_or_hex, name_or_hex).lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), alpha)


def font(size):
    try:
        return ImageFont.truetype(str(FONT_PATH), size)
    except OSError:
        return ImageFont.load_default()


def export(path=None):
    path = Path(path) if path else ROOT / 'docs/xem-thu/bang-mau.png'
    sw, sh, label_w, pad, head = 92, 54, 420, 12, 64
    max_n = max(len(c) for *_, c in RAMPS)
    w = label_w + max_n * (sw + 4) + pad * 2
    h = head + len(RAMPS) * (sh + 8) + pad
    im = Image.new('RGB', (w, h), PALETTE['ink_0'])
    d = ImageDraw.Draw(im)
    f_big, f_mid, f_small = font(32), font(24), font(20)
    d.text((pad, 14), 'Bảng màu chung Tu Tiên Pixel · tối -> sáng · nắng từ trên-trái',
           font=f_big, fill=PALETTE['sun_3'])
    for r, (key, title, use, cols) in enumerate(RAMPS):
        y = head + r * (sh + 8)
        d.text((pad, y + 2), title, font=f_mid, fill=PALETTE['linen_3'])
        d.text((pad, y + 28), f'{key}_0..{len(cols) - 1} · {use}', font=f_small, fill=PALETTE['ink_3'])
        for i, c in enumerate(cols):
            x = pad + label_w + i * (sw + 4)
            d.rectangle((x, y, x + sw - 1, y + sh - 1), fill=c)
            lum = sum(rgba(c)[:3]) / 3
            d.text((x + 6, y + sh - 22), c, font=f_small,
                   fill=PALETTE['ink_0'] if lum > 140 else PALETTE['linen_3'])
            d.text((x + 6, y + 2), str(i), font=f_small,
                   fill=PALETTE['ink_0'] if lum > 140 else PALETTE['linen_3'])
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path)
    return path


if __name__ == '__main__':
    print(export())
