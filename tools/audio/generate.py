import numpy as np, wave, os, base64, json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]; OUT=ROOT/'assets/audio'; OUT.mkdir(exist_ok=True)
SR=22050

def save(name,x):
 x=np.asarray(x,dtype=float); x=np.tanh(x*1.7); peak=np.max(np.abs(x)); x=x*(0.78/peak) if peak else x
 pcm=np.clip(x*32767,-32768,32767).astype('<i2')
 with wave.open(str(OUT/(name+'.wav')),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(pcm.tobytes())
 return pcm

def tone(f,d,dec=8,phase=0):
 t=np.arange(int(SR*d))/SR; return np.sin(2*np.pi*f*t+phase)*np.exp(-dec*t)
def noise(d,dec=12,seed=1):
 rng=np.random.default_rng(seed);t=np.arange(int(SR*d))/SR;return rng.normal(0,1,len(t))*np.exp(-dec*t)
def hit(seed=0):
 a=tone(95+seed*13,.22,13); b=tone(480+seed*90,.1,24); c=noise(.16,24,seed+1); x=np.zeros_like(a); x[:len(b)]+=.45*b; x[:len(c)]+=.22*c; return a+x
def save_variant(n,x): return save(n,x)
files={}
for group in ['swing','impact']:
 for i in range(3):
  x=(noise(.22,17,20+i)*.4+tone(210+i*40,.22,11)) if group=='swing' else hit(i)
  files[f'{group}_{i+1}']=save_variant(f'{group}_{i+1}',x)
for n,x in {'dodge':noise(.24,11,4)+tone(700,.2,8)-tone(420,.2,9),'hurt':tone(115,.3,8)+noise(.2,16,5)*.35,'qi_skill':sum((tone(f,.55,5) for f in [392,494,587,784]))*.4,'breakthrough':sum((tone(f,.8,3) for f in [330,392,494,659,784]))*.32,'ui_button':tone(880,.07,25),'dialogue':tone(610,.12,13)+tone(920,.1,15),'pickup':tone(740,.12,8)+tone(1110,.2,8),'boss_warn':tone(82,.5,3)+tone(164,.45,4)+noise(.48,4,9)*.25}.items():files[n]=save(n,x)

def music(kind,dur=24):
 N=int(SR*dur); out=np.zeros(N); bpm=96 if kind=='village' else 108; beat=60/bpm; bars=int(dur/(beat*4)); scale=[0,2,4,7,9] if kind=='village' else [0,3,5,7,10]
 root=196 if kind=='village' else 110
 for b in range(bars):
  for j in range(4):
   start=int((b*4+j)*beat*SR); end=min(N,start+int(beat*SR)); t=np.arange(end-start)/SR
   deg=scale[(b*2+j+(0 if kind=='village' else b))%len(scale)]; f=root*2**(deg/12)
   env=np.sin(np.pi*np.minimum(1,t/beat))**1.1
   out[start:end]+=(np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t))*env*.18
 return out
for n,k in [('village','village'),('boss','boss')]:files[n]=save(n,music(k))
# report audio metrics and self-contained audition page
rows=[]
for n,p in files.items():
 x=p.astype(float)/32768; rows.append({'name':n,'seconds':round(len(x)/SR,3),'peak_dbfs':round(20*np.log10(max(abs(x).max(),1e-12)),2),'rms_dbfs':round(20*np.log10(max(np.sqrt(np.mean(x*x)),1e-12)),2),'dc':round(float(x.mean()),6),'bytes':len(p)*2+44})
html=['<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nghe thử âm thanh</title><style>body{font:16px system-ui;max-width:720px;margin:24px auto;padding:0 16px;background:#171923;color:#f2ead8}button{font-size:16px;padding:12px;margin:5px;background:#826b43;color:white;border:0;border-radius:8px}section{border-bottom:1px solid #555;padding:12px 0}audio{width:100%}</style><h1>Nghe thử · Tu Tiên Pixel</h1><p>Chạm nút để phát. Nhạc có thể bật lặp.</p>']
for r in rows:
 data=base64.b64encode((OUT/(r['name']+'.wav')).read_bytes()).decode(); html.append(f"<section><b>{r['name']}</b><br><audio controls {'loop' if r['name'] in ('village','boss') else ''} src='data:audio/wav;base64,{data}'></audio></section>")
(ROOT/'docs/xem-thu/nghe-thu.html').write_text('\n'.join(html),encoding='utf8')
(OUT/'metrics.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
