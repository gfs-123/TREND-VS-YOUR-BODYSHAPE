"""Original piano cue + effects, one bar per card. usage: score.py <piano sample dir> <out.wav>
Piano: Salamander Grand Piano V3 by Alexander Holm, CC BY 3.0 (npm @audio-samples/piano-velocity8)."""
import sys,json,subprocess,os,numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
SR=48000;here=os.path.dirname(os.path.abspath(__file__));cfg=json.load(open(here+'/'+os.environ.get('NOTES','notes.json')));rng=np.random.default_rng(4)
def load(f,rate=1.0):
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-af',f'asetrate={int(44100*rate)},aresample={SR}' if rate!=1 else f'aresample={SR}','-ac','2','-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(r,np.float32).reshape(-1,2).astype(float)
N=int(cfg['duration']*SR);mus=np.zeros((N+SR*8,2));fx=np.zeros_like(mus)
PC={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
midi=lambda n:PC[n[0]]+('#' in n)+12*(int(n[-1])+1)
smp={}
for f in os.listdir(sys.argv[1]):
    n=f.split('v8')[0]
    if n[-1] in '23456': smp[midi(n)]=load(os.path.join(sys.argv[1],f))
def note(n,t,v,L):
    m=midi(n) if isinstance(n,str) else n;k=min(smp,key=lambda q:abs(q-m));a=smp[k];r=2**((m-k)/12)
    ln=min(int((L+.7)*SR),int(len(a)/r)-2);ix=np.arange(ln)*r;out=np.stack([np.interp(ix,np.arange(len(a)),a[:,c]) for c in(0,1)],1)
    rel=np.ones(ln);st=int(L*SR)
    if ln>st: rel[st:]=np.exp(-np.arange(ln-st)/(.22*SR))
    i=int(max(0,t+rng.normal(0,.007))*SR);out=(out*rel[:,None])[:len(mus)-i];mus[i:i+len(out)]+=out*v*(1+rng.normal(0,.05))
at=[c['at'] for c in cfg['cards']]+[cfg['duration']];at[0]=0.05 if cfg.get('nodoor') else 1.1
# bass, arpeggio, melody as (eighth, note); eighths divide each card into 8
B=[('D3',['A3','D4','F#4','A3'],[(2,'F#5'),(5,'E5'),(6,'D5')],.5),
('B2',['F#3','B3','D4','F#3'],[(1,'F#5'),(4,'D5'),(6,'E5')],.52),
('E3',['B3','E4','G4','B3'],[(1,'G5'),(4,'E5'),(6,'F#5')],.56),
('F#3',['A3','C#4','F#4','A3'],[(0,'A5'),(2,'F#5'),(4,'C#5'),(6,'F#5')],.62),
('A2',['G3','D4','E4','G3'],[(1,'E5'),(4,'D5'),(6,'C#5')],.55),
('D3',['A3','D4','F#4','A4'],[(0,'D5'),(3,'F#5'),(5,'A5')],.72),
('G2',['D3','B3','D4','G4'],[(1,'B5'),(4,'A5'),(6,'G5')],.68),
('B2',[None,'D4',None,None],[(1,'F#5'),(5,'D5')],.42),
('G2',['D3','B3','D4','E4'],[(1,'E5'),(4,'F#5'),(6,'A5')],.6),
('D2',['D3','A3','D4','F#4'],[(0,'D6'),(3,'C#6'),(5,'A5')],.95),
('C#3',['A3','C#4','E4','A4'],[(0,'E6'),(3,'C#6'),(6,'A5')],.92),
('B2',['F#3','B3','D4','F#4'],[(0,'D6'),(3,'B5'),(6,'F#5')],.92),
('G2',['D3','B3','D4','G4'],[(0,'B5'),(2,'A5'),(4,'G5'),(6,'E5')],.95),
('D2',['D3','A3','D4','F#4'],[(0,'F#5'),(2,'A5'),(4,'D6')],.8)]
if 'score' in cfg: B=[(*B[k][:3],v) for k,v in cfg['score']]  # same bars, another order and strength
hold=cfg.get('hold') or range(13,99)
for i,(b,ar,me,v) in enumerate(B):
    t,T=at[i],at[i+1]-at[i]
    if i in hold:T=2.1
    e=T/8;last=i in hold;L=T if not last else 4
    note(b,t,v*.75,L)
    if v>.7: note(midi(b)+12,t+.01,v*.45,L)
    for k in range(4 if last else 8):
        n=ar[k%4]
        if n: note(n,t+k*e,v*(.42 if k%2 else .5),L-k*e)
    for j,(k,n) in enumerate(me):
        nx=me[j+1][0] if j+1<len(me) else 8;note(n,t+k*e,v*.95,(nx-k)*e+.25 if not last else 4)
        if v>.9: note(midi(n)-12,t+k*e+.006,v*.45,(nx-k)*e+.2)
L=int(2.2*SR);ir=rng.normal(size=(L,2))*np.exp(-np.arange(L)/(.42*SR))[:,None];ir=sosfilt(butter(2,[250,5200],'band',fs=SR,output='sos'),ir,axis=0);ir/=np.sqrt((ir**2).sum(0))
mus=mus+.2*np.stack([fftconvolve(mus[:,c],ir[:,c])[:len(mus)] for c in(0,1)],1)
def put(f,t_peak,peak,rate=1):
    a=load(here+'/../audio/'+f,rate);p=np.abs(a).max(1).argmax();a=a/np.abs(a).max()*peak;i=int(t_peak*SR)-p
    if i<0:a=a[-i:];i=0
    fx[i:i+len(a)]+=a
if not cfg.get('nodoor'):
  k=load(here+'/../audio/knock.mp3');k=k/np.abs(k).max()*.5;fx[:len(k)]+=k
  q=k[int(.19*SR):int(.36*SR)]*1.1;q[-480:]*=np.linspace(1,0,480)[:,None];fx[int(.37*SR):int(.37*SR)+len(q)]+=q  # third knock
  put('door.mp3',.80,.3)
for i,t in enumerate(cfg.get('pages') or at[1:len(cfg['cards'])]): put(['page1.mp3','page3.mp3'][i%2],t,.2 if i%2==0 else .17,1+rng.uniform(-.08,.08))
mus*=.6/np.abs(mus).max();x=(mus+fx)[:N];f=int(1.0*SR);x[-f:]*=np.cos(np.linspace(0,np.pi/2,f))[:,None]**1.2
import wave
def w(p,a):
    with wave.open(p,'wb') as o:o.setnchannels(2);o.setsampwidth(2);o.setframerate(SR);o.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())
w(sys.argv[2],x)
