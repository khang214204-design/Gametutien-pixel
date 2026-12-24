from pathlib import Path
from PIL import Image, ImageDraw
from palette import PALETTE, export

# Each 16x16 map occupies the center of a 32x32 transparent frame.
# Character is a young hunter in rough earth-toned clothes, tied hair, and leather boots.
MAPS = {
'down': [
'................','......HH......','.....HHHH.....','.....HhHH.....','......sS......','.....sKKS.....','....cCkKCc....','...cCCCCCCc...','...cCCLLCCc...','....cCLLCc....','.....c..c.....','....b....b....','....b....b....','....B....B....','....B....B....','................'],
'up': [
'................','......HH......','.....HHHH.....','.....HHHH.....','.....HHHH.....','.....hHHh.....','....cCkKCc....','...cCCCCCCc...','...cCCLLCCc...','....cCLLCc....','.....c..c.....','....b....b....','....b....b....','....B....B....','....B....B....','................'],
'right': [
'................','......HH......','.....HHHH.....','.....HhHH.....','......sS......','.....sKKS.....','....cCkKCc....','...cCCCCCCc...','...cCCLLCCc...','....cCLLCc....','.....c..c.....','....b....b....','....b....b....','....B....B....','....B....B....','................'],
}
KEY={'H':'hair','h':'hair_light','s':'skin_shadow','S':'skin','K':'skin_light','k':'skin_shadow','c':'cloth_shadow','C':'cloth','L':'cloth_light','b':'leather','B':'leather_shadow'}
def draw_frame(rows):
    im=Image.new('RGBA',(32,32),(0,0,0,0)); p=im.load(); ox=8; oy=8
    for y,row in enumerate(rows):
        for x,ch in enumerate(row):
            if ch=='.': continue
            name='outline' if ch in 'Hscb' else KEY[ch]
            p[ox+x,oy+y]=tuple(bytes.fromhex(PALETTE[name][1:]))+(255,)
    # Add tied hair knot and directional facial pixels; crisp pixel placement.
    return im

def main():
    root=Path(__file__).resolve().parents[2]
    export(root/'docs/xem-thu/bang-mau.png')
    frames=[draw_frame(MAPS[d]) for d in ('down','up','right')]
    frames.append(frames[2].transpose(Image.Transpose.FLIP_LEFT_RIGHT))
    sheet=Image.new('RGBA',(128,32),(0,0,0,0))
    for i,im in enumerate(frames): sheet.alpha_composite(im,(i*32,0))
    (root/'assets/sprites').mkdir(parents=True,exist_ok=True)
    sheet.save(root/'assets/sprites/hero_idle.png')
    preview=Image.new('RGB',(128*8,32*8),PALETTE['leaf'])
    preview.paste(sheet.resize((1024,256),Image.Resampling.NEAREST),(0,0),sheet.resize((1024,256),Image.Resampling.NEAREST))
    preview.save(root/'docs/xem-thu/hero-idle-x8.png')
if __name__=='__main__': main()
