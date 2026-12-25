
import mh,numpy as np,json
def corpo(idade=0.85, musc=0.62, peso=0.45, altura=0.5, prop=0.6, extras=(), sexo='male'):
    b=mh.malha(mh.D+'/3dobjs/base.npz'); V=b['v'].copy()
    def soma(n,k):
        if abs(k)<1e-4: return
        a=mh.alvo(n)
        if a is None: print('sem alvo',n); return
        V[a[0]]+=a[1]*1e-3*k
    ids={'child':1-idade,'young':idade}
    ms={'averagemuscle':1-max(0,musc-.5)*2,'maxmuscle':max(0,musc-.5)*2}; ps={'averageweight':1-abs(.5-peso)*2,'minweight':max(0,.5-peso)*2,'maxweight':max(0,peso-.5)*2}
    for a,ka in ids.items():
        soma('macrodetails/caucasian-'+sexo+'-'+a,ka)
        for m,km in ms.items():
            for p,kp in ps.items():
                soma('macrodetails/universal-%s-%s-%s-%s'%(sexo,a,m,p),ka*km*kp)
                if altura>.5: soma('macrodetails/height/%s-%s-%s-%s-maxheight'%(sexo,a,m,p),ka*km*kp*(altura-.5)*2)
                if prop>.5: soma('macrodetails/proportions/%s-%s-%s-%s-idealproportions'%(sexo,a,m,p),ka*km*kp*(prop-.5)*2)
    for n,k in extras: soma(n,k)
    b['v']=V; return b
def juntas(b,V=None):
    V=b['v'] if V is None else V; J={}
    for k,n in enumerate(b['nomes']):
        if n.startswith('joint-'): J[n[6:]]=V[np.unique(b['f'][b['g']==k])].mean(0)
    return J
if __name__=='__main__':
    b=corpo(); J=juntas(b); V=b['v']; corpoV=V[np.unique(b['f'][b['g']==0])]
    print('altura dm',corpoV[:,1].min(),corpoV[:,1].max(),'larg',corpoV[:,0].min(),corpoV[:,0].max())
    print(sorted(J)[:80])
    h=corpoV[:,1].max()-corpoV[:,1].min(); E=1.75/h; y0=corpoV[:,1].min(); m=lambda n:((J[n]-[0,y0,0])*E).round(3)
    for n in ['l-shoulder','l-elbow','l-hand','l-upper-leg','l-knee','l-ankle','head','head-2','neck','l-eye','l-scapula','l-clavicle','pelvis','spine-4','spine-3','spine-2','spine-1','l-finger-2-1','l-finger-3-1','l-finger-3-2','l-finger-3-3','l-finger-3-4','l-finger-1-1','l-finger-1-2','l-finger-1-3','l-finger-1-4','l-hand-2','l-hand-3']:
        if n in J: print(n,m(n))
    d=lambda a,b:round(float(np.linalg.norm(J[a]-J[b])*E),3)
    print('braco',d('l-shoulder','l-elbow'),'antebraco',d('l-elbow','l-hand'),'coxa',d('l-upper-leg','l-knee'),'canela',d('l-knee','l-ankle'))
