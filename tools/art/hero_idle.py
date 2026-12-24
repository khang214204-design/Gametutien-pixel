"""Nhân vật chính mẫu (Lâm Thanh, dáng nam mặc định) – đứng yên 4 hướng, 3 lớp.

Chạy: python3 tools/art/hero_idle.py
Xuất:
  assets/sprites/hero_body_idle.png    thân, đầu, mặt, bóng chân   (192x48)
  assets/sprites/hero_outfit_idle.png  áo vải thô, thắt lưng, giày (192x48)
  assets/sprites/hero_hair_idle.png    tóc buộc gọn, lông mày      (192x48)
  assets/sprites/hero_idle.png         3 lớp ghép sẵn              (192x48)
  assets/sprites/hero_idle.json        thông tin khung hình
  docs/xem-thu/hero-idle-x6.png        ảnh xem thử phóng to x6
  docs/xem-thu/bang-mau.png            bảng màu

Khung 48x48, thứ tự: down, up, right, left (left = lật ngang right).
Điểm chân (pivot) = pixel (24, 45) -> setOrigin(0.5, 0.9375).
"""
import json
import random
from pathlib import Path

from PIL import Image, ImageDraw

import palette
from palette import PALETTE, rgba, font
from sprite_kit import FRAME, parse_block, render, foot_shadow, strip, compose, under, check_no_soft_pixels

ROOT = Path(__file__).resolve().parents[2]
MAP_W, X0, Y0 = 25, 12, 3          # bản đồ rộng 25 cột (cột 12 = trục giữa x=24), bắt đầu từ y=3
PIVOT = (24, 45)
DIRS = ('down', 'up', 'right', 'left')

BODY_KEY = {'K': 'skin_3', 'S': 'skin_2', 's': 'skin_1', 'd': 'skin_0', 'm': 'skin_1',
            'e': 'ink_1', 'w': 'linen_3', 'u': 'dye_2', 'U': 'dye_1'}
OUTFIT_KEY = {'L': 'cloth_3', 'C': 'cloth_2', 'c': 'cloth_1', 'x': 'cloth_0',
              'T': 'dye_1', 't': 'dye_0',
              'Q': 'dye_3', 'P': 'dye_2', 'p': 'dye_1', 'q': 'dye_0',
              'H': 'leather_3', 'B': 'leather_2', 'b': 'leather_1', 'n': 'leather_0',
              'G': 'brass_3', 'g': 'brass_2'}
HAIR_KEY = {'y': 'hair_3', 'Y': 'hair_2', 'H': 'hair_1', 'h': 'hair_0', 'k': 'hair_0', 'f': 'hair_0',
            'R': 'roof_3', 'r': 'roof_2', 'z': 'roof_1'}   # dây buộc tóc đỏ đất
NO_OUTLINE = {'body': 'emw', 'outfit': '', 'hair': 'f'}

E = '.' * MAP_W

# Mỗi dòng: thân | trang phục | tóc ; dòng đầu là y=3.
DOWN = f"""
{E}|{E}|...........YYH...........
{E}|{E}|..........YyYHh..........
{E}|{E}|........HoHYHhhoh........
{E}|{E}|.......HYHoRrzoHhh.......
.........KKKSSSS.........|{E}|......HYYYHhhhHHHhh......
.......KKKSSSSSSSs.......|{E}|.....HYYyYHHHHHHHhhk.....
......KKSSSSSSSSSss......|{E}|.....HHYHHHHhHHHHhhk.....
......KSSSSSSSSSSss......|{E}|.....HHHHhHHHHhHHhhk.....
......KSSSSSSSSSSss......|{E}|.....HHHh,,,,,,,Hhhk.....
......KSSSSSSSSSSss......|{E}|......Hh,,,,,,,,,hk......
......SSSSSSSSSSSss......|{E}|......H,,ff,,,ff,,k......
.....SSSSeeSSSeeSsss.....|{E}|.....,h,.........,k,.....
.....SSSSeeSSSeeSsss.....|{E}|......,...........,......
......SSSSSSsSSSSss......|{E}|{E}
......SSSSSSSSSSsss......|{E}|{E}
.......SSSSmmmSSss.......|{E}|{E}
........sSSSSSsss........|{E}|{E}
..........sssdd..........|{E}|{E}
.......KSSSSSSSSss.......|.......CCT,,,,,Tcc.......|{E}
.....KKSSSSSSSSSSSss.....|.....LCCCCT,,,TCCccc.....|{E}
...KKSSSSSSSSSSSSSSsss...|...LLCCCCCCT,TCCCCCccc...|{E}
...KSsoKSSSSSSSSssoSsd...|...LCcoLCCCCTCCCccoCcx...|{E}
...KSsoKSSSSSSSSssoSsd...|...LCcoLCCcTCCCCccoCcx...|{E}
...KSsoKSSSSSSSSssoSsd...|...LCcoLCcTCCCCCccoCcx...|{E}
...KSsoSSSSSSSSsssoSsd...|...LCcoLcTCCCCCcccoCcx...|{E}
...KSsoSSSSSSSSsssoSsd...|...HBboLTCCCCCCcccoBbn...|{E}
...KSsouuuuuuuuuUUoSsd...|...HBboHBBBBGBBBbboBbn...|{E}
...KSsouuuuuuuuuUUoSsd...|...HBbobbbbbgbbbbnoBbn...|{E}
...KSsouuuuuuuuuUUoSsd...|.......cccccccccxx.......|{E}
...KSsouuuuuuuuuUUoSsd...|.......LCCcCCCcCcc.......|{E}
...sssoKSSSs.SSSssosdd...|.......LCCcCoCCcCc.......|{E}
.......KSSSs.SSSss.......|......LCCcCCoCCcccx......|{E}
.......KSSSs.SSSss.......|.......QPPPp.PPPpq.......|{E}
.......KSSSs.SSSss.......|.......QPPPp.PPPpq.......|{E}
.......KSSSs.SSSss.......|.......QPPPp.PPPpq.......|{E}
.......KSSSs.SSSss.......|.......QPPpp.PPppq.......|{E}
.......KSSSs.SSSss.......|.......HHBBb.HBBbn.......|{E}
.......KSSSs.SSSss.......|.......HBBBb.BBBbn.......|{E}
.......KSSSs.SSSss.......|.......HBBBb.BBBbn.......|{E}
.......KSSSs.SSSss.......|.......HBBbb.BBbbn.......|{E}
......KSSSSs.SSSSss......|......HBBBBb.BBBBbn......|{E}
......ssssss.sssssd......|......nnnnnn.nnnnnn......|{E}
"""

UP = f"""
{E}|{E}|...........YYH...........
{E}|{E}|..........YyYHh..........
{E}|{E}|........HoHYHhhoh........
{E}|{E}|.......HYHoRrzoHhh.......
.........KKKSSSS.........|{E}|......HYYYHhhhHHHhh......
.......KKKSSSSSSSs.......|{E}|.....HYYYYhHHHhHHHhk.....
......KKSSSSSSSSSss......|{E}|.....HYYYYhHHHhHHHhk.....
......KSSSSSSSSSSss......|{E}|.....HYYYhYHHHHhHHhk.....
......KSSSSSSSSSSss......|{E}|.....HYYHhHHHHHhHHhk.....
......KSSSSSSSSSSss......|{E}|......HYhHHHHHHHhhk......
......SSSSSSSSSSSss......|{E}|......HHhHHHHHHHhhk......
.....SSSSSSSSSSSSsss.....|{E}|.....,HHhHHHHHHHhhk,.....
.....SSSSSSSSSSSSsss.....|{E}|.....,HHhHHHHHHHhhk,.....
......SSSSSSSSSSSss......|{E}|......hHhHHHHHHHhhk......
......SSSSSSSSSSsss......|{E}|......hhHHHHHHHHhkk......
.......SSSSSSSSSss.......|{E}|.......khhhhhhhhkk.......
........sSSSSSsss........|{E}|.......,,,,,,,,,,,.......
..........SSSss..........|{E}|{E}
.......KSSSSSSSSss.......|.......CCTTTTTTTcc.......|{E}
.....KKSSSSSSSSSSSss.....|.....LCCCCCCCCCCCccc.....|{E}
...KKSSSSSSSSSSSSSSsss...|...LLCCCCCCCCCCCCCCccc...|{E}
...KSsoKSSSSSSSSssoSsd...|...LCcoLCCCCcCCCccoCcx...|{E}
...KSsoKSSSSSSSSssoSsd...|...LCcoLCCCCcCCCccoCcx...|{E}
...KSsoKSSSSSSSSssoSsd...|...LCcoLCCCCcCCCccoCcx...|{E}
...KSsoSSSSSSSSsssoSsd...|...LCcoLCCCCcCCCccoCcx...|{E}
...KSsoSSSSSSSSsssoSsd...|...HBboLCCCCcCCcccoBbn...|{E}
...KSsouuuuuuuuuUUoSsd...|...HBboHBBBBBBBBbboBbn...|{E}
...KSsouuuuuuuuuUUoSsd...|...HBbobbbbbbbbbbnoBbn...|{E}
...KSsouuuuuuuuuUUoSsd...|.......cccccccccxx.......|{E}
...KSsouuuuuuuuuUUoSsd...|.......LCCCCcCCCcc.......|{E}
...sssoKSSSs.SSSssosdd...|.......LCCCCcCCCcc.......|{E}
.......KSSSs.SSSss.......|......LCCCCCcCCCccx......|{E}
.......KSSSs.SSSss.......|.......QPPPp.PPPpq.......|{E}
.......KSSSs.SSSss.......|.......QPPPp.PPPpq.......|{E}
.......KSSSs.SSSss.......|.......QPPPp.PPPpq.......|{E}
.......KSSSs.SSSss.......|.......QPPpp.PPppq.......|{E}
.......KSSSs.SSSss.......|.......HHBBb.HBBbn.......|{E}
.......KSSSs.SSSss.......|.......HBBBb.BBBbn.......|{E}
.......KSSSs.SSSss.......|.......HBBBb.BBBbn.......|{E}
.......KSSSs.SSSss.......|.......HBBBb.BBBbn.......|{E}
.......KSSSs.SSSss.......|.......HBBbb.BBbbn.......|{E}
.......sssss.sssss.......|.......nnnnn.nnnnn.......|{E}
"""

RIGHT = f"""
{E}|{E}|.........YYH.............
{E}|{E}|........YyYHh............
{E}|{E}|.......oHYHhhoh..........
{E}|{E}|.......HoRrzoHhh.........
.........KKSSSS..........|{E}|......HYYYHhhHHhh........
........KKSSSSSSs........|{E}|......HYYyYHHHHHhh.......
.......KKSSSSSSSSs.......|{E}|.....HHYYHHHHHHhhk.......
.......KSSSSSSSSSs.......|{E}|.....HHHYHHHHHHhhk.......
.......KSSSSSSSSSS.......|{E}|.....HHHHHhHHHhhk,.......
.......SSSSSSSSSSS.......|{E}|.....HHHHHhHHhk,,,.......
.......SSSSSSSSSSS.......|{E}|.....HHHHHhhk,,ff,.......
.......SSSSsSSSeSS.......|{E}|.....HHHHHh,,............
.......SSSSssSSeSSS......|{E}|.....HHHHHh,,............
.......SSSSSSSSSSs.......|{E}|......HHHhh,.............
.......SSSSSSSSSSS.......|{E}|.......hhhk,.............
........SSSSSSSSms.......|{E}|......,,,,,..............
..........sSSSSss........|{E}|{E}
..........ssdd...........|{E}|{E}
.........KSSSSSs.........|.........CTTTTT,.........|{E}
........KSSSSSSSs........|........LCCCCCCT,........|{E}
........KSSSSSSSs........|........LCLLCCccT........|{E}
........KSoKSsoSs........|........LCoLCcoCc........|{E}
........KSoKSsoSs........|........LCoLCcoCc........|{E}
........KSoKSsoSs........|........LCoLCcoCc........|{E}
........KSoKSsoSs........|........LCoLCcoCc........|{E}
........KSoKSsoSs........|........LCoHBboCc........|{E}
........uuoKSsouU........|........HBoHBboBG........|{E}
........uuoKSsouU........|........bboHBbobg........|{E}
........uuoKSSsoU........|........cco,,,,oc........|{E}
........uuoSSSsoU........|........LCo,,,,oc........|{E}
.........doSssso.........|........LCo,,,,oc........|{E}
.........dooooos.........|.......LCCoooooCcx.......|{E}
.........doKSSSs.........|.........qoQPPPp.........|{E}
.........doKSSSs.........|.........qoQPPPp.........|{E}
.........doKSSSs.........|.........qoQPPPp.........|{E}
.........doKSSSs.........|.........qoQPPpp.........|{E}
.........doKSSSs.........|.........noHHBBb.........|{E}
.........doKSSSs.........|.........noHBBBb.........|{E}
.........doKSSSs.........|.........noHBBBb.........|{E}
.........doKSSSs.........|.........noHBBbb.........|{E}
.........doKSSSSSs.......|.........noHBBBBBb.......|{E}
.........dosssssss.......|.........nnnnnnnnn.......|{E}
"""


def build_direction(block):
    body, outfit, hair = parse_block(block, 3, MAP_W)
    b = render(body, BODY_KEY, X0, Y0, NO_OUTLINE['body'])
    b = under(b, foot_shadow(PIVOT[0] + 0.5, PIVOT[1], 9.5, 2.6))
    o = render(outfit, OUTFIT_KEY, X0, Y0, NO_OUTLINE['outfit'])
    h = render(hair, HAIR_KEY, X0, Y0, NO_OUTLINE['hair'])
    return {'body': b, 'outfit': o, 'hair': h}


def build_all():
    frames = {'down': build_direction(DOWN), 'up': build_direction(UP), 'right': build_direction(RIGHT)}
    frames['left'] = {k: v.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for k, v in frames['right'].items()}
    return frames


# ---------- nền xem thử (ô 32x32) ----------
def tile_grass(seed):
    rnd = random.Random(seed)
    t = Image.new('RGBA', (32, 32), rgba('grass_2'))
    p = t.load()
    for _ in range(26):
        x, y = rnd.randrange(32), rnd.randrange(1, 32)
        p[x, y] = rgba('grass_1')
    for _ in range(9):  # bụi cỏ chữ V
        x, y = rnd.randrange(1, 31), rnd.randrange(2, 32)
        p[x, y] = rgba('grass_3')
        p[x - 1, y - 1] = rgba('grass_3')
        p[x + 1, y - 1] = rgba('grass_4')
        if y + 1 < 32:
            p[x, y + 1] = rgba('grass_1')
    return t


def tile_dirt(seed):
    rnd = random.Random(seed)
    t = Image.new('RGBA', (32, 32), rgba('earth_2'))
    p = t.load()
    for _ in range(30):
        p[rnd.randrange(32), rnd.randrange(32)] = rgba('earth_1')
    for _ in range(14):
        p[rnd.randrange(32), rnd.randrange(32)] = rgba('earth_3')
    for _ in range(3):  # sỏi
        x, y = rnd.randrange(1, 30), rnd.randrange(1, 30)
        p[x, y] = rgba('earth_4')
        p[x + 1, y] = rgba('earth_3')
        p[x, y + 1] = rgba('earth_1')
        p[x + 1, y + 1] = rgba('earth_1')
    return t


def ground(w, h, maker, seed):
    g = Image.new('RGBA', (w, h))
    for ty in range(0, h, 32):
        for tx in range(0, w, 32):
            g.alpha_composite(maker(seed + tx * 7 + ty * 13), (tx, ty))
    return g


def checker(w, h):
    g = Image.new('RGBA', (w, h))
    d = ImageDraw.Draw(g)
    for y in range(0, h, 4):
        for x in range(0, w, 4):
            d.rectangle((x, y, x + 3, y + 3), fill=PALETTE['stone_3'] if (x + y) // 4 % 2 else PALETTE['stone_4'])
    return g


def preview(frames, path, scale=6):
    cell_w, row_h = 96, 64
    w = cell_w * 4
    base = Image.new('RGBA', (w, row_h * 3), rgba('ink_0'))
    # hàng 1-2: đặt nhân vật lên ô giữa, chân ở điểm (16, 28) của ô 32x32
    for r, maker in enumerate((tile_grass, tile_dirt)):
        g = ground(w, row_h, maker, 11 + r * 101)
        for i, dname in enumerate(DIRS):
            full = compose([frames[dname][k] for k in ('body', 'outfit', 'hair')])
            g.alpha_composite(full, (i * cell_w + 48 - PIVOT[0], 32 + 28 - PIVOT[1]))
        base.alpha_composite(g, (0, r * row_h))
    # hàng 3: tách lớp hướng down
    g = checker(w, row_h)
    d = frames['down']
    parts = [d['body'], d['outfit'], d['hair'], compose([d['body'], d['outfit'], d['hair']])]
    for i, im in enumerate(parts):
        g.alpha_composite(im, (i * cell_w + 24, 8))
    base.alpha_composite(g, (0, 2 * row_h))
    big = base.resize((w * scale, base.height * scale), Image.Resampling.NEAREST).convert('RGB')
    dr = ImageDraw.Draw(big)
    f = font(30)
    labels = [['down', 'up', 'right', 'left']] * 2 + [['thân', 'áo + giày', 'tóc', 'ghép 3 lớp']]
    titles = ['trên cỏ', 'trên đất', 'tách lớp']
    for r in range(3):
        for i, t in enumerate(labels[r]):
            txt = f'{titles[r]} · {t}' if i == 0 else t
            x, y = i * cell_w * scale + 10, r * row_h * scale + 6
            bb = dr.textbbox((x, y), txt, font=f)
            dr.rectangle((bb[0] - 4, bb[1] - 3, bb[2] + 4, bb[3] + 3), fill=PALETTE['ink_0'])
            dr.text((x, y), txt, font=f, fill=PALETTE['sun_3'])
    path.parent.mkdir(parents=True, exist_ok=True)
    big.save(path)


def main():
    palette.export(ROOT / 'docs/xem-thu/bang-mau.png')
    frames = build_all()
    out = ROOT / 'assets/sprites'
    out.mkdir(parents=True, exist_ok=True)
    sheets = {k: strip([frames[d][k] for d in DIRS]) for k in ('body', 'outfit', 'hair')}
    sheets['full'] = compose([sheets['body'], sheets['outfit'], sheets['hair']])
    names = {'body': 'hero_body_idle.png', 'outfit': 'hero_outfit_idle.png',
             'hair': 'hero_hair_idle.png', 'full': 'hero_idle.png'}
    for k, im in sheets.items():
        check_no_soft_pixels(im)
        assert im.size == (FRAME * 4, FRAME), im.size
        im.save(out / names[k])
    meta = {
        'frameWidth': FRAME, 'frameHeight': FRAME,
        'frames': {d: i for i, d in enumerate(DIRS)},
        'layers': ['hero_body_idle.png', 'hero_outfit_idle.png', 'hero_hair_idle.png'],
        'layerOrder': 'body -> outfit -> hair (vẽ từ dưới lên)',
        'composite': 'hero_idle.png',
        'pivot': {'x': PIVOT[0], 'y': PIVOT[1]},
        'origin': {'x': PIVOT[0] / FRAME, 'y': PIVOT[1] / FRAME},
        'note': 'Đặt điểm chân tại (ôX*32+16, ôY*32+28). Phóng to số nguyên, pixelArt: true.',
    }
    (out / 'hero_idle.json').write_text(json.dumps(meta, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    preview(frames, ROOT / 'docs/xem-thu/hero-idle-x6.png')
    for n in names.values():
        print('ok', out / n)


if __name__ == '__main__':
    main()
