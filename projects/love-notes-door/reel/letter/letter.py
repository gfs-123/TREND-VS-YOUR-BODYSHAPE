"""Letters the blank cards of the v5 clip and cuts it to 30 s.
python3 letter.py <src.mp4> <out.mp4 (silent)> [t1,t2,... -> stills only]"""
import cv2,numpy as np,sys,os,json,subprocess
from PIL import Image,ImageDraw,ImageFont
from concurrent.futures import ProcessPoolExecutor
H=os.path.dirname(os.path.abspath(__file__));SRC,OUT=sys.argv[1:3]
Q=dict(np.load(H+'/quads-v5.npz'));FPS=30
CF=[0,125,253,377,504,629,756,941,1165,1381,1544]
# scene, frames into the scene to start, [(seconds, lines, words that get the gold)]
PLAN=[(0,20,[(1.6,["It's been","a while."],"a while."),(1.5,["I needed","a break."],"a break.")]),
(1,30,[(2.3,["We love","social media…","but it can","absorb us."],"absorb us.")]),
(2,45,[(2.1,["Making us","feel behind.","Or not enough."],"not enough.")]),
(3,45,[(2.1,["As a woman","over 50,","it's","exhausting."],"exhausting.")]),
(4,40,[(2.2,["So I stepped away","to finish","something special."],"something special.")]),
(5,35,[(2.3,["And now, at the","end of 2026…","I'm back."],"I'm back.")]),
(6,60,[(2.2,["Feeling great.","With a Christmas","gift for you."],"gift for you.")]),
(7,50,[(2.1,["If you've felt","disconnected","from your","body…"],"disconnected"),(2.2,["You're not","behind.","You are","enough."],"You are enough.")]),
(8,60,[(2.1,["Just reconnect","with the woman","you are today."],"you are today."),(1.4,["And","celebrate her."],"celebrate her.")]),
(9,10,[(2.3,["Global","Fashion Stylist","featuring your","Body Blueprint."],"Body Blueprint."),(2.1,["Launching","tomorrow.*"],"tomorrow.*")])]
LOGO=(1558,1.5)
CROP={9:(130,345,450,800),8:(55,170,585,1040),1:(82,190,560,996),4:(65,250,560,996),5:(58,90,560,996)}      # x,y,w,h of the source; hides the shop sign and brings the card closer
GOLD=(226,196,146);INK=(26,23,22);TURN=.36
segs=[];t=0
for s,o,cs in PLAN:
    a=t
    for k,(d,l,g) in enumerate(cs):segs.append(dict(s=s,t0=t,t1=t+d,sc=a,off=o,lines=l,gold=g,first=k==0));t+=d
LT=t;DUR=t+LOGO[1]
def star(d,x,y,r,c):
    p=[(x+(r if i%2==0 else r*.24)*np.cos(i*np.pi/4-np.pi/2),y+(r if i%2==0 else r*.24)*np.sin(i*np.pi/4-np.pi/2)) for i in range(8)];d.polygon(p,fill=c)
def layout(g):
    q=Q[str(g['s'])][g['off']:];w=np.linalg.norm(q[:,1]-q[:,0],axis=1).mean();h=np.linalg.norm(q[:,3]-q[:,0],axis=1).mean()
    W=1200;Hh=int(W*h/w);F=H+'/caveat-brush.ttf';lines=[l.replace('*','') for l in g['lines']];sz=600
    while True:
        f=ImageFont.truetype(F,sz);ws=[f.getlength(l) for l in lines];lh=sz*.92
        if '*' in g['lines'][-1]:ws[-1]+=sz*.62
        if max(ws)<=W*.79 and lh*len(lines)<=Hh*.84:break
        sz-=4
    y0=(Hh-lh*len(lines))/2
    ink=Image.new('L',(W,Hh),0);di=ImageDraw.Draw(ink);st=Image.new('L',(W,Hh),0);ds=ImageDraw.Draw(st);bars=[]
    gw=g['gold'].replace('*','')
    for i,l in enumerate(lines):
        x=(W-ws[i])/2;y=y0+i*lh+lh/2;di.text((x,y),l,font=f,fill=255,anchor='lm')
        if '*' in g['lines'][i]:star(ds,x+ws[i]-sz*.22,y-sz*.10,sz*.24,255);star(ds,x+ws[i]-sz*.02,y+sz*.2,sz*.12,255)
        part=gw if gw in l else (l if l in gw else None)
        if part:
            a=x+f.getlength(l[:l.index(part)]);bars.append((a-sz*.09,y-sz*.27,a+f.getlength(part)+sz*.07,y+sz*.33))
    return W,Hh,np.asarray(ink,np.float32)/255,np.asarray(st,np.float32)/255,bars
def bar(g,u):       # gold marker swept left to right, slightly slanted ends
    W,Hh,_,_,bars=g['L'];im=Image.new('L',(W,Hh),0);d=ImageDraw.Draw(im);n=len(bars)
    for i,(a,y0,b,y1) in enumerate(bars):
        k=np.clip(u*n-i,0,1);k=1-(1-k)**2
        if k>0:e=a+(b-a)*k;d.polygon([(a+8,y0+4),(e+6,y0-3),(e-6,y1-2),(a-6,y1+4)],fill=255)
    return cv2.GaussianBlur(np.asarray(im,np.float32)/255,(0,0),3)
def paper(g,u):     # printed sheet as a multiplier on white
    ink,st=g['L'][2],g['L'][3];b=bar(g,u)[...,None]*.92;m=1-b*(1-np.array(GOLD,np.float32)/255)
    m=m*(1-st[...,None]*(1-np.array((196,148,74),np.float32)/255));return m*(1-ink[...,None]*.96*(1-np.array(INK,np.float32)/255))
def sheet(i,t):
    g=segs[i];m=paper(g,np.clip((t-g['t0']-(.18 if g['first'] else .4))/.55,0,1))
    if g['first'] or t>=g['t0']+TURN:return m
    # the old sheet turns away from right to left; its lit back edge travels with the fold
    u=(t-g['t0'])/TURN;u=u*u*(3-2*u);W=m.shape[1];old=paper(segs[i-1],1);cw=W*.20;f=(1.0-u*1.22)*W;x=np.arange(W)
    if old.shape!=m.shape:old=cv2.resize(old,(W,m.shape[0]))
    sh=np.ones(W,np.float32);r=x>f+cw;sh[r]=1-.30*np.exp(-(x[r]-f-cw)/(W*.07));out=m*sh[None,:,None]
    l=x<f;out[:,l]=old[:,l]*(1-.10*np.exp(-(f-x[l])/(W*.05)))[None,:,None]
    c=(x>=f)&(x<=f+cw);k=(x[c]-f)/cw;out[:,c]=(.80+.22*np.sin(np.pi*np.clip(k*1.05,0,1)))[None,:,None];return out
for g in segs:g['L']=layout(g)
def comp(cap,n):
    t=n/FPS
    if t>=LT-1e-6:
        cap.set(1,min(LOGO[0]+n-round(LT*FPS),1633));im=cap.read()[1];return cv2.resize(im,(1080,1920),interpolation=cv2.INTER_LANCZOS4)
    i=max(k for k,g in enumerate(segs) if t>=g['t0']-1e-6);g=segs[i];k=g['off']+n-round(g['sc']*FPS)
    assert k<CF[g['s']+1]-CF[g['s']],(i,k)
    want=CF[g['s']]+k
    if int(cap.get(1))!=want:cap.set(1,want)
    im=cap.read()[1];q=Q[str(g['s'])][k];x,y,w,h=CROP.get(g['s'],(0,0,720,1280));s=1080/w
    A=np.array([[s,0,-x*s+(s-1)/2],[0,s,-y*s+(s-1)/2]]);im=cv2.warpAffine(im,A,(1080,1920),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
    bl=cv2.GaussianBlur(im,(0,0),2);im=cv2.addWeighted(im,1.3,bl,-.3,0).astype(np.float32)
    m=sheet(i,t);hh,ww=m.shape[:2];qq=(q@A[:,:2].T+A[:,2]).astype(np.float32)
    f=np.linalg.norm(qq[1]-qq[0])/ww;m=cv2.GaussianBlur(m,(0,0),max(.3,.45/f))
    M=cv2.getPerspectiveTransform(np.array([[0,0],[ww,0],[ww,hh],[0,hh]],np.float32),qq)
    m=cv2.warpPerspective(m,M,(1080,1920),flags=cv2.INTER_LINEAR,borderValue=(1,1,1))
    # fingers stay in front of the paper
    mn=im.min(2);c=qq.mean(0).astype(int);ref=np.median(mn[c[1]-60:c[1]+60,c[0]-90:c[0]+90]);a=cv2.GaussianBlur(np.clip((mn-(ref-75))/35,0,1),(0,0),.8)[...,None]
    return np.clip(im*(1-a*(1-m[...,::-1])),0,255).astype(np.uint8)
def chunk(a):
    k,n0,n1=a;cap=cv2.VideoCapture(SRC);p=f'{OUT}.{k}.mkv'
    e=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','30','-i','-','-c:v','libx264','-qp','0','-preset','ultrafast',p],stdin=subprocess.PIPE)
    for n in range(n0,n1):e.stdin.write(comp(cap,n).tobytes())
    e.stdin.close();e.wait();return p
if __name__=='__main__':
    print('duration',round(DUR,2),[round(g['t0'],2) for g in segs],round(LT,2))
    if len(sys.argv)>3:
        cap=cv2.VideoCapture(SRC);cv2.imwrite(OUT,np.hstack([cv2.resize(comp(cap,round(float(t)*30)),(405,720),interpolation=cv2.INTER_AREA) for t in sys.argv[3].split(',')]));sys.exit()
    cv2.setNumThreads(1);N=round(DUR*FPS);K=16;e=np.linspace(0,N,K+1).astype(int)
    with ProcessPoolExecutor(4) as ex:ps=list(ex.map(chunk,[(k,e[k],e[k+1]) for k in range(K)]))
    open(OUT+'.txt','w').write(''.join(f"file '{os.path.abspath(p)}'\n" for p in ps))
    subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',OUT+'.txt','-c:v','libx264','-crf','17','-preset','fast','-pix_fmt','yuv420p',OUT],check=True)
    for p in ps+[OUT+'.txt']:os.remove(p)
