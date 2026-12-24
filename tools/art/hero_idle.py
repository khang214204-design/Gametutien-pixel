"""Nhân vật chính Nam & Nữ Tu Tiên – đứng yên 4 hướng, tách 3 lớp (48x48).

Chạy: python3 tools/art/hero_idle.py
Xuất:
  assets/sprites/hero_male_body_idle.png     thân Nam (kèm lông mày, bóng chân) (192x48)
  assets/sprites/hero_male_outfit_idle.png   áo bào đỏ thẫm + ủng Nam           (192x48)
  assets/sprites/hero_male_hair_idle.png     tóc dài + búi + trâm Nam           (192x48)
  assets/sprites/hero_male_idle.png          ghép 3 lớp Nam                     (192x48)
  assets/sprites/hero_female_body_idle.png   thân Nữ (kèm lông mày, bóng chân)  (192x48)
  assets/sprites/hero_female_outfit_idle.png áo bào tay rộng + dải lụa + váy   (192x48)
  assets/sprites/hero_female_hair_idle.png   tóc dài + búi + 2 trâm Nữ          (192x48)
  assets/sprites/hero_female_idle.png        ghép 3 lớp Nữ                      (192x48)
  assets/sprites/hero_body_idle.png          bản mặc định (= Nam)               (192x48)
  assets/sprites/hero_outfit_idle.png        bản mặc định (= Nam)               (192x48)
  assets/sprites/hero_hair_idle.png          bản mặc định (= Nam)               (192x48)
  assets/sprites/hero_idle.png               bản ghép mặc định (= Nam)          (192x48)
  assets/sprites/hero_idle.json              thông tin khung hình (đủ male/female)
  docs/xem-thu/hero-idle-x6.png              ảnh xem thử 4 hàng phóng to x6
  docs/xem-thu/bang-mau.png                  bảng màu chung

Khung 48x48, thứ tự: down, up, right, left (left = lật ngang right).
Điểm chân (pivot) = pixel (24, 45) -> setOrigin(0.5, 0.9375).
Trục đối xứng ngang của khung 48px là giữa x=23 và x=24 (cột 16|17 với MAP_W=34, X0=7).
"""
import json
import random
from pathlib import Path

from PIL import Image, ImageDraw

import palette
from palette import PALETTE, rgba, font
from sprite_kit import FRAME, parse_block, render, foot_shadow, strip, compose, under, check_no_soft_pixels

ROOT = Path(__file__).resolve().parents[2]
MAP_W, X0, Y0 = 34, 7, 2          # cột 0..33 -> x=7..40; dòng 0..42 -> y=2..44 (viền chân y=45)
MAP_H = 43
PIVOT = (24, 45)
DIRS = ('down', 'up', 'right', 'left')

BODY_KEY = {
    'K': 'skin_3', 'S': 'skin_2', 's': 'skin_1', 'd': 'skin_0',
    'm': 'skin_1', 'f': 'hair_0', 'e': 'ink_1', 'E': 'ink_0', 'i': 'linen_1',
    'U': 'linen_3', 'u': 'linen_2', 'v': 'linen_1',
}
OUTFIT_KEY = {
    'R': 'crimson_3', 'r': 'crimson_2', 'c': 'crimson_1', 'x': 'crimson_0',
    'W': 'linen_3', 'w': 'linen_2',
    'G': 'brass_3', 'g': 'brass_2', 'a': 'brass_1',
    'D': 'dye_3', 'P': 'dye_2', 'p': 'dye_1', 'q': 'dye_0',
    'B': 'leather_2', 'b': 'leather_1', 'n': 'leather_0',
}
HAIR_KEY = {
    'y': 'hair_3', 'Y': 'hair_2', 'H': 'hair_1', 'h': 'hair_0',
    'G': 'brass_3', 'g': 'brass_2', 'a': 'brass_1',
}
NO_OUTLINE = {'body': 'efEim', 'outfit': '', 'hair': ''}

E = '.' * MAP_W

# Thước đo 34 cột (trục giữa nằm giữa cột 16 và 17):
# 0123456789012345|678901234567890123
# 0123456789012345678901234567890123

# ======================== NAM TU TIÊN ========================
MALE_DOWN = f"""
{E}|{E}|...............YYHh...............
{E}|{E}|..............YyyHhh..............
{E}|{E}|............GgHHhHhga.............
{E}|{E}|..............oHgho...............
.............KKKSSSS..............|{E}|............HYYHHhhHhH............
............KKKKSSSSss............|{E}|..........HHYYyYHHHHHhhh..........
...........KKKKSSSSSSss...........|{E}|.........HHYYhHHHHhHHHHhh.........
...........KKKSSSSSSSSs...........|{E}|........HHYHhhH,,HhHHHHhh.........
...........KKKSSSSSSSSs...........|{E}|........HHHh,,,,,,,,hHHHh.........
...........KKffKKKKffSs...........|{E}|........HHh,,,,,,,,,,hHHh.........
...........KKeEKKKKeESs...........|{E}|........HHh,,,,,,,,,,hHHh.........
..........sKKeEKKKKeESss..........|{E}|........hHH,,,,,,,,,,,,HHh........
..........sKKKSSSSKKKSss..........|{E}|........hHH,,,,,,,,,,,,HHh........
...........KKKSSSSSSKSs...........|{E}|........hHHh,,,,,,,,,,hHHh........
...........KKKSKmmKKSss...........|{E}|........hHHh,,,,,,,,,,hHHh........
............sKSSSSSSss............|{E}|.......hHHHh,,,,,,,,,,hHHHh.......
.............ssSSSSss.............|{E}|.......hHHHh,,,,,,,,,,hHHHh.......
...............ssdd...............|{E}|......hHHHHh,,,,,,,,,,hHHHHh......
...........KKSSSSSSSKss...........|...........pW,,,,,,Wp.............|.....hHHHh.,,,,,,,,,,,,.hHHHh.....
.........KKKSSSSSSSSSSss..........|.........rRpW,,,,,,Wpcr...........|.....hHHh.,,,,,,,,,,,,,,.hHHh.....
........KKKSSSSSSSSSSSSss.........|........RRrrpW,,,,Wpcrcx..........|.....hHH.,,,,,,,,,,,,,,,,.HHh.....
........KSoKKSSSSSSSsoSsd.........|........RRrrgpW,,Wpgccrx..........|.....hHh.,,,,,,,,,,,,,,,,.hHh.....
.......KSSoKKSSSSSSSsoSSd.........|.......RRrrcpgWppWgpcccrx.........|.....hHh.,,,,,,,,,,,,,,,,.hHh.....
.......KSSoKSSSSSSSSsoSSd.........|.......Rrrrcrpgppgrccccrx.........|.....hh.,,,,,,,,,,,,,,,,,,.hh.....
.......KSooKSSSSSSSSooSSd.........|.......rrcppxrgrrgrxppccx.........|......h.,,,,,,,,,,,,,,,,,,.h......
......KSSo.KSSSSSSSSs.oSSd........|......rppq.gggggggggg.qppq........|......,....................,......
......KSSo.KSSSSSSSSs.oSSd........|......ppqq.pppppppppp.qqpq........|{E}
......Kss..UUuuuuuuuv..ssd........|......,,,,.agggggggga.,,,,........|{E}
.......ss..UUuuuuuuuv..ss.........|..........rRrrgrrgrrcc............|{E}
...........UUuuuuuuuv.............|..........RRrrgrrgrrcx............|{E}
...........uuuvvvvvu..............|.........RRrrpgrrgrpccx...........|{E}
............KSSs..SSSs............|.........Rrrrpgrrgrpccx...........|{E}
............KSSs..SSSs............|........RRrrrpgrrgrpcccx..........|{E}
............KSSs..SSSs............|........Rrrrrpgrrgrpcccx..........|{E}
............KSSs..SSSs............|........RrrrPpgrrgrPcccx..........|{E}
............KSSs..SSSs............|.......RRrrrPpgrrgrPcccxx.........|{E}
............KSSs..SSSs............|.......RrrrrPpgrrgrPcccxx.........|{E}
............KSSs..SSSs............|.......RrrrcPpgrrgrPcccxx.........|{E}
............KSSs..SSSs............|.......RrrrcqPggggPqcccxx.........|{E}
............KSSs..SSSs............|.......GgGgqPP....PPqgGaa.........|{E}
............KSSs..SSSs............|...........qbBbb..bBbbn...........|{E}
...........KSSSs..SSSSs...........|...........qBBBb..bBBBn...........|{E}
...........sssss..ssssd...........|...........nnnnn..nnnnn...........|{E}
"""

MALE_UP = f"""
{E}|{E}|...............YYHh...............
{E}|{E}|..............YyyHhh..............
{E}|{E}|............GgHHhHhga.............
{E}|{E}|..............oHgho...............
.............KKKSSSS..............|{E}|............HYYHHhhHhH............
............KKKKSSSSss............|{E}|..........HHYYyYHHHHHhhh..........
...........KKKKSSSSSSss...........|{E}|.........HHYYhHHHHhHHHHhh.........
...........KKKSSSSSSSSs...........|{E}|........HHYHHhHHHHhHHHHhh.........
...........KKKSSSSSSSSs...........|{E}|........HHYHHhHHHHhHHHHhh.........
...........KKKSSSSSSSSs...........|{E}|........HHYHHhHHHHhHHHHhh.........
...........KKSSSSSSSSSs...........|{E}|........HHYYHhHHHHhHHHHhh.........
..........sKKSSSSSSSSSss..........|{E}|.......hHHYHHhHHHHhHHHHhHh........
..........sKKSSSSSSSSSss..........|{E}|.......hHHYHHhHHHHhHHHHhHh........
...........KKSSSSSSSSSs...........|{E}|.......hHHYHHhHHHHhHHHHhHh........
...........KKSSSSSSSSSs...........|{E}|.......hHHYHHhHHHHhHHHHhHh........
............sSSSSSSSSs............|{E}|......hHHHYHHhHHHHhHHHHhHHh.......
.............ssSSSSss.............|{E}|......hHHHHHHhHHHHhHHHHHHHh.......
...............SSss...............|{E}|.....hHHHHHHhHHHHHHhHHHHHHh.......
...........KKSSSSSSSKss...........|...........pppppppppp.............|.....hHHHHHHhHHHHHHhHHHHHHh.......
.........KKKSSSSSSSSSSss..........|.........rRrrrrrrrrccr............|.....hHHHHHhHHHHHHHHhHHHHHh.......
........KKKSSSSSSSSSSSSss.........|........RRrrrrrrrrrccrx...........|.....hHHHHhHHhHHHHHHhHHhHHHh......
........KSoKKSSSSSSSsoSsd.........|........RRrrRrrrrrrccrx...........|.....hHHHhHHHhHHHHHHhHHHhHHh......
.......KSSoKKSSSSSSSsoSSd.........|.......RRrrrRrrrrrrcccrx..........|......hHHhHHHhHHHHHHhHHHhHh.......
.......KSSoKSSSSSSSSsoSSd.........|.......RrrrrRrrrrrrcccrx..........|......hHh.hHHh.hHHHh.hHHh.h.......
.......KSooKSSSSSSSSooSSd.........|.......rrcppRrrrrrppccrx..........|.......h...hh...hhh...hh..........
......KSSo.KSSSSSSSSs.oSSd........|......rppq.gggggggggg.qppq........|...........h....h.h....h..........
......KSSo.KSSSSSSSSs.oSSd........|......ppqq.pppppppppp.qqpq........|{E}
......Kss..UUuuuuuuuv..ssd........|......,,,,.agggggggga.,,,,........|{E}
.......ss..UUuuuuuuuv..ss.........|..........rRrrrrrrrrcc............|{E}
...........UUuuuuuuuv.............|..........RRrrrrrrrrccx...........|{E}
...........uuuvvvvvu..............|.........RRrrrrrrrrrccx...........|{E}
............KSSs..SSSs............|.........RrrrrRrrrrrccx...........|{E}
............KSSs..SSSs............|........RRrrrrRrrrrrcccx..........|{E}
............KSSs..SSSs............|........RrrrrrRrrrrrcccx..........|{E}
............KSSs..SSSs............|........RrrrrrRrrrrrcccx..........|{E}
............KSSs..SSSs............|.......RRrrrrrRrrrrrcccxx.........|{E}
............KSSs..SSSs............|.......RrrrrrrRrrrrrcccxx.........|{E}
............KSSs..SSSs............|.......RrrrrrrRrrrrrcccxx.........|{E}
............KSSs..SSSs............|.......RrrrcrrRrrrccrccxx.........|{E}
............KSSs..SSSs............|.......Gggggggggggggggggaa........|{E}
............KSSs..SSSs............|...........qbBbb..bBbbn...........|{E}
...........KSSSs..SSSSs...........|...........qBBBb..bBBBn...........|{E}
...........sssss..ssssd...........|...........nnnnn..nnnnn...........|{E}
"""

MALE_RIGHT = f"""
{E}|{E}|..............YHh.................
{E}|{E}|.............YyyHh................
{E}|{E}|............oHHhHho...............
{E}|{E}|............ogggao................
..............KKKSSS..............|{E}|............HYYHHhhH..............
.............KKKKSSSSs............|{E}|...........HYYyYHHHHhh............
............KKKKSSSSSSs...........|{E}|..........HHYYhHHHHHhh............
............KKKSSSSSSSS...........|{E}|.........HHYHHhHHHHhHh............
............KKKSSSSSSSS...........|{E}|.........HHYHHhHHHhh,,............
............KKKSSSSffKS...........|{E}|.........HHYHHhHHhh,,,............
............KKKSSKSeEKS...........|{E}|.........HHYHHhHhh,,,,............
............KKKSSsSeEKSS..........|{E}|........hHHYHHhHhh,,,,............
............KKKSSsSKKKSS..........|{E}|........hHHYHHhHh,,,,,............
............KKKSSSSKKKs...........|{E}|.......hHHHYHHhHh,,,,,............
............KKKSSSSKmKs...........|{E}|.......hHHHYHHhH,,,,,,............
.............sKSSSSKKss...........|{E}|.......hHHHYHHhh,,,,,,............
...............sSSSSss............|{E}|......hHHHHYHHh,,,,,,,............
................ssdd..............|{E}|......hHHHHYHHh,,,,,,,............
..............KKSSSSs.............|..............pWWp,,..............|......hHHHHYHHh,,,,,,,............
.............KKSSSSSSs............|.............RrpWWp...............|......hHHHHYHHh,,,,,,,............
.............KKSSSSSSs............|............RRrrpWp...............|......hHHHHhHHh,,,,,,,............
............KSoKKSSoSs............|............RRrroRrr..............|.......hHHHhHHh,,,,,,,............
............KSoKKSSoSs............|............RRrroRrr..............|.......hHHhhHHh,,,,,,,............
............KSoKKSSoSs............|............RrrroRrr..............|........hHh.hHh,,,,,,,............
............KSoKKSSoSs............|............rrcpoppr..............|.........h...hh,,,,,,,............
............KSoKKSSoSs............|...........rgggqoppqq.............|..............h,,,,,,,............
............uuoKKSoUv.............|...........ppqqqoppqq.............|{E}
............uuo.ss.Uv.............|...........agggq,,ggq.............|{E}
............uuo....Uv.............|...........RRrrgrrrrr.............|{E}
............uuo....Uv.............|...........RRrrgrrrrr.............|{E}
.............do....sv.............|..........RRrrrgrrrrr.............|{E}
.............dKSSSSs..............|..........Rrrrrgrrrrr.............|{E}
.............dKSSSSs..............|.........RRrrrPgrrrrr.............|{E}
.............dKSSSSs..............|.........RrrrrPgrrrrr.............|{E}
.............dKSSSSs..............|.........RrrrrPgrrrrr.............|{E}
.............dKSSSSs..............|........RRrrrPPgrrcrr.............|{E}
.............dKSSSSs..............|........RrrrrPPgrrcrr.............|{E}
.............dKSSSSs..............|........RrrrrPPgrrcrr.............|{E}
.............dKSSSSs..............|........RrrrcPPgrrcrr.............|{E}
.............dKSSSSs..............|........GgggcPPggggga.............|{E}
.............dKSSSSs..............|............qbBBbb................|{E}
.............dKSSSSSSs............|............qBBBBBb...............|{E}
.............dssssssss............|............nnnnnnn...............|{E}
"""

# ======================== NỮ TU TIÊN ========================
FEMALE_DOWN = f"""
{E}|{E}|...........G...YYHh...g...........
{E}|{E}|............G.YyyHhh.g............
{E}|{E}|.............gHHhHhga.............
{E}|{E}|..............oHgho...............
.............KKKSSSS..............|{E}|............HYYHHhhHhH............
............KKKKSSSSss............|{E}|..........HHYYyYHHHHHhhh..........
...........KKKKSSSSSSss...........|{E}|.........HHYYhHHHHhHHHHhh.........
...........KKKSSSSSSSSs...........|{E}|........HHYHhhH,,HhHHHHhh.........
...........KKKSSSSSSSSs...........|{E}|........HHHh,,,,,,,,hHHHh.........
...........KKffKKKKffSs...........|{E}|........HHh,,,,,,,,,,hHHh.........
...........KKiEKKKKiESs...........|{E}|........HHh,,,,,,,,,,hHHh.........
..........sKKeEKKKKeESss..........|{E}|........hHH,,,,,,,,,,,,HHh........
..........sKKKSSSSKKKSss..........|{E}|........hHH,,,,,,,,,,,,HHh........
...........KKKSSSSSSKSs...........|{E}|........hHHh,,,,,,,,,,hHHh........
............KKSKmmKKss............|{E}|........hHHh,,,,,,,,,,hHHh........
.............sKSSSSss.............|{E}|.......hHHHh,,,,,,,,,,hHHHh.......
..............ssSSss..............|{E}|.......hHHHh,,,,,,,,,,hHHHh.......
...............ssdd...............|{E}|......hHHHHh,,,,,,,,,,hHHHHh......
............KKSSSSSSs.............|............pW,,,,Wp..............|......hHHHHh,,,,,,,,,,hHHHHh......
..........KKKSSSSSSSSss...........|..........rRpW,,,,Wpcr............|.....hHHHH.,,,,,,,,,,,,.HHHHh.....
.........KKKSSSSSSSSSSss..........|.........RRrrpW,,Wpcrcx...........|.....hHHH.,,,,,,,,,,,,,,.HHHh.....
.........KSoKKSSSSSsoSsd..........|........RRrrgpWWWWpgccrx..........|.....hHHh.,,,,,,,,,,,,,,.hHHh.....
........KSSo.KSSSSS.oSSd..........|.......RRrrcpgrppgrgcccrx.........|.....hHH.,,,,,,,,,,,,,,,,.HHh.....
........KSo..UUUUUU..oSd..........|.......Rrrrcrgrrrgrccccrx.........|.....hH.,,,,,,,,,,,,,,,,,,.Hh.....
.......KSSo..uuuuuu..oSSd.........|......RRrcppqggggggqppccrx........|.....hh.,,,,,,,,,,,,,,,,,,.hh.....
.......KSo...KSSSSS...oSd.........|......Rppqq.gggggggg.qqppcx.......|......h.,,,,,,,,,,,,,,,,,,.h......
......Kss....KSSSSs....ssd........|......,,,,r.pppppppp.r,,,,x.......|......,....................,......
.......s.....UUuuuu.....s.........|......rRrc..agggggga..crRcx.......|{E}
.............UUuuuu...............|......Rrc..rRrrggrrRc..crRx.......|{E}
.............uuuvvu...............|.....rRrc..RrrgrrgrRc..crRrx......|{E}
.............KSS..SSs.............|.....Rrc..rRrpgrrgrpRc..crRx......|{E}
.............KSS..SSs.............|....rRrc..RrcPgrrgrPcrRc..crRrx...|{E}
.............KSS..SSs.............|....Rrx..rRrcPgrrgrPcrRc..xrRx....|{E}
.............KSS..SSs.............|....Rrx..RrrcPPgrgPPcrRc..xrRx....|{E}
.............KSS..SSs.............|...rRrx..RrrcPPgrgPPcrRc..xrRrx...|{E}
.............KSS..SSs.............|...Rrx..rRrcPPpgrgpPPcrRc..xrRx...|{E}
.............KSS..SSs.............|...rx...RrrcPPpgrgpPPcrRc...xrx...|{E}
.............KSS..SSs.............|...x....grrpPPpggpPPprrga....x....|{E}
.............KSS..SSs.............|........agpPPpPPpPPpPPpga.........|{E}
.............KSS..SSs.............|.......qDPpPPpPPpPPpPPpPq.........|{E}
.............KSS..SSs.............|.......qPPpPPpPPpPPpPPpPq.........|{E}
............KSSs..sSSs............|............qbBb..bBbn............|{E}
............ssss..sssd............|............nnnn..nnnn............|{E}
"""

FEMALE_UP = f"""
{E}|{E}|...........G...YYHh...g...........
{E}|{E}|............G.YyyHhh.g............
{E}|{E}|.............gHHhHhga.............
{E}|{E}|..............oHgho...............
.............KKKSSSS..............|{E}|............HYYHHhhHhH............
............KKKKSSSSss............|{E}|..........HHYYyYHHHHHhhh..........
...........KKKKSSSSSSss...........|{E}|.........HHYYhHHHHhHHHHhh.........
...........KKKSSSSSSSSs...........|{E}|........HHYHHhHHHHhHHHHhh.........
...........KKKSSSSSSSSs...........|{E}|........HHYHHhHHHHhHHHHhh.........
...........KKKSSSSSSSSs...........|{E}|........HHYHHhHHHHhHHHHhh.........
...........KKSSSSSSSSSs...........|{E}|........HHYYHhHHHHhHHHHhh.........
..........sKKSSSSSSSSSss..........|{E}|.......hHHYHHhHHHHhHHHHhHh........
..........sKKSSSSSSSSSss..........|{E}|.......hHHYHHhHHHHhHHHHhHh........
...........KKSSSSSSSSSs...........|{E}|.......hHHYHHhHHHHhHHHHhHh........
............KKSSSSSSSs............|{E}|.......hHHYHHhHHHHhHHHHhHh........
.............sSSSSSSs.............|{E}|......hHHHYHHhHHHHhHHHHhHHh.......
..............ssSSss..............|{E}|......hHHHHHHhHHHHhHHHHHHHh.......
...............SSss...............|{E}|.....hHHHHHHhHHHHHHhHHHHHHh.......
............KKSSSSSSs.............|............pppppppp..............|.....hHHHHHHhHHHHHHhHHHHHHh.......
..........KKKSSSSSSSSss...........|..........rRrrrrrrccr.............|.....hHHHHHHhHHHHHHhHHHHHHh.......
.........KKKSSSSSSSSSSss..........|.........RRrrrrrrrrccrx...........|.....hHHHHHhHHHHHHHHhHHHHHh.......
.........KSoKKSSSSSsoSsd..........|........RRrrrrrrrrrrccrx..........|.....hHHHHhHHhHHHHHHhHHhHHHh......
........KSSo.KSSSSS.oSSd..........|.......RRrrrrrrrrrrrcccrx.........|.....hHHHhHHHhHHHHHHhHHHhHHh......
........KSo..UUUUUU..oSd..........|.......Rrrrrrrrrrrrrccccrx........|.....hHHHhHHHhHHHHHHhHHHhHHh......
.......KSSo..uuuuuu..oSSd.........|......RRrcppRrrrrrppccccrx........|......hHHhHHHhHHHHHHhHHHhHh.......
.......KSo...KSSSSS...oSd.........|......Rppqq.gggggggg.qqppcx.......|......hHh.hHHh.hHHHh.hHHh.h.......
......Kss....KSSSSs....ssd........|......,,,,r.pppppppp.r,,,,x.......|.......h...hHh..hhh..hHh..........
.......s.....UUuuuu.....s.........|......rRrc..agggggga..crRcx.......|............h....h....h...........
.............UUuuuu...............|......Rrc..rRrrrrrrRc..crRx.......|{E}
.............uuuvvu...............|.....rRrc..RrrrrrrrrRc..crRrx.....|{E}
.............KSS..SSs.............|.....Rrc..rRrrrrrrrrrRc..crRx.....|{E}
.............KSS..SSs.............|....rRrc..RrrrrrrrrrrRc..crRrx....|{E}
.............KSS..SSs.............|....Rrx..rRrrrrrrrrrrrRc..xrRx....|{E}
.............KSS..SSs.............|....Rrx..RrrrrrrrrrrrrRc..xrRx....|{E}
.............KSS..SSs.............|...rRrx..RrrrrrrrrrrrrRc..xrRrx...|{E}
.............KSS..SSs.............|...Rrx..rRrrrrrrrrrrrrrRc..xrRx...|{E}
.............KSS..SSs.............|...rx...RrrcPPPPPPPPccrRc...xrx...|{E}
.............KSS..SSs.............|...x....grrpPPpPPpPPprrga....x....|{E}
.............KSS..SSs.............|........qDPpPPpPPpPPpPPpq.........|{E}
.............KSS..SSs.............|.......qDPpPPpPPpPPpPPpPq.........|{E}
.............KSS..SSs.............|.......qPPpPPpPPpPPpPPpPq.........|{E}
............KSSs..sSSs............|............qbBb..bBbn............|{E}
............ssss..sssd............|............nnnn..nnnn............|{E}
"""

FEMALE_RIGHT = f"""
{E}|{E}|...........G..YHh..g..............
{E}|{E}|............GYyyHhg...............
{E}|{E}|............oHHhHho...............
{E}|{E}|............ogggao................
..............KKKSSS..............|{E}|............HYYHHhhH..............
.............KKKKSSSSs............|{E}|...........HYYyYHHHHhh............
............KKKKSSSSSSs...........|{E}|..........HHYYhHHHHHhh............
............KKKSSSSSSSS...........|{E}|.........HHYHHhHHHHhHh............
............KKKSSSSSSSS...........|{E}|.........HHYHHhHHHhh,,............
............KKKSSSSffKS...........|{E}|.........HHYHHhHHhh,,,............
............KKKSSKSiEKS...........|{E}|.........HHYHHhHhh,,,,............
............KKKSSsSeEKSS..........|{E}|........hHHYHHhHhh,,,,............
............KKKSSsSKKKSS..........|{E}|........hHHYHHhHh,,,,,............
............KKKSSSSKKKs...........|{E}|.......hHHHYHHhHh,,,,,............
............KKKSSSSKmKs...........|{E}|.......hHHHYHHhH,,,,,,............
.............sKSSSSKKss...........|{E}|.......hHHHYHHhh,,,,,,............
...............sSSSSss............|{E}|......hHHHHYHHh,,,,,,,............
................ssdd..............|{E}|......hHHHHYHHh,,,,,,,............
..............KKSSSSs.............|..............pWWp,,..............|......hHHHHYHHh,,,,,,,............
.............KKSSSSSSs............|.............RrpWWp...............|......hHHHHYHHh,,,,,,,............
.............KKSSSSSSs............|............RRrrpWp...............|......hHHHHhHHh,,,,,,,............
.............KSoKKSoSs............|............RRrroRrr..............|......hHHHHhHHh,,,,,,,............
.............KSoUUUoSs............|............RRrroRrr..............|.......hHHHhHHh,,,,,,,............
.............KSoUUUoSs............|...........RRrrroRrr..............|.......hHHhhHHh,,,,,,,............
.............KSoKKSoSs............|...........Rrrppoppr..............|........hHh.hHh,,,,,,,............
.............KSoKKSoSs............|...........rgggqoppqq.............|.........h...hHh,,,,,,............
.............uuoKSoUv.............|..........rRppqqoppqq.............|..............h,,,,,,,............
.............uuo.ssUv.............|.........rRrcggq,,ggq.............|{E}
.............uuo...Uv.............|.........Rrc.RRrgrrrr.............|{E}
..............do...sv.............|........rRrc.RRrgrrrr.............|{E}
...............KSSSs..............|........Rrc.RRrrgrrrr.............|{E}
...............KSSSs..............|.......rRrc.Rrrpgrrrr.............|{E}
...............KSSSs..............|.......Rrx.RRrrPgrrrr.............|{E}
...............KSSSs..............|......rRrx.RrrPPgrrcr.............|{E}
...............KSSSs..............|......Rrx.RRrrPPgrrcr.............|{E}
...............KSSSs..............|......rx..RrrPPPgrrcr.............|{E}
...............KSSSs..............|......x..RRrcPPPgrrcr.............|{E}
...............KSSSs..............|.........RrrpPPPgrcga.............|{E}
...............KSSSs..............|........ggrcPPPPgggga.............|{E}
...............KSSSs..............|.........qDPpPPPPppq..............|{E}
...............KSSSs..............|.........qPPpPPPPppq..............|{E}
...............KSSSSs.............|............qbBBbb................|{E}
...............ssssss.............|............nnnnnn................|{E}
"""

VARIANTS = {
    'male': {'down': MALE_DOWN, 'up': MALE_UP, 'right': MALE_RIGHT},
    'female': {'down': FEMALE_DOWN, 'up': FEMALE_UP, 'right': FEMALE_RIGHT},
}


def build_direction(block):
    body, outfit, hair = parse_block(block, 3, MAP_W)
    if len(body) != MAP_H:
        raise ValueError(f'cần {MAP_H} dòng, có {len(body)}')
    b = render(body, BODY_KEY, X0, Y0, NO_OUTLINE['body'])
    b = under(b, foot_shadow(float(PIVOT[0]), PIVOT[1], 9.5, 2.6))
    o = render(outfit, OUTFIT_KEY, X0, Y0, NO_OUTLINE['outfit'])
    h = render(hair, HAIR_KEY, X0, Y0, NO_OUTLINE['hair'])
    return {'body': b, 'outfit': o, 'hair': h}


def build_variant(blocks):
    frames = {d: build_direction(blocks[d]) for d in ('down', 'up', 'right')}
    frames['left'] = {k: v.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for k, v in frames['right'].items()}
    return frames


def audit_variant(vname, frames):
    """Kiểm tra chiều cao (42..45px), khớp chân pivot y=45 và ghép 3 lớp 0 pixel lệch."""
    for d in DIRS:
        f = frames[d]
        full = compose([f['body'], f['outfit'], f['hair']])
        # Kiểm tra chiều cao phần nhân vật không tính bóng chân mờ (alpha == 255)
        ys = [y for y in range(FRAME) for x in range(FRAME) if full.getpixel((x, y))[3] == 255]
        y_min, y_max = min(ys), max(ys)
        height = y_max - y_min + 1
        assert y_max == PIVOT[1], f'{vname}.{d}: đáy chân y={y_max} (cần {PIVOT[1]})'
        assert 42 <= height <= 45, f'{vname}.{d}: cao {height}px (cần 42..45px)'
        # Kiểm tra đáy giày của outfit cũng khớp y=45
        oys = [y for y in range(FRAME) for x in range(FRAME) if f['outfit'].getpixel((x, y))[3] == 255]
        assert max(oys) == PIVOT[1], f'{vname}.{d}: đáy giày outfit y={max(oys)} (cần {PIVOT[1]})'
        # Kiểm tra không có pixel trắng quần lót (linen_2/linen_3) lọt ra ngoài outfit ở bản ghép vùng eo/hông (y=26..34)
        u_cols = {rgba('linen_2'), rgba('linen_3')}
        for y in range(26, 35):
            for x in range(FRAME):
                if full.getpixel((x, y)) in u_cols:
                    raise AssertionError(f'{vname}.{d}: lộ đồ lót tại ({x},{y})')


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


def ground_mixed(w, h, seed):
    """Nửa trái (down, up) nền cỏ; nửa phải (right, left) nền đất."""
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
            d.rectangle((x, y, x + 3, y + 3), fill=PALETTE['stone_3'] if (x + y) // 4 % 2 else PALETTE['stone_4'])
    return g


def preview(all_frames, path, scale=6):
    cell_w, row_h = 96, 64
    w = cell_w * 4
    base = Image.new('RGBA', (w, row_h * 4), rgba('ink_0'))
    # Hàng 1: Nam 4 hướng trên cỏ/đất; Hàng 2: Nữ 4 hướng trên cỏ/đất
    for r, vname in enumerate(('male', 'female')):
        g = ground_mixed(w, row_h, 11 + r * 101)
        frames = all_frames[vname]
        for i, dname in enumerate(DIRS):
            full = compose([frames[dname][k] for k in ('body', 'outfit', 'hair')])
            g.alpha_composite(full, (i * cell_w + 48 - PIVOT[0], 32 + 28 - PIVOT[1]))
        base.alpha_composite(g, (0, r * row_h))
    # Hàng 3: Tách 3 lớp Nam; Hàng 4: Tách 3 lớp Nữ
    for r, vname in enumerate(('male', 'female')):
        g = checker(w, row_h)
        d = all_frames[vname]['down']
        parts = [d['body'], d['outfit'], d['hair'], compose([d['body'], d['outfit'], d['hair']])]
        for i, im in enumerate(parts):
            g.alpha_composite(im, (i * cell_w + 24, 8))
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
    titles = ['Nam · cỏ/đất', 'Nữ · cỏ/đất', 'Tách lớp Nam', 'Tách lớp Nữ']
    for r in range(4):
        for i, t in enumerate(labels[r]):
            txt = f'{titles[r]} · {t}' if i == 0 else t
            x, y = i * cell_w * scale + 10, r * row_h * scale + 6
            bb = dr.textbbox((x, y), txt, font=f)
            dr.rectangle((bb[0] - 4, bb[1] - 3, bb[2] + 4, bb[3] + 3), fill=PALETTE['ink_0'])
            dr.text((x, y), txt, font=f, fill=PALETTE['sun_3'])
    path.parent.mkdir(parents=True, exist_ok=True)
    big.save(path)


def export_variant(out, prefix, frames):
    sheets = {k: strip([frames[d][k] for d in DIRS]) for k in ('body', 'outfit', 'hair')}
    sheets['full'] = compose([sheets['body'], sheets['outfit'], sheets['hair']])
    names = {
        'body': f'{prefix}_body_idle.png',
        'outfit': f'{prefix}_outfit_idle.png',
        'hair': f'{prefix}_hair_idle.png',
        'full': f'{prefix}_idle.png',
    }
    for k, im in sheets.items():
        check_no_soft_pixels(im)
        assert im.size == (FRAME * 4, FRAME), im.size
        im.save(out / names[k])
    return names, sheets


def main():
    palette.export(ROOT / 'docs/xem-thu/bang-mau.png')
    all_frames = {v: build_variant(blocks) for v, blocks in VARIANTS.items()}
    for v, frames in all_frames.items():
        audit_variant(v, frames)
    out = ROOT / 'assets/sprites'
    out.mkdir(parents=True, exist_ok=True)

    male_names, _ = export_variant(out, 'hero_male', all_frames['male'])
    female_names, _ = export_variant(out, 'hero_female', all_frames['female'])
    # Bản mặc định (= Nam) giữ tương thích tham chiếu cũ
    default_names, _ = export_variant(out, 'hero', all_frames['male'])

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
        'note': 'Đặt điểm chân tại (ôX*32+16, ôY*32+28). Phóng to số nguyên, pixelArt: true.',
    }
    (out / 'hero_idle.json').write_text(json.dumps(meta, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    preview(all_frames, ROOT / 'docs/xem-thu/hero-idle-x6.png')
    for group in (male_names, female_names, default_names):
        for n in group.values():
            print('ok', out / n)


if __name__ == '__main__':
    main()
