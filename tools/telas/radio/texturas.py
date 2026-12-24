# texturas do radio: vidro do dial (impresso e iluminado por tras), tecido do alto-falante, olho magico, foto e etiqueta da fita
import numpy as np, glob, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from fontTools.ttLib import TTFont
import os; P=os.environ.get('RADIO_FONTES','./'); T=os.environ.get('RADIO','./')
def ttf(n,w,saida,it='normal'):
    f=TTFont(glob.glob(P+'fontes/%s/files/*-latin-%s-%s.woff2'%(n,w,it))[0]); f.flavor=None; f.save(T+saida+'.ttf')
for a in [('cormorant-sc','700','titulo'),('cormorant-sc','600','titulo6'),('barlow-condensed','500','cond'),('barlow-condensed','600','cond6'),('cormorant-garamond','600','garaI','italic'),('cedarville-cursive','400','mao'),('covered-by-your-grace','400','mao2'),('old-standard-tt','400','jornal')]: ttf(*a)
F=lambda n,t: ImageFont.truetype(T+n+'.ttf',t)
R=np.random.default_rng(7); random.seed(7)
def ruido(h,w,esc,oit=5):
    o=np.zeros((h,w),np.float32); a=1; s=0
    for k in range(oit):
        n=max(2,int(h/esc*2**k)); m=max(2,int(w/esc*2**k)); g=Image.fromarray((R.random((min(n,h),min(m,w)))*255).astype('u1')).resize((w,h),Image.BICUBIC); o+=np.asarray(g,np.float32)/255*a; s+=a; a*=.55
    return o/s
# ---- dial
W,H=4096,800
im=Image.new('L',(W,H),255); d=ImageDraw.Draw(im); m=150; x=lambda t: m+(W-2*m)*t
def escala(y,marcas,tam,cima,alt=34,passo=10):
    d.line([x(0),y,x(1),y],fill=0,width=5)
    ks=[(t,r) for r,t in marcas]
    for i,(t,r) in enumerate(ks):
        d.line([x(t),y,x(t),y+(alt if not cima else -alt)],fill=0,width=6); f=F('cond6',tam); b=d.textbbox((0,0),r,font=f); d.text((x(t)-(b[2]-b[0])/2,y+(alt+4 if not cima else -alt-tam*1.12)),r,font=f,fill=0)
        if i+1<len(ks):
            t2=ks[i+1][0]; n=passo
            for k in range(1,n): q=t+(t2-t)*k/n; d.line([x(q),y,x(q),y+(1 if not cima else -1)*(alt*(.62 if k==n//2 else .36))],fill=0,width=3)
fm=[(str(v),(v-88)/20*.94+.03) for v in range(88,109,2)]; escala(170,fm,74,True)
import math
om=[(str(v),(math.log(v/530)/math.log(1610/530))*.94+.03) for v in [530,600,700,800,900,1000,1200,1400,1600]]; escala(470,om,58,False,30,5)
oc=[(v,(math.log(float(v.replace(',','.'))/3.2)/math.log(22/3.2))*.94+.03) for v in ['3,2','4','5','6','7','9','12','15','18','22']]; escala(640,oc,46,False,24,5)
f=F('cond',46)
cid=[('MANAUS',.055),('BELÉM',.135),('FORTALEZA',.225),('RECIFE',.325),('SALVADOR',.415),('BRASÍLIA',.51),('GOIÂNIA',.60),('RIO',.675),('SÃO PAULO',.755),('CURITIBA',.85),('PORTO ALEGRE',.945)]
cid2=[('LISBOA',.09),('MADRI',.18),('PARIS',.27),('LONDRES',.365),('ROMA',.455),('BERLIM',.55),('BUENOS AIRES',.655),('MONTEVIDÉU',.77),('HAVANA',.86),('NOVA IORQUE',.95)]
for l,y,ft in [(cid,262,f),(cid2,342,f)]:
    for n,t in l:
        b=d.textbbox((0,0),n,font=ft); d.text((x(t)-(b[2]-b[0])/2,y),n,font=ft,fill=0); d.ellipse([x(t)-5,y-14,x(t)+5,y-4],fill=0)
for n,y in [('FM',110),('OM',430),('OC',612)]: d.text((38,y),n,font=F('cond6',66),fill=0); b=d.textbbox((0,0),n,font=F('cond6',66)); d.text((W-38-(b[2]-b[0]),y),n,font=F('cond6',66),fill=0)
tinta=np.asarray(im.filter(ImageFilter.GaussianBlur(1.1)),np.float32)/255
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); u=xx/W; v=yy/H
lamp=np.zeros((H,W),np.float32)
for cx,cy,s,a in [(.16,.52,.17,1.0),(.5,.50,.19,1.08),(.845,.55,.16,.92)]: lamp+=a*np.exp(-(((u-cx)/s)**2+((v-cy)/.62)**2))
lamp=.34+.72*np.clip(lamp,0,1.25); lamp*=np.clip(1-((np.abs(v-.5)*2)**5)*.5,0,1)*np.clip(1-((np.abs(u-.5)*2)**14)*.6,0,1)
su=ruido(H,W,420,6); lamp*=.86+.28*su
esq=1-np.clip(np.minimum(np.minimum(u,1-u)*18,np.minimum(v,1-v)*5),0,1)
cor=np.stack([np.ones_like(u),.70-.10*esq+.05*(su-.5),.315-.15*esq+.05*(su-.5)],-1)
rgb=cor*lamp[...,None]; neg=.035+.965*tinta; falha=np.clip((ruido(H,W,60,4)-.60)*6,0,.55); neg=np.clip(neg+falha*(1-neg)*.7,0,1); rgb*=neg[...,None]
# lapis vermelho em volta do 103,1 (03/10)
L=Image.new('L',(W,H),0); g=ImageDraw.Draw(L); cx=x((103.1-88)/20*.94+.03)
for k in range(3):
    pts=[]; 
    for a in np.linspace(-.4,6.6,60): pts.append((cx+(74+6*k)*math.cos(a)+random.uniform(-2,2)+k*3,118+(86+5*k)*math.sin(a)+random.uniform(-2,2)))
    g.line(pts,fill=200-30*k,width=9,joint='curve')
g.line([(cx-4,40),(cx+3,206)],fill=230,width=10); lap=np.asarray(L.filter(ImageFilter.GaussianBlur(1.4)),np.float32)/255*(.55+.6*ruido(H,W,14,3)); lap=np.clip(lap,0,1)[...,None]
rgb=rgb*(1-lap)+rgb*np.array([.80,.10,.05])*lap
Image.fromarray((np.clip(rgb,0,1)**(1/2.2)*255).astype('u1')).save(T+'dial.png')
# ---- tecido (repete)
N=1024; q=64; yy,xx=np.mgrid[0:N,0:N].astype(np.float32); fio=N/q
a=(xx//fio).astype(int); b=(yy//fio).astype(int); cimaH=((a+b)%2==0); fx=(xx%fio)/fio; fy=(yy%fio)/fio
alt=np.where(cimaH,np.sin(np.pi*fy)*(.55+.45*np.sin(np.pi*fx)),np.sin(np.pi*fx)*(.55+.45*np.sin(np.pi*fy)))
fibra=ruido(N,N,10,3)
ouro=((a%8==3)&~cimaH)|((b%8==5)&cimaH); base=np.where(ouro[...,None],np.array([.62,.42,.17]),np.array([.115,.062,.032])); base=np.where((((a%8==4)&~cimaH)|((b%8==4)&cimaH))[...,None],np.array([.26,.135,.06]),base)
c=base*(.25+.9*alt[...,None])*(.75+.5*fibra[...,None]); Image.fromarray((np.clip(c,0,1)**(1/2.2)*255).astype('u1')).save(T+'tecido.png'); Image.fromarray((np.clip(alt*.85+fibra*.15,0,1)*255).astype('u1')).save(T+'tecido_alt.png')
# ---- olho magico (verde)
N=512; yy,xx=np.mgrid[0:N,0:N].astype(np.float32); X=(xx-N/2)/(N/2); Y=(yy-N/2)/(N/2); r=np.hypot(X,Y); an=np.arctan2(X,Y)
i=np.where(r<.96,1,0)*(.55+.45*np.clip((r-.25)*2.2,0,1))*(.92+.08*np.cos(an*48)); som=np.clip((np.abs(an)-.42)*9,0,1); i*=.06+.94*som; i*=np.where(r<.30,0.02,1)
c=np.stack([i*.12,i*1.0,i*.42],-1); Image.fromarray((np.clip(c,0,1)**(1/2.2)*255).astype('u1')).save(T+'olho.png')
print('ok')
