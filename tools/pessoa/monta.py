# monta o personagem no espaco do jogo: malhas + pesos nos ossos do jogo + pose de repouso

import mh,cc,corpo1,numpy as np,json
N=lambda v:np.asarray(v,float)/np.linalg.norm(v)
suave=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def quadro(d,z):  # -Y = direcao do osso, Z = para onde ele dobra
    Y=-N(d); Z=np.asarray(z,float); Z=N(Z-Y*np.dot(Z,Y)); return np.stack([np.cross(Y,Z),Y,Z],1)
def rx(a): c,s=np.cos(a),np.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a): c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a): c,s=np.cos(a),np.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def quat(R):
    t=np.trace(R)
    if t>0: s=np.sqrt(t+1)*2; q=[(R[2,1]-R[1,2])/s,(R[0,2]-R[2,0])/s,(R[1,0]-R[0,1])/s,s/4]
    else:
        i=int(np.argmax(np.diag(R))); j,k=(i+1)%3,(i+2)%3; s=np.sqrt(1+R[i,i]-R[j,j]-R[k,k])*2; q=[0]*4; q[i]=s/4; q[j]=(R[j,i]+R[i,j])/s; q[k]=(R[k,i]+R[i,k])/s; q[3]=(R[k,j]-R[j,k])/s
    return [round(float(x),6) for x in q]
L='rl' # 0 = direita (-x), 1 = esquerda (+x)
OSSOS=['corpo','tronco','cab','maxilar','palpS0','palpS1','palpI0','palpI1']
for i in (0,1): OSSOS+=['quadril%d'%i,'joelho%d'%i,'tornoz%d'%i,'ponta%d'%i]
for i in (0,1): OSSOS+=['ombro%d'%i,'cot%d'%i,'pulso%d'%i,'mao%d'%i]+['d%d%d%d'%(i,d,f) for d in range(4) for f in range(3)]+['p%d%d'%(i,f) for f in range(3)]
PAI={'corpo':None,'tronco':'corpo','cab':'corpo','maxilar':'cab','palpS0':'cab','palpS1':'cab','palpI0':'cab','palpI1':'cab'}
for i in (0,1):
    PAI.update({'quadril%d'%i:'corpo','joelho%d'%i:'quadril%d'%i,'tornoz%d'%i:'joelho%d'%i,'ponta%d'%i:'tornoz%d'%i,'ombro%d'%i:'tronco','cot%d'%i:'ombro%d'%i,'pulso%d'%i:'cot%d'%i,'mao%d'%i:'pulso%d'%i})
    for d in range(4):
        for f in range(3): PAI['d%d%d%d'%(i,d,f)]='mao%d'%i if f==0 else 'd%d%d%d'%(i,d,f-1)
    for f in range(3): PAI['p%d%d'%(i,f)]='mao%d'%i if f==0 else 'p%d%d'%(i,f-1)
class Pessoa:
    def __init__(s,altura=1.75*.977,dz=-.02,prof=.10,**kw):
        s.b=b=corpo1.corpo(**kw); V=b['v']; cV=V[np.unique(b['f'][b['g']==0])]; s.y0=cV[:,1].min(); s.E=altura/(cV[:,1].max()-s.y0); s.dz=dz; s.prof=prof
        s.W=s.pesos(); s.V=s.G(V,s.W); s.J=corpo1.juntas(b,s.G(V,None)); s.esqueleto()
    def G(s,V,W):
        P=(np.asarray(V)-[0,s.y0,0])*s.E; P[:,2]+=s.dz
        if W is not None:
            t=W[:,[OSSOS.index(k) for k in ('corpo','tronco','quadril0','quadril1')]].sum(1); k=s.prof*suave(.80,.95,P[:,1])*(1-suave(1.28,1.42,P[:,1]))*t
            P[:,2]*=1-k
        return P
    def pesos(s):
        w=json.load(open(mh.D+'/rigs/default_weights.mhw'))['weights']; sk=json.load(open(mh.D+'/rigs/default.mhskel'))['bones']; n=len(s.b['v']); W=np.zeros((n,len(OSSOS))); O=OSSOS.index
        s.lado=None
        def cadeia(b):
            o=[b]
            while sk[b]['parent']: b=sk[b]['parent']; o.append(b)
            return o
        Vm=s.b['v']; JM=corpo1.juntas(s.b)
        for nome,l in w.items():
            if not l: continue
            a=np.array(l,float); ii=a[:,0].astype(int); ww=a[:,1]; r=nome.split('.')[0]; lado={'R':0,'L':1}.get(nome[-1]) if '.' in nome else None; c=[x.split('.')[0] for x in cadeia(nome)]
            def p(o,k): np.add.at(W[:,O(o)],ii,ww*k)
            if r in('root','pelvis'): p('corpo',1)
            elif r=='spine05': p('corpo',.55); p('tronco',.45)
            elif r=='spine04': p('corpo',.2); p('tronco',.8)
            elif r in('spine03','spine02','spine01','breast','clavicle'): p('tronco',1)
            elif r=='shoulder01': p('tronco',.5); p('ombro%d'%lado,.5)
            elif r.startswith('upperarm'): p('ombro%d'%lado,1)
            elif r=='lowerarm01': p('cot%d'%lado,1)
            elif r=='lowerarm02':
                e,h=JM[L[lado]+'-elbow'],JM[L[lado]+'-hand']; t=((Vm[ii]-e)@(h-e))/((h-e)@(h-e)); k=suave(.45,.95,t); np.add.at(W[:,O('cot%d'%lado)],ii,ww*(1-k)); np.add.at(W[:,O('pulso%d'%lado)],ii,ww*k)
            elif r=='wrist' or r.startswith('metacarpal'): p('mao%d'%lado,1)
            elif r.startswith('finger'):
                d,f=int(r[6]),int(r[8])-1; p('p%d%d'%(lado,f) if d==1 else 'd%d%d%d'%(lado,d-2,f),1)
            elif r.startswith('upperleg'): p('quadril%d'%lado,1)
            elif r.startswith('lowerleg'): p('joelho%d'%lado,1)
            elif r=='foot': p('tornoz%d'%lado,1)
            elif r.startswith('toe'): p('ponta%d'%lado,1)
            elif r=='neck01': p('tronco',.72); p('cab',.28)
            elif r=='neck02': p('tronco',.4); p('cab',.6)
            elif r=='neck03': p('tronco',.12); p('cab',.88)
            elif r=='orbicularis03': p('palpS%d'%lado,1)
            elif r=='orbicularis04': p('palpI%d'%lado,1)
            elif 'jaw' in c: p('maxilar',1)
            else: p('cab',1)
        t=W.sum(1); W[t<1e-6,O('corpo')]=1; return W/W.sum(1)[:,None]
    def esqueleto(s):
        J=s.J; R={}; T={}; I=np.eye(3); s.base={}
        def poe(n,t,r=I): T[n]=np.asarray(t,float); R[n]=np.asarray(r,float)
        poe('corpo',(0,0,0)); poe('tronco',(0,.92,0)); s.cz=float(J['l-eye'][2]-.062); poe('cab',(0,1.6,s.cz)); sk=json.load(open(mh.D+'/rigs/default.mhskel')); jj=s.G(s.b['v'][sk['joints'][sk['bones']['jaw']['head']]],None).mean(0); poe('maxilar',jj*[0,1,1])
        for i in (0,1): e=J[L[i]+'-eye']; poe('palpS%d'%i,e); poe('palpI%d'%i,e)
        oj=s.b['v'][np.unique(s.b['f'][s.b['g']==s.b['nomes'].index('helper-l-eye')])]; s.raio_olho=float((oj.max(0)-oj.min(0))[:2].mean()/2*s.E); s.info={'olhos':[(J[L[i]+'-eye']-[0,1.6,s.cz]).round(5).tolist() for i in (0,1)]}
        for i in (0,1):
            l=L[i]+'-'; sg=-1 if i==0 else 1; h,k,a=J[l+'upper-leg'],J[l+'knee'],J[l+'ankle']; Rq=quadro(k-h,(0,0,1)); poe('quadril%d'%i,h,Rq); d=N(a-k); Y=-d; X=N(Rq[:,0]-Y*(Rq[:,0]@Y)); poe('joelho%d'%i,k,np.stack([X,Y,np.cross(X,Y)],1))
            pe=J[l+'foot-1']-a if l+'foot-1' in J else np.array([0,0,1.]); ang=np.arctan2(pe[0],pe[2]); Rt=ry(ang-sg*.13); poe('tornoz%d'%i,a,Rt); b=np.mean([J[l+'toe-%d-1'%t] for t in (1,2,3)],0); poe('ponta%d'%i,[b[0],.028,b[2]],Rt)
            sh,el,ha=J[l+'shoulder'],J[l+'elbow'],J[l+'hand']; Ro=quadro(el-sh,ha-el); poe('ombro%d'%i,sh,Ro); Y=-N(ha-el); X=Ro[:,0]; Rc=np.stack([X,Y,np.cross(X,Y)],1); poe('cot%d'%i,el,Rc)
            K=[J[l+'finger-%d-1'%f] for f in (2,3,4,5)]; Rm=quadro(K[1]-ha,K[0]-K[3]); LF=np.linalg.norm(ha-el)
            tw=Rc.T@Rm; ang=np.arctan2(tw[0,2]-tw[2,0],tw[0,0]+tw[2,2]); s.info.setdefault('torcao',[]).append(round(float(np.degrees(ang)),1))
            poe('pulso%d'%i,ha-N(ha-el)*.02,Rc@ry(ang*.55)); poe('mao%d'%i,ha,Rm); n=Rm[:,0]*(1 if i==0 else -1)
            for d in range(4):
                q=[J[l+'finger-%d-%d'%(d+2,f)] for f in (1,2,3,4)]
                for f in range(3): poe('d%d%d%d'%(i,d,f),q[f],quadro(q[f+1]-q[f],n))
                dd=N(q[1]-q[0]); f0=np.arcsin(np.clip(dd@n,-1,1)); s.base['d%d%d0'%(i,d)]=('flex',float(f0))
            q=[J[l+'finger-1-%d'%f] for f in (1,2,3,4)]; pal=N(n*.75-Rm[:,2]*.65)
            for f in range(3): poe('p%d%d'%(i,f),q[f],quadro(q[f+1]-q[f],pal))
        s.R,s.T=R,T; s.rep={}; s.zero={}
        for o in OSSOS:
            p=PAI[o]
            if p is None: s.rep[o]=(np.zeros(3),I); s.zero[o]=(np.zeros(3),I); continue
            lp=R[p].T@(T[o]-T[p]); lr=R[p].T@R[o]; s.rep[o]=(lp,lr); z=(lp,I)
            if o[0]=='d' and o[1].isdigit():
                z=(lp,lr@rx(s.base[o][1]*.85)) if o[-1]=='0' else (lp,rx(0))
            elif o[0]=='p' and o[1].isdigit(): z=(lp,lr) if o[-1]=='0' else (lp,lr@rx(.5*0))
            s.zero[o]=z
    # posicao dos ossos numa pose (dict osso -> rotacao local extra) para conferir aqui antes de ir para o jogo
    def pose(s,rot={},desl={}):
        M={}
        for o in OSSOS:
            lp,lr=s.zero[o]; r=lr@rot.get(o,np.eye(3)); t=lp+np.asarray(desl.get(o,(0,0,0)),float); p=PAI[o]
            if p: Rp,Tp=M[p]; M[o]=(Rp@r,Rp@t+Tp)
            else: M[o]=(r,t)
        return M
    def lbs(s,V,W,M):
        o=np.zeros_like(V)
        for k,n in enumerate(OSSOS):
            w=W[:,k]
            if not w.any(): continue
            A=M[n][0]@s.R[n].T; o+=w[:,None]*((V-s.T[n])@A.T+M[n][1])
        return o
    def peca(s,tipo,nome,sub=1):
        p=mh.D+'/%s/%s/'%(tipo,nome); m=mh.malha(p+nome+'.npz'); c=mh.mhclo(p+nome+'.mhclo'); V=mh.ajustar(c,s.b['v']); W=np.clip((s.W[c['i']]*c['w'][:,:,None]).sum(1),0,None); W/=np.maximum(1e-9,W.sum(1))[:,None]
        return dict(V=s.G(V,W),F=m['f'],UV=m['uv'],FU=m['fuv'],W=W,apaga=c['apaga'],nome=nome)
def componentes(F,n):
    import scipy.sparse as sp, scipy.sparse.csgraph as g
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]]]); return g.connected_components(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),directed=False)[1]
def subd(p,n=1):
    for _ in range(n): p['V'],p['F'],p['UV'],p['FU'],p['W']=cc.subdividir(p['V'],p['F'],p['UV'],p['FU'],p['W'])
    return p
def corte(p,faces):
    V,F,UV,FU,W,iv=cc.so(p['F'],p['FU'],p['V'],p['UV'],faces,p['W']); return dict(p,V=V,F=F,UV=UV,FU=FU,W=W)
if __name__=='__main__':
    s=Pessoa()
    print('torcao antebraco',s.info,'cz',s.cz)
    for o in OSSOS:
        if o[-1]=='1' and o[0] in 'dp' and o[1:2].isdigit() and o[1]=='1': continue
        lp,lr=s.rep[o]; print(o,lp.round(3).tolist(),quat(lr)) if o in('maxilar','quadril1','joelho1','tornoz1','ponta1','ombro1','cot1','pulso1','mao1','d000','d001','p00','p01','p02') else None
