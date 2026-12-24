from PIL import Image, ImageDraw, ImageFont
from pathlib import Path

# Named, compact palette for the cultivation game's top-down pixel art.
PALETTE = {
    'outline':'#241F24', 'skin_shadow':'#A85F48', 'skin':'#D98B68', 'skin_light':'#F0B58A',
    'hair_shadow':'#302522', 'hair':'#4B3329', 'hair_light':'#76503A',
    'cloth_shadow':'#45443A', 'cloth':'#706A52', 'cloth_light':'#A19770',
    'leather_shadow':'#55382B', 'leather':'#805239', 'leather_light':'#AD7950',
    'fur_shadow':'#54443A', 'fur':'#89705A', 'fur_light':'#B29A78',
    'leaf_shadow':'#31503A', 'leaf':'#52774A', 'leaf_light':'#86A75C',
    'earth_shadow':'#594237', 'earth':'#85634A', 'earth_light':'#B28A61',
    'stone_shadow':'#4B5050', 'stone':'#777D78', 'stone_light':'#AAB0A3',
    'cave':'#252932', 'aura':'#7AC9B5', 'blood':'#A83D43', 'danger_windup':'#F1C84C',
    'grass_preview':'#547646',
}

def export(path=None):
    path = Path(path) if path else Path(__file__).resolve().parents[2] / 'docs/xem-thu/bang-mau.png'
    cell_w, cell_h, cols = 180, 42, 4
    rows = (len(PALETTE)+cols-1)//cols
    im = Image.new('RGB',(cols*cell_w, rows*cell_h),(28,29,30)); d=ImageDraw.Draw(im)
    for i,(name, color) in enumerate(PALETTE.items()):
        x=(i%cols)*cell_w; y=(i//cols)*cell_h
        d.rectangle((x,y,x+cell_w-1,y+cell_h-1),fill=color)
        d.text((x+8,y+7),name,fill='white',stroke_width=1,stroke_fill='#222222')
        d.text((x+8,y+23),color,fill='white',stroke_width=1,stroke_fill='#222222')
    path.parent.mkdir(parents=True,exist_ok=True); im.save(path)
    return path
if __name__=='__main__': export()
