# porta de vidro fosco no fim do corredor, noite de chuva la fora e (opcional) ele do outro lado
import bpy, bmesh, math, sys, os, random
import numpy as np
A=sys.argv[sys.argv.index('--')+1:]; OP=dict(a.split('=') for a in A)
import os; AQUI=os.path.dirname(os.path.abspath(__file__))+'/'; T=os.environ.get('PORTA','./'); TX=AQUI+'../../../assets/tex/2k/'
bpy.ops.wm.read_factory_settings(use_empty=True); C=bpy.context; D=bpy.data; sc=C.scene
def mat(nome): m=D.materials.new(nome); m.use_nodes=True; return m
class N:
    def __init__(s,m): s.m=m; s.t=m.node_tree; s.b=s.t.nodes['Principled BSDF']; s.o=s.t.nodes['Material Output']
    def n(s,tipo,**k):
        q=s.t.nodes.new(tipo)
        for a,v in k.items():
            if a.startswith('i_'): q.inputs[a[2:].replace('_',' ')].default_value=v
            else: setattr(q,a,v)
        return q
    def l(s,a,b): s.t.links.new(a,b)
    def p(s,**k):
        for a,v in k.items():
            i=s.b.inputs[a.replace('_',' ')]; i.default_value=(*v,1) if isinstance(v,tuple) and len(v)==3 and i.type=='RGBA' else v
        return s
def img(p,nc=False):
    i=D.images.load(p,check_existing=True); 
    if nc: i.colorspace_settings.name='Non-Color'
    return i
def caixa_tex(n,arq,esc,bump=.25,rug=(.0,1.0),cor=(1,1,1),escuro=1.0,blend=.2,rot=(0,0,0)):
    """textura de madeira/metal aplicada como caixa, com relevo, brilho e sujeira"""
    co=n.n('ShaderNodeTexCoord'); mp=n.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(esc,)*3 if not isinstance(esc,tuple) else esc; mp.inputs['Rotation'].default_value=rot; n.l(co.outputs['Object'],mp.inputs['Vector'])
    def tx(s,nc): q=n.n('ShaderNodeTexImage'); q.image=img(TX+arq+s,nc); q.projection='BOX'; q.projection_blend=blend; n.l(mp.outputs['Vector'],q.inputs['Vector']); return q
    c=tx('_cor.jpg',False); r=tx('_rug.jpg',True); nn=tx('_nor.jpg',True); mx=n.n('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mx.inputs['Factor'].default_value=1; n.l(c.outputs['Color'],mx.inputs['A']); mx.inputs['B'].default_value=tuple(x*escuro for x in cor)+(1,); n.l(mx.outputs['Result'],n.b.inputs['Base Color'])
    mr=n.n('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=rug[0]; mr.inputs['To Max'].default_value=rug[1]; n.l(r.outputs['Color'],mr.inputs['Value']); n.l(mr.outputs['Result'],n.b.inputs['Roughness'])
    nm=n.n('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=bump; n.l(nn.outputs['Color'],nm.inputs['Color']); n.l(nm.outputs['Normal'],n.b.inputs['Normal']); return mp,nm,mr
def poeira(n,forca=.35,esc=9,cor=(.36,.33,.29)):
    """po assentado no que olha para cima"""
    g=n.n('ShaderNodeNewGeometry'); s=n.n('ShaderNodeSeparateXYZ'); n.l(g.outputs['Normal'],s.inputs['Vector']); no=n.n('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=esc; no.inputs['Detail'].default_value=8; co=n.n('ShaderNodeTexCoord'); n.l(co.outputs['Object'],no.inputs['Vector'])
    a=n.n('ShaderNodeMapRange'); a.inputs['From Min'].default_value=.55; a.inputs['From Max'].default_value=1; n.l(s.outputs['Z'],a.inputs['Value']); b=n.n('ShaderNodeMapRange'); b.inputs['From Min'].default_value=.35; b.inputs['From Max'].default_value=.68; n.l(no.outputs['Fac'],b.inputs['Value']); m1=n.n('ShaderNodeMath',operation='MULTIPLY'); n.l(a.outputs['Result'],m1.inputs[0]); n.l(b.outputs['Result'],m1.inputs[1]); m2=n.n('ShaderNodeMath',operation='MULTIPLY'); n.l(m1.outputs[0],m2.inputs[0]); m2.inputs[1].default_value=forca
    df=n.n('ShaderNodeBsdfDiffuse'); df.inputs['Color'].default_value=(*cor,1); mx=n.n('ShaderNodeMixShader'); n.l(m2.outputs[0],mx.inputs['Fac']); n.l(n.b.outputs['BSDF'],mx.inputs[1]); n.l(df.outputs['BSDF'],mx.inputs[2]); n.l(mx.outputs['Shader'],n.o.inputs['Surface'])
def risca(n,forca=.12,esc=60,base=None):
    """arranhoes e marcas finas no brilho"""
    co=n.n('ShaderNodeTexCoord'); w=n.n('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=esc; w.inputs['Detail'].default_value=10; mp=n.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,14); mp.inputs['Rotation'].default_value=(.3,.5,.8); n.l(co.outputs['Object'],mp.inputs['Vector']); n.l(mp.outputs['Vector'],w.inputs['Vector']); r=n.n('ShaderNodeMapRange'); r.inputs['To Min'].default_value=(base or .3)-forca; r.inputs['To Max'].default_value=(base or .3)+forca; n.l(w.outputs['Fac'],r.inputs['Value']); n.l(r.outputs['Result'],n.b.inputs['Roughness'])
def obj(nome,me,m=None,suave=True,loc=(0,0,0)):
    o=D.objects.new(nome,me); sc.collection.objects.link(o); o.location=loc
    if m: me.materials.append(m)
    if suave:
        for p in me.polygons: p.use_smooth=True
        me.use_auto_smooth=True; me.auto_smooth_angle=math.radians(38)
    return o
def bevel(o,w,s=4,ang=30): b=o.modifiers.new('b','BEVEL'); b.width=w; b.segments=s; b.limit_method='ANGLE'; b.angle_limit=math.radians(ang); b.harden_normals=False; return o
def caixa(nome,x0,x1,y0,y1,z0,z1,m,bv=.0015,seg=3):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); me=D.meshes.new(nome); bm.to_mesh(me); bm.free()
    for v in me.vertices: v.co=((v.co.x+.5)*(x1-x0)+x0,(v.co.y+.5)*(y1-y0)+y0,(v.co.z+.5)*(z1-z0)+z0)
    o=obj(nome,me,m); return bevel(o,bv,seg) if bv else o
def contorno(w,h,rt,rb,z0,k=14):
    p=[]
    for cx,cz,r,a0 in [(w/2-rt,z0+h-rt,rt,0),(-w/2+rt,z0+h-rt,rt,90),(-w/2+rb,z0+rb,rb,180),(w/2-rb,z0+rb,rb,270)]:
        for i in range(k+1): a=math.radians(a0+90*i/k); p.append((cx+r*math.cos(a),cz+r*math.sin(a)))
    return p
def varre(nome,perfil,w,h,rt,rb,z0,m,fecha=False):
    """perfil = [(para dentro, y)] varrido em volta de um retangulo de cantos redondos"""
    vs=[]; fs=[]; n=0
    for d,y in perfil: c=contorno(w-2*d,h-2*d,max(rt-d,.0008),max(rb-d,.0008),z0+d); n=len(c); vs+=[(x,y,z) for x,z in c]
    for i in range(len(perfil)-1):
        for j in range(n): fs.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    if fecha: fs.append(tuple(range((len(perfil)-1)*n,len(perfil)*n)))
    me=D.meshes.new(nome); me.from_pydata(vs,[],fs); me.update(); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); return obj(nome,me,m)
def plano(nome,x0,x1,z0,z1,y,m,cantos=None):
    if cantos: c=contorno(x1-x0,z1-z0,cantos[0],cantos[1],z0); vs=[(x+(x0+x1)/2,y,z) for x,z in c]; fs=[tuple(range(len(vs)))]
    else: vs=[(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)]; fs=[(0,1,2,3)]
    me=D.meshes.new(nome); me.from_pydata(vs,[],fs); uv=me.uv_layers.new(name='u')
    for l in me.loops: v=me.vertices[l.vertex_index].co; uv.data[l.index].uv=((v.x-x0)/(x1-x0),(v.z-z0)/(z1-z0))
    me.update(); return obj(nome,me,m,False)
def torno(nome,perf,m,n=96,ribs=0,rp=0,faixa=None):
    """gira o perfil (raio, y) em volta do eixo Y; ribs = serrilha"""
    vs=[]; fs=[]
    for r,y in perf:
        for j in range(n): a=2*math.pi*j/n; q=r+(rp*math.cos(a*ribs) if ribs and faixa and faixa[0]<=y<=faixa[1] and r>.01 else 0); vs.append((q*math.cos(a),y,q*math.sin(a)))
    for i in range(len(perf)-1):
        for j in range(n): fs.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    fs.append(tuple(range((len(perf)-1)*n,len(perf)*n))); me=D.meshes.new(nome); me.from_pydata(vs,[],fs); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); return obj(nome,me,m)
# ---------------------------------------------------------------- materiais
par=N(mat('parede')); mp,_,_=caixa_tex(par,'papel_bege',.62,.45,(.50,.88),(.80,.78,.74),.72); mp.inputs['Location'].default_value=(0,0,.442)   # a emenda do papel fica atras do lambri; poeira(par,.1,6)
lam=N(mat('lambri')); caixa_tex(lam,'nogueira',1.9,.55,(.20,.50),(.60,.56,.52),.62,rot=(0,math.pi/2,0)); lam.p(Coat_Weight=.25,Coat_Roughness=.22); poeira(lam,.45,12)
por=N(mat('porta')); caixa_tex(por,'nogueira',1.7,.55,(.18,.46),(.58,.54,.50),.74,rot=(0,math.pi/2,0)); por.p(Coat_Weight=.35,Coat_Roughness=.18); poeira(por,.35,14)
chao=N(mat('chao')); caixa_tex(chao,'tabuas',.52,.55,(.10,.52),(.60,.50,.45),.46); chao.p(Coat_Weight=.30,Coat_Roughness=.12); poeira(chao,.10,5)
lat=N(mat('latao')).p(Metallic=1.0,Base_Color=(.40,.30,.17)); risca(lat,.13,90,.30)
gess=N(mat('teto')); caixa_tex(gess,'gesso',.5,.3,(.7,.95),(.5,.48,.46),.4)
# vidro fosco: borra o que esta longe dele e mostra o que encosta; para as sombras ele deixa a luz passar
vid=mat('vidro'); n=N(vid); n.p(Base_Color=(.86,.93,.96),Roughness=float(OP.get('fosco',.30)),IOR=1.45,Transmission_Weight=1.0)
co=n.n('ShaderNodeTexCoord'); v1=n.n('ShaderNodeTexVoronoi',feature='SMOOTH_F1'); v1.inputs['Scale'].default_value=64; n.l(co.outputs['Object'],v1.inputs['Vector'])
mp=n.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(20,20,1.1); n.l(co.outputs['Object'],mp.inputs['Vector']); es=n.n('ShaderNodeTexNoise'); es.inputs['Scale'].default_value=1; es.inputs['Detail'].default_value=5; n.l(mp.outputs['Vector'],es.inputs['Vector']) # agua escorrendo por fora
ad=n.n('ShaderNodeMath',operation='MULTIPLY_ADD'); n.l(es.outputs['Fac'],ad.inputs[0]); ad.inputs[1].default_value=1.5; n.l(v1.outputs['Distance'],ad.inputs[2]); bp=n.n('ShaderNodeBump'); bp.inputs['Strength'].default_value=.55; bp.inputs['Distance'].default_value=.006; n.l(ad.outputs[0],bp.inputs['Height']); n.l(bp.outputs['Normal'],n.b.inputs['Normal'])
lp=n.n('ShaderNodeLightPath'); mg=n.n('ShaderNodeMath',operation='MAXIMUM'); tr=n.n('ShaderNodeBsdfTransparent'); tr.inputs['Color'].default_value=(.62,.72,.80,1); mx=n.n('ShaderNodeMixShader'); mm=n.n('ShaderNodeMath',operation='MAXIMUM'); n.l(lp.outputs['Is Shadow Ray'],mm.inputs[0]); n.l(lp.outputs['Is Diffuse Ray'],mm.inputs[1]); n.l(mm.outputs[0],mg.inputs[0]); n.l(lp.outputs['Is Glossy Ray'],mg.inputs[1]); n.l(mg.outputs[0],mx.inputs['Fac']); n.l(n.b.outputs['BSDF'],mx.inputs[1]); n.l(tr.outputs[0],mx.inputs[2]); n.l(mx.outputs[0],n.o.inputs['Surface'])
suj=N(mat('sujeira')).p(Base_Color=(.02,.018,.016),Roughness=.9)
pele=N(mat('pele')).p(Base_Color=(.030,.024,.022),Roughness=.42)
# ---------------------------------------------------------------- corredor (porta em y=0; a camera olha para +y)
X0,X1=.50,1.50; ZP=2.10; XE,XD=-3.4,2.55; ZT=2.75
caixa('p1',XE,X0,0,.14,0,ZT,par.m,0); caixa('p2',X1,XD,0,.14,0,ZT,par.m,0); caixa('p3',X0,X1,0,.14,ZP,ZT,par.m,0)
caixa('pd',XD,XD+.1,-8,.14,0,ZT,par.m,0); caixa('pe',XE-.1,XE,-8,.14,0,ZT,par.m,0); caixa('teto',XE,XD,-8,.14,ZT,ZT+.1,gess.m,0); caixa('chao',XE,XD,-8,.14,-.1,0,chao.m,0); caixa('fora',-6,8,.14,9,-.25,-.02,N(mat('fora')).p(Base_Color=(.05,.055,.06),Roughness=.3).m,0)
def lambri(a,b,vira=False):
    """rodape, almofadas e meia-parede de madeira"""
    def cx(nome,x0,x1,y0,y1,z0,z1,bv):
        if vira: return caixa(nome,XD+y0,XD+y1,x0,x1,z0,z1,lam.m,bv)
        return caixa(nome,x0,x1,y0,y1,z0,z1,lam.m,bv)
    cx('l0',a,b,-.018,0,0,.94,.0); cx('l1',a,b,-.034,0,0,.17,.006); cx('l2',a,b,-.026,0,.17,.195,.005); cx('l3',a,b,-.046,0,.925,.955,.008); cx('l4',a,b,-.032,0,.885,.925,.007)
    n=max(1,round((b-a)/.52)); w=(b-a)/n
    for i in range(n): x=a+i*w; cx('m',x-.045,x+.045,-.036,0,.19,.89,.004); cx('mh',x+.045,x+w-.045,-.036,0,.19,.245,.004); cx('mh',x+.045,x+w-.045,-.036,0,.835,.89,.004); [cx('fi',*q,.006) for q in ((x+.045,x+.060,-.030,0,.245,.835),(x+w-.060,x+w-.045,-.030,0,.245,.835),(x+.045,x+w-.045,-.030,0,.245,.260),(x+.045,x+w-.045,-.030,0,.820,.835))]; cx('a',x+.092,x+w-.092,-.034,0,.292,.788,.015)
    cx('m',b-.045,b,-.036,0,.19,.89,.004)
lambri(XE,X0-.115); lambri(X1+.115,XD); lambri(-7.9,-.02,True)
for z0,z1 in [(ZT-.10,ZT)]: caixa('ro',XE,XD,-.06,0,z0,z1,lam.m,.02); caixa('ro',XD-.06,XD,-8,0,z0,z1,lam.m,.02)
# batente e guarnicao
for x0,x1 in [(X0-.115,X0+.004),(X1-.004,X1+.115)]: caixa('g',x0,x1,-.040,.0,0,ZP+.004,por.m,.012); caixa('g',(x0+x1)/2-.03,(x0+x1)/2+.03,-.050,0,0,ZP+.004,por.m,.010)
caixa('g',X0-.135,X1+.135,-.046,0,ZP,ZP+.13,por.m,.010); caixa('g',X0-.16,X1+.16,-.075,0,ZP+.125,ZP+.16,por.m,.012)
for x0,x1 in [(X0,X0+.018),(X1-.018,X1)]: caixa('b',x0,x1,0,.14,0,ZP,por.m,.002)
caixa('b',X0,X1,0,.14,ZP-.018,ZP,por.m,.002); caixa('sol',X0,X1,-.01,.16,-.002,.018,por.m,.006)
# folha da porta: madeira embaixo, vidro fosco em cima com uma travessa fina
a,b=X0+.022,X1-.022; y0,y1=.045,.087; m=por.m; G0,G1=.62,1.965; m0,m1=a+.125,b-.125
caixa('f',a,m0,y0,y1,.022,ZP-.022,m,.003); caixa('f',m1,b,y0,y1,.022,ZP-.022,m,.003); caixa('f',m0,m1,y0,y1,G1,ZP-.022,m,.003); caixa('f',m0,m1,y0,y1,.022,.20,m,.003); caixa('f',m0,m1,y0,y1,G0-.13,G0,m,.003); caixa('almof',m0,m1,y0+.014,y1-.014,.20,G0-.13,m,0); caixa('almof2',m0+.045,m1-.045,y0+.004,y1,.245,G0-.175,m,.014)
zt=G0+(G1-G0)*.36; xm=(m0+m1)/2
caixa('tr',m0,m1,y0+.004,y1-.004,zt-.014,zt+.014,m,.006)
for z0,z1 in [(G0,zt-.014),(zt+.014,G1)]:
    for q in [(m0,m0+.013,z0,z1),(m1-.013,m1,z0,z1),(m0,m1,z0,z0+.013),(m0,m1,z1-.013,z1)]: caixa('fr',q[0],q[1],y0+.006,y1-.01,q[2],q[3],m,.005)
caixa('vidro',m0-.002,m1+.002,.066,.071,G0-.004,G1+.004,vid,0)
# macaneta e espelho, corrente de seguranca solta
esp=caixa('esp',a+.038,a+.088,y0-.004,y0,.92,1.12,lat.m,.002); k=torno('mac',[(.011,0),(.011,-.026),(.016,-.030),(.026,-.040),(.0295,-.052),(.027,-.064),(.017,-.071),(.0001,-.073)],lat.m,64); k.location=(a+.063,y0-.004,1.045)
caixa('fech',a+.052,a+.074,y0-.0052,y0-.003,.945,.985,suj.m,.001)
cx,cz=X0-.02,1.42; caixa('co',X0-.075,X0-.02,-.052,-.048,1.40,1.44,lat.m,.002)
for i in range(13):
    bpy.ops.mesh.primitive_torus_add(major_radius=.0095,minor_radius=.0021,major_segments=20,minor_segments=8,location=(X0-.028+.0006*i,-.056,1.408-.0158*i),rotation=(math.radians(90),0,math.radians(90*(i%2)+12))); C.object.data.materials.append(lat.m)
# quadro torto dos Moura na parede, a esquerda
def quadro(cx,cz,w,h,rz):
    G=D.objects.new('quadro',None); sc.collection.objects.link(G); G.location=(cx,-.004,cz); G.rotation_euler=(math.radians(3),math.radians(rz),0); i=N(mat('fam')); t=i.n('ShaderNodeTexImage'); t.image=img(AQUI+'familia.webp'); i.l(t.outputs['Color'],i.b.inputs['Base Color']); i.p(Roughness=.35,Coat_Weight=1.0,Coat_Roughness=.03)
    a=varre('q',[(0,0),(0,-.018),(.006,-.027),(.016,-.030),(.026,-.024),(.034,-.022),(.040,-.012),(.040,-.004)],w+.08,h+.08,.004,.004,-h/2-.04,lam.m); f=plano('fam',-w/2,w/2,-h/2,h/2,-.006,i.m)
    for q in (a,f): q.parent=G
quadro(-.06,1.60,.34,.43,-5.5)
# passadeira gasta
tap=N(mat('tapete')); caixa_tex(tap,'veludo',1.6,.8,(.85,1),(.30,.075,.06),.55); tap.p(Sheen_Weight=.35); 
# (sem passadeira: o chao molhado reflete a porta)
# ---------------------------------------------------------------- o bone do Davi, caido na luz
verm=N(mat('verm')).p(Base_Color=(.21,.008,.007),Roughness=.90,Sheen_Weight=.12); poeira(verm,.30,30,(.20,.17,.15)); no=verm.n('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=420; no.inputs['Detail'].default_value=3; co=verm.n('ShaderNodeTexCoord'); verm.l(co.outputs['Object'],no.inputs['Vector']); bp=verm.n('ShaderNodeBump'); bp.inputs['Strength'].default_value=.35; bp.inputs['Distance'].default_value=.0012; verm.l(no.outputs['Fac'],bp.inputs['Height']); verm.l(bp.outputs['Normal'],verm.b.inputs['Normal'])
def bone(cx,cy,rz,inc):
    G=D.objects.new('bone',None); sc.collection.objects.link(G); G.location=(cx,cy,0); G.rotation_euler=(math.radians(inc[0]),math.radians(inc[1]),math.radians(rz)); vs=[]; fs=[]; nA,nB=96,20; rnd=random.Random(5)
    for i in range(nB+1):
        f=i/nB; ang=f*math.pi/2
        for j in range(nA):
            t=2*math.pi*j/nA; gomo=1-.018*abs(math.cos(3*t))**14; amassa=1-.10*math.exp(-((t-3.9)**2)/.35)*math.sin(ang)**2*(1-f)*2.2; r=.092*math.cos(ang)**.72*gomo*amassa; z=.112*math.sin(ang)**.86*(1-.10*math.cos(t-3.6)*f*(1-f)*3); vs.append((r*1.12*math.cos(t),r*math.sin(t),z))
    for i in range(nB):
        for j in range(nA): fs.append((i*nA+j,i*nA+(j+1)%nA,(i+1)*nA+(j+1)%nA,(i+1)*nA+j))
    me=D.meshes.new('copa'); me.from_pydata(vs,[],fs); me.update(); o=obj('copa',me,verm.m); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.0025; o.parent=G
    vs=[]; fs=[]; nU,nV=40,12
    for i in range(nU+1):
        t=math.radians(-68+136*i/nU)
        for j in range(nV+1): f=j/nV; ex=.078*math.cos(t*.92)**.55*f; r=.0915+ex; vs.append(((r*math.cos(t)*1.10)+.004,r*math.sin(t)*(1-.10*f),.006-.020*f*f*0+.004-(.030*(math.sin(t)**2))*f-.012*f))
    for i in range(nU):
        for j in range(nV): q=i*(nV+1)+j; fs.append((q,q+1,q+nV+2,q+nV+1))
    me=D.meshes.new('aba'); me.from_pydata(vs,[],fs); me.update(); o=obj('aba',me,verm.m); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.004; o.parent=G; bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=10,radius=.0075,location=(0,0,.112)); q=C.object; q.scale=(1,1,.6); q.data.materials.append(verm.m); q.parent=G; return G
g=bone(.30,-.74,214,(0,0)); g.location.z=.018
# lascas e folhas secas trazidas de fora
rnd=random.Random(11); fol=N(mat('folha')).p(Base_Color=(.075,.040,.018),Roughness=.7)
for i in range(34):
    x=rnd.gauss(.95,.55); y=-abs(rnd.gauss(0,.75))-.08; s=rnd.uniform(.012,.030); vs=[(0,0,0),(s*.5,s*.3,s*rnd.uniform(.05,.35)),(s,0,s*rnd.uniform(0,.2)),(s*.5,-s*.32,s*rnd.uniform(.05,.35))]; me=D.meshes.new('fl'); me.from_pydata(vs,[],[(0,1,2),(0,2,3)]); me.update(); o=obj('fl',me,fol.m,False,(x,y,.002)); o.rotation_euler=(0,0,rnd.uniform(0,6.28))
# ---------------------------------------------------------------- noite la fora
ceu=mat('ceu'); n=N(ceu); u=n.n('ShaderNodeTexCoord'); mp=n.n('ShaderNodeMapping'); mp.inputs['Location'].default_value=(-.80,-.95,0); mp.inputs['Scale'].default_value=(1.55,1.45,1); g=n.n('ShaderNodeTexGradient',gradient_type='SPHERICAL'); n.l(u.outputs['UV'],mp.inputs['Vector']); n.l(mp.outputs['Vector'],g.inputs['Vector']); no=n.n('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=2.6; no.inputs['Detail'].default_value=6; n.l(u.outputs['UV'],no.inputs['Vector']); mu=n.n('ShaderNodeMath',operation='MULTIPLY_ADD'); n.l(no.outputs['Fac'],mu.inputs[0]); mu.inputs[1].default_value=.42; n.l(g.outputs['Fac'],mu.inputs[2])
cr=n.n('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.16; e[0].color=(.020,.034,.052,1); e[1].position=1.0; e[1].color=(.60,.80,1.0,1); q=e.new(.55); q.color=(.17,.27,.38,1); n.l(mu.outputs[0],cr.inputs['Fac']); em=n.n('ShaderNodeEmission'); em.inputs['Strength'].default_value=float(OP.get('ceu',.62)); n.l(cr.outputs['Color'],em.inputs['Color']); n.l(em.outputs[0],n.o.inputs['Surface']); plano('ceu',-3.2,5.4,-.4,4.6,4.6,ceu)
ele=OP.get('ele','0')
if ele!='0':
    d=np.load(AQUI+OP.get('malha','monstro')+'.npz'); V=d['V']; V=V-np.array([V[:,0].mean(),V[:,1].min(),V[:,2].mean()]); me=D.meshes.new('ele'); me.from_pydata([(v[0],-v[2],v[1]) for v in V],[],[tuple(int(i) for i in f) for f in d['F']]); o=obj('ele',me,pele.m); px,py,rz,es=dict(a=(1.02,1.75,-8,.76),b=(1.0,.40,-6,.715))[ele]; px=float(OP.get('px',px)); py=float(OP.get('py',py)); o.location=(px,py,-.02); o.rotation_euler=(0,0,math.radians(float(OP.get('rz',rz)))); o.scale=(float(OP.get('es',es)),)*3
# ---------------------------------------------------------------- luzes
from mathutils import Vector
def poe(nome,tipo,loc,alvo,cor,w,**k):
    l=D.lights.new(nome,tipo); l.energy=w; l.color=cor
    for a,v in k.items(): setattr(l,a,v)
    o=D.objects.new(nome,l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(alvo)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; o.visible_glossy=False; return o
kl=float(OP.get('luz',1)); poe('lua','SPOT',(2.0,4.35,4.35),(1.0,0,1.25),(.52,.72,1.0),float(OP.get('lua',26000)),spot_size=math.radians(34),spot_blend=.4,shadow_soft_size=.16)
poe('vaza','AREA',(1.0,-.10,1.35),(.6,-4,.6),(.45,.64,.95),float(OP.get('vaza',34)),shape='RECTANGLE',size=.72,size_y=1.3)                 # a claridade que o vidro espalha no corredor
poe('cheia','AREA',(-2.7,-2.6,2.6),(.4,0,.9),(.50,.62,.95),float(OP.get('cheia',60)),size=.9)                              # so para a parede nao virar preto puro
poe('abajur','AREA',(-3.3,-.62,1.75),(-1.2,0,1.05),(1.0,.60,.34),float(OP.get('abajur',15)),size=.25)                            # uma luz fraca em outro comodo, a esquerda
poe('porta','AREA',(2.35,-2.3,2.35),(1.0,0,1.0),(.50,.64,.95),float(OP.get('lporta',9)),size=.7)                      # recorta a madeira da porta
w=D.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.02,.03,.05,1); w.node_tree.nodes['Background'].inputs[1].default_value=.03
# ---------------------------------------------------------------- camera
cam=D.cameras.new('c'); co=D.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
larg=5.5; dist=5.6; zc=1.22; zm=.80; co.location=(-.02,-dist,zc); co.rotation_euler=(math.radians(90),0,0); cam.sensor_width=36; cam.lens=36*dist/larg; cam.shift_y=(zm-zc)/larg; cam.dof.use_dof=True; cam.dof.focus_distance=dist-.2; cam.dof.aperture_fstop=float(OP.get('f',1.8))
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=int(OP.get('am',40)); cy.use_denoising=False; cy.use_adaptive_sampling=True; cy.adaptive_threshold=float(OP.get('lim',.02)); cy.max_bounces=8; cy.diffuse_bounces=3; cy.glossy_bounces=3; cy.transmission_bounces=6; cy.transparent_max_bounces=8; cy.sample_clamp_indirect=1.5; cy.sample_clamp_direct=6; cy.caustics_refractive=False; cy.caustics_reflective=False
rx=int(OP.get('larg',960)); sc.render.resolution_x=rx; sc.render.resolution_y=rx*9//16; sc.render.resolution_percentage=100; sc.render.threads_mode='FIXED'; sc.render.threads=int(OP.get('nuc',3))
if 'borda' in OP: b=[float(v) for v in OP['borda'].split(',')]; sc.render.use_border=True; sc.render.use_crop_to_border=False; sc.render.border_min_x,sc.render.border_max_x,sc.render.border_min_y,sc.render.border_max_y=b
sc.view_settings.view_transform='Filmic'; sc.view_settings.look='Medium High Contrast'; sc.view_settings.exposure=float(OP.get('exp',0)); sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_depth='16'; sc.render.filepath=T+OP.get('saida','teste')+'.png'
bpy.ops.render.render(write_still=True); print('PRONTO',OP.get('saida','teste'))
