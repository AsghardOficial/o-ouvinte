# radio de valvula na mesa, quarto escuro, porta aberta e (opcional) ele no corredor, escutando
import bpy, bmesh, math, sys, os, random
import numpy as np
A=sys.argv[sys.argv.index('--')+1:]; OP=dict(a.split('=') for a in A)
import os; AQUI=os.path.dirname(os.path.abspath(__file__))+'/'; T=os.environ.get('RADIO','./'); TX=AQUI+'../../../assets/tex/2k/'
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
mad=N(mat('madeira')); caixa_tex(mad,'nogueira',2.6,.30,(.10,.34),(1.0,.72,.52),.62); mad.p(Coat_Weight=.55,Coat_Roughness=.10); poeira(mad,.55,14)
fas=N(mat('fascia')); caixa_tex(fas,'nogueira',3.4,.18,(.10,.30),(.62,.36,.22),.42); fas.p(Coat_Weight=.7,Coat_Roughness=.07)
lat=N(mat('latao')).p(Metallic=1.0,Base_Color=(.62,.40,.16)); risca(lat,.13,90,.27)
no=lat.n('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=38; no.inputs['Detail'].default_value=9; co=lat.n('ShaderNodeTexCoord'); lat.l(co.outputs['Object'],no.inputs['Vector']); cr=lat.n('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.36; cr.color_ramp.elements[0].color=(.13,.075,.03,1); cr.color_ramp.elements[1].position=.60; cr.color_ramp.elements[1].color=(.80,.53,.22,1); lat.l(no.outputs['Fac'],cr.inputs['Fac']); lat.l(cr.outputs['Color'],lat.b.inputs['Base Color'])
latL=N(mat('latao_letras')).p(Metallic=1.0); no=latL.n('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=55; no.inputs['Detail'].default_value=10; no.inputs['Roughness'].default_value=.62; co=latL.n('ShaderNodeTexCoord'); latL.l(co.outputs['Object'],no.inputs['Vector']); cr=latL.n('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.30; cr.color_ramp.elements[0].color=(.30,.18,.07,1); cr.color_ramp.elements[1].position=.50; cr.color_ramp.elements[1].color=(.92,.68,.34,1); latL.l(no.outputs['Fac'],cr.inputs['Fac']); latL.l(cr.outputs['Color'],latL.b.inputs['Base Color']); mr=latL.n('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.3; mr.inputs['From Max'].default_value=.6; mr.inputs['To Min'].default_value=.62; mr.inputs['To Max'].default_value=.24; latL.l(no.outputs['Fac'],mr.inputs['Value']); latL.l(mr.outputs['Result'],latL.b.inputs['Roughness'])
marf=N(mat('marfim')).p(Base_Color=(.70,.55,.34),Roughness=.32,Subsurface_Weight=.25,Coat_Weight=.3,Coat_Roughness=.2); marf.b.inputs['Subsurface Radius'].default_value=(.004,.002,.001); no=marf.n('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=70; no.inputs['Detail'].default_value=8; co=marf.n('ShaderNodeTexCoord'); marf.l(co.outputs['Object'],no.inputs['Vector']); cr=marf.n('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.34; cr.color_ramp.elements[0].color=(.30,.17,.075,1); cr.color_ramp.elements[1].position=.52; cr.color_ramp.elements[1].color=(.74,.60,.38,1); marf.l(no.outputs['Fac'],cr.inputs['Fac']); marf.l(cr.outputs['Color'],marf.b.inputs['Base Color'])
baq=N(mat('baquelite')).p(Base_Color=(.030,.012,.007),Coat_Weight=.6,Coat_Roughness=.12); risca(baq,.10,70,.30); poeira(baq,.35,40)
tec=N(mat('tecido')).p(Roughness=.92,Sheen_Weight=.25); u=tec.n('ShaderNodeTexCoord'); mp=tec.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(9.5,9.5*.171/.548,1); tec.l(u.outputs['UV'],mp.inputs['Vector']); i=tec.n('ShaderNodeTexImage'); i.image=img(T+'tecido.png'); tec.l(mp.outputs['Vector'],i.inputs['Vector']); i2=tec.n('ShaderNodeTexImage'); i2.image=img(T+'tecido_alt.png',True); tec.l(mp.outputs['Vector'],i2.inputs['Vector']); bu=tec.n('ShaderNodeBump'); bu.inputs['Strength'].default_value=.8; bu.inputs['Distance'].default_value=.0006; tec.l(i2.outputs['Color'],bu.inputs['Height']); tec.l(bu.outputs['Normal'],tec.b.inputs['Normal'])
man=tec.n('ShaderNodeTexNoise'); man.inputs['Scale'].default_value=7; man.inputs['Detail'].default_value=7; ob=tec.n('ShaderNodeTexCoord'); tec.l(ob.outputs['Object'],man.inputs['Vector']); cr=tec.n('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.38; cr.color_ramp.elements[0].color=(.30,.26,.22,1); cr.color_ramp.elements[1].position=.62; cr.color_ramp.elements[1].color=(1,1,1,1); tec.l(man.outputs['Fac'],cr.inputs['Fac']); mx=tec.n('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mx.inputs['Factor'].default_value=1; tec.l(i.outputs['Color'],mx.inputs['A']); tec.l(cr.outputs['Color'],mx.inputs['B']); tec.l(mx.outputs['Result'],tec.b.inputs['Base Color'])
def luz_img(nome,arq,f):
    m=mat(nome); n=N(m); i=n.n('ShaderNodeTexImage'); i.image=img(T+arq); i.extension='EXTEND'; e=n.n('ShaderNodeEmission'); e.inputs['Strength'].default_value=f; n.l(i.outputs['Color'],e.inputs['Color']); n.l(e.outputs['Emission'],n.o.inputs['Surface']); return m
dial=luz_img('dial','dial.png',float(OP.get('dial',.95))); olho=luz_img('olho','olho.png',float(OP.get('olho',1.5)))
vid=mat('vidro'); n=N(vid); tr=n.n('ShaderNodeBsdfTransparent'); gl=n.n('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.04; fr=n.n('ShaderNodeFresnel'); fr.inputs['IOR'].default_value=1.5; mx=n.n('ShaderNodeMixShader'); n.l(fr.outputs['Fac'],mx.inputs['Fac']); n.l(tr.outputs[0],mx.inputs[1]); n.l(gl.outputs[0],mx.inputs[2]); n.l(mx.outputs[0],n.o.inputs['Surface'])
mesa=N(mat('mesa')); caixa_tex(mesa,'carvalho',1.5,.35,(.10,.46),(.62,.40,.26),.40); mesa.p(Coat_Weight=.35,Coat_Roughness=.13); poeira(mesa,.16,16)
par=N(mat('parede')); caixa_tex(par,'papel_bege',.8,.3,(.55,.95),(.75,.62,.50),.55); pre=N(mat('preto')).p(Base_Color=(.004,.004,.005),Roughness=.9); por=N(mat('porta')); caixa_tex(por,'porta',.9,.4,(.3,.6),(.55,.42,.34),.35)
pele=N(mat('pele')).p(Base_Color=(.045,.036,.032),Roughness=.45)
# ---------------------------------------------------------------- radio (frente em y = -.11)
Y=-.11; W,H=.60,.36
varre('caixa',[(0,.12),(0,Y+.010),(.0006,Y+.006),(.0022,Y+.0026),(.005,Y+.0006),(.0085,Y),(.012,Y+.0006),(.0145,Y+.0026),(.0158,Y+.006),(.0160,Y+.030)],W,H,.058,.016,.012,mad.m)
varre('friso',[(.0162,Y+.012),(.0162,Y+.0075),(.0172,Y+.0062),(.0192,Y+.0062),(.0202,Y+.0075),(.0202,Y+.014)],W,H,.058,.016,.012,lat.m)
yb=Y+.016; caixa('fascia',-.2835,.2835,yb-.004,yb+.03,.026,.1615,fas.m,.0025); plano('tecido',-.274,.274,.168,.3535,yb+.002,tec.m,(.040,.002)); caixa('barra',-.2825,.2825,yb-.0085,yb+.01,.1612,.1672,lat.m,.0014)
# dial com moldura
dx,dz0,dz1=.198,.0705,.1475; plano('dial',-dx,dx,dz0,dz1,yb-.0062,dial,(.006,.006)); 
def moldura(nome,cx,w,z0,h,r,y,m,l=.0062): o=varre(nome,[(0,y+.010),(0,y+.001),(.0009,y),(l*.55,y-.0004),(l*.9,y+.0016),(l,y+.0042),(l,y+.010)],w,h,r,r,z0,m); o.location.x=cx; return o
moldura('mold',0,2*dx+.0105,dz0-.0052,dz1-dz0+.0104,.0095,yb-.0128,lat.m); plano('vidro',-dx,dx,dz0,dz1,yb-.0098,vid,(.006,.006))
# olho magico, entre as letras e o mostrador
ez=.1865; o=torno('aro',[(.0098,yb+.004),(.0098,yb-.006),(.0108,yb-.0078),(.0128,yb-.0082),(.0146,yb-.0066),(.0152,yb-.003),(.0152,yb+.004)],lat.m,72); o.location=(0,0,ez); plano('olho',-.0103,.0103,ez-.0103,ez+.0103,yb-.0035,olho,(.0102,.0102))
bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=.0135,location=(0,yb+.0035,ez)); q=C.object; q.scale=(1,.72,1); q.data.materials.append(vid)
for p in q.data.polygons: p.use_smooth=True
# botoes
for sx in (-1,1):
    k=torno('botao',[(.0365,yb-.002),(.0375,yb-.006),(.0372,yb-.010),(.0345,yb-.012),(.0338,yb-.030),(.0330,yb-.0325),(.0308,yb-.0340),(.0262,yb-.0342),(.0250,yb-.0330),(.0001,yb-.0328)],baq.m,240,60,.00055,(yb-.0305,yb-.0119)); k.location=(sx*.2415,0,.109); k.rotation_euler=(0,math.radians(37 if sx<0 else -64),0)
    a=torno('tampa',[(.0246,yb-.0328),(.0246,yb-.0345),(.0236,yb-.0352),(.0215,yb-.0353),(.0205,yb-.0344),(.0001,yb-.0340)],lat.m,96); a.location=k.location; a.rotation_euler=k.rotation_euler
    p=caixa('ponto',-.0007,.0007,yb-.0350,yb-.0330,.0262,.0318,marf.m,.0003); p.location=k.location; p.rotation_euler=k.rotation_euler
# teclas
nomes=['GRAVE','OM','OC','FM','FONO','AGUDO']
def texto(s,f,tam,m,loc,ex=0,bv=0,esp=1.0,al='CENTER'):
    c=D.curves.new('t','FONT'); c.body=s; c.font=D.fonts.load(T+f+'.ttf',check_existing=True); c.size=tam; c.extrude=ex; c.bevel_depth=bv; c.bevel_resolution=3; c.align_x=al; c.space_character=esp; c.resolution_u=24; o=D.objects.new('t',c); sc.collection.objects.link(o); o.rotation_euler=(math.radians(90),0,0); o.location=loc; c.materials.append(m); return o
ouro=N(mat('ouro')).p(Base_Color=(.62,.44,.20),Roughness=.5,Metallic=.4).m
for i,nn in enumerate(nomes):
    x=(i-2.5)*.0405; ap=i==3; y=yb-(.0105 if ap else .0185); caixa('tecla',x-.0185,x+.0185,y,yb+.004,.0335 if not ap else .0322,.0475 if not ap else .0462,marf.m,.0024,5); texto(nn,'cond6',.0066,ouro,(x,yb-.0043,.0545),.0001)
# nome do jogo em letras de latao
t=texto('O OUVINTE','titulo',float(OP.get('letra',.0855)),latL.m,(0,yb-.0065,.2435),.0028,.00062,1.10)
# pes
for sx in (-1,1): caixa('pe',sx*.22-.02,sx*.22+.02,Y+.02,Y+.06,0,.0135,pre.m,.001)
# ---------------------------------------------------------------- mesa e objetos
o=caixa('mesa',-1.35,1.7,-2.4,.50,-.045,0,mesa.m,.006,4)
# fita cassete na frente, a direita
def fita(cx,cy,rz,z=0):
    G=D.objects.new('fita',None); sc.collection.objects.link(G); G.location=(cx,cy,z); G.rotation_euler=(0,0,rz); cz=N(mat('plast')).p(Base_Color=(.020,.020,.022),Roughness=.36,Coat_Weight=.2).m; pap=N(mat('papel_f')).p(Base_Color=(.62,.52,.36),Roughness=.85).m; tin=N(mat('tinta')).p(Base_Color=(.02,.03,.10),Roughness=.6).m; ps=[]
    ps.append(caixa('f1',-.0502,.0502,-.0319,.0319,0,.0088,cz,.0011,4)); ps.append(caixa('f2',-.0445,.0445,-.0075,.0265,.0088,.00895,pap,.0)); ps.append(caixa('f3',-.0215,.0215,-.0035,.0085,.0089,.0092,N(mat('jan')).p(Base_Color=(.01,.01,.012),Roughness=.08).m,.0002)); ps.append(caixa('f4',-.032,.032,-.0317,-.0195,.0088,.0104,cz,.0008))
    for sx in (-1,1):
        bpy.ops.mesh.primitive_torus_add(major_radius=.0050,minor_radius=.0011,major_segments=36,minor_segments=10,location=(sx*.0212,.0025,.0092)); q=C.object; q.data.materials.append(N(mat('eixo')).p(Base_Color=(.72,.70,.64),Roughness=.4).m); ps.append(q)
    e=texto('Clara  03/10','mao2',.0105,tin,(0,.0125,.00897)); e.rotation_euler=(0,0,0); ps.append(e)
    for q in ps: q.parent=G
    return G
def retrato(cx,cy,rz):
    G=D.objects.new('ret',None); sc.collection.objects.link(G); G.location=(cx,cy,.002); G.rotation_euler=(math.radians(-9),0,math.radians(rz)); m2=N(mat('mold2')); caixa_tex(m2,'nogueira',6,.3,(.12,.4),(.7,.42,.26),.55); m2.p(Coat_Weight=.4); i=N(mat('fam')); t=i.n('ShaderNodeTexImage'); t.image=img(AQUI+'familia.webp'); i.l(t.outputs['Color'],i.b.inputs['Base Color']); i.p(Roughness=.75)
    w,h=.098,.124; a=varre('q',[(0,.012),(0,.003),(.0012,.0008),(.0045,-.0004),(.0075,.0012),(.0090,.0030),(.0098,.0026),(.0108,.0044),(.0112,.0070)],w+.022,h+.022,.004,.004,0,m2.m); f=varre('q2',[(.0106,.0046),(.0112,.0036),(.0122,.0034),(.0130,.0050)],w+.022,h+.022,.004,.004,0,lat.m); b=plano('fam',-w/2,w/2,.011,.011+h,.0068,i.m); c=plano('vf',-w/2,w/2,.011,.011+h,.0052,vid)
    for q in (a,f,b,c): q.parent=G
retrato(.405,-.075,-17); g=fita(.565,-.17,math.radians(-9)); g.rotation_euler=(math.radians(76),0,math.radians(-14)); g.location.z=.031; caixa('livro',.515,.640,-.142,-.05,0,.022,N(mat('livro')).p(Base_Color=(.07,.012,.010),Roughness=.6).m,.002); caixa('livro2',.522,.632,-.138,-.055,.022,.041,N(mat('livro2')).p(Base_Color=(.018,.030,.026),Roughness=.62).m,.002)
# foto antiga encostada (a casa) a direita do radio
# ---------------------------------------------------------------- quarto e corredor
fz=-.75; yp=2.6; caixa('p1',-3.2,.58,yp,yp+.12,fz,2.2,par.m,0); caixa('p2',1.62,3.6,yp,yp+.12,fz,2.2,par.m,0); caixa('p3',.58,1.62,yp,yp+.12,1.95,2.4,par.m,0)
for a,b in [(.50,.60),(1.60,1.70)]: caixa('bat',a,b,yp-.03,yp+.15,fz,2.0,por.m,.008)
caixa('folha',1.60,1.65,yp-.86,yp-.02,fz,1.94,por.m,.006)   # folha da porta aberta para dentro do quarto
caixa('chao',-3.4,4.5,-3,12,fz-.1,fz,N(mat('chao')).p(Base_Color=(.05,.035,.026),Roughness=.35).m,0); cor=N(mat('corr')).p(Base_Color=(.16,.15,.14),Roughness=.85).m
caixa('ce',.30,.42,yp+.12,11,fz,3.4,cor,0); caixa('cd',4.0,4.12,yp+.12,11,fz,3.4,cor,0); caixa('ct',.30,4.12,yp+.12,11,3.2,3.3,cor,0)
# claridade fria no fim do corredor (janela com neblina)
fundo=mat('fundo'); n=N(fundo); u=n.n('ShaderNodeTexCoord'); g=n.n('ShaderNodeTexGradient',gradient_type='SPHERICAL'); mp=n.n('ShaderNodeMapping'); mp.inputs['Location'].default_value=(-.90,-.92,0); mp.inputs['Scale'].default_value=(1.62,1.62,1); n.l(u.outputs['UV'],mp.inputs['Vector']); n.l(mp.outputs['Vector'],g.inputs['Vector']); r=n.n('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(.012,.017,.024,1); r.color_ramp.elements[1].position=.95; r.color_ramp.elements[1].color=(.42,.56,.70,1); nb=n.n('ShaderNodeTexNoise'); nb.inputs['Scale'].default_value=3.2; nb.inputs['Detail'].default_value=5; n.l(u.outputs['UV'],nb.inputs['Vector']); mb=n.n('ShaderNodeMapRange'); mb.inputs['From Min'].default_value=.25; mb.inputs['From Max'].default_value=.75; mb.inputs['To Min'].default_value=.55; mb.inputs['To Max'].default_value=1.12; n.l(nb.outputs['Fac'],mb.inputs['Value']); mm=n.n('ShaderNodeMath',operation='MULTIPLY'); n.l(g.outputs['Color'],mm.inputs[0]); n.l(mb.outputs['Result'],mm.inputs[1]); n.l(mm.outputs[0],r.inputs['Fac']); e=n.n('ShaderNodeEmission'); e.inputs['Strength'].default_value=float(OP.get('fundo',.33)); n.l(r.outputs['Color'],e.inputs['Color']); n.l(e.outputs[0],n.o.inputs['Surface']); plano('fundo',.42,4.0,fz,3.2,10.8,fundo)
ele=OP.get('ele','0')
if ele!='0':
    d=np.load(AQUI+'monstro.npz'); V=d['V']; V=V-np.array([V[:,0].mean(),V[:,1].min(),V[:,2].mean()]); me=D.meshes.new('ele'); me.from_pydata([(v[0],-v[2],v[1]) for v in V],[],[tuple(int(i) for i in f) for f in d['F']]); o=obj('ele',me,pele.m); px,py,rz,es=dict(a=(2.26,8.9,-24,.90),b=(1.42,4.6,-20,.84))[ele]; o.location=(px,py,fz-(.74 if ele=='b' else 0)); o.rotation_euler=(0,0,math.radians(rz)); o.scale=(es,)*3
# ---------------------------------------------------------------- luzes
def area(nome,loc,alvo,tam,cor,w,tam2=None,ver=False):
    l=D.lights.new(nome,'AREA'); l.energy=w; l.color=cor; l.size=tam; 
    if tam2: l.shape='RECTANGLE'; l.size_y=tam2
    o=D.objects.new(nome,l); sc.collection.objects.link(o); o.location=loc; from mathutils import Vector; o.rotation_euler=(Vector(alvo)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=ver; return o
k=float(OP.get('luz',1)); area('lua',(-1.15,-.25,1.05),(0,-.05,.25),.34,(.50,.68,1.0),2.7*k); area('lua2',(-.9,.9,.95),(.1,0,.3),.30,(.50,.68,1.0),4.6*k); area('baixo',(.03,-.62,.03),(0,-.10,.27),.46,(1.0,.62,.26),.42*k,.05); cb=area('carta',(.10,-2.7,.62),(0,-.1,.20),1.5,(1.0,.80,.58),float(OP.get('carta',7)),.55); cb.visible_diffuse=False; cf=area('carta2',(-1.5,-1.9,.9),(0,-.1,.2),.9,(.55,.72,1.0),float(OP.get('carta2',8)),.9); cf.visible_diffuse=False; area('fr',(.05,-1.5,1.15),(0,-.1,.26),.7,(1.0,.74,.50),float(OP.get('frente',1.5))*k); area('obj',(.62,-.75,.42),(.48,-.1,.06),.22,(1.0,.76,.50),float(OP.get('obj',.55))); area('par',(-1.9,1.2,1.5),(-1.2,2.6,.6),.6,(.5,.68,1.0),float(OP.get('par',34))); area('cor',(2.6,9.8,1.7),(2.0,6.0,0),.9,(.55,.70,1.0),float(OP.get('corr',22)))
w=D.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.02,.03,.05,1); w.node_tree.nodes['Background'].inputs[1].default_value=.05
# ---------------------------------------------------------------- camera
cam=D.cameras.new('c'); co=D.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
larg=1.11; dist=1.70; cx=.1665; co.location=(cx,Y-dist,.085); co.rotation_euler=(math.radians(90),0,0); cam.sensor_width=36; cam.lens=36*dist/larg; cam.shift_y=(.133-.085)/larg; cam.dof.use_dof=True; cam.dof.focus_distance=dist-.012; cam.dof.aperture_fstop=float(OP.get('f',3.2)); cam.dof.aperture_blades=7
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=int(OP.get('am',40)); cy.use_denoising=False; cy.use_adaptive_sampling=True; cy.adaptive_threshold=float(OP.get('lim',.02)); cy.max_bounces=6; cy.diffuse_bounces=3; cy.glossy_bounces=4; cy.transparent_max_bounces=8; cy.sample_clamp_indirect=2.0; cy.sample_clamp_direct=0; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.seed=3
rx=int(OP.get('larg',960)); sc.render.resolution_x=rx; sc.render.resolution_y=rx*9//16; sc.render.resolution_percentage=100; sc.render.threads_mode='FIXED'; sc.render.threads=int(OP.get('nuc',3))
if 'borda' in OP: b=[float(v) for v in OP['borda'].split(',')]; sc.render.use_border=True; sc.render.use_crop_to_border=False; sc.render.border_min_x,sc.render.border_max_x,sc.render.border_min_y,sc.render.border_max_y=b
sc.view_settings.view_transform='Filmic'; sc.view_settings.look='Medium High Contrast'; sc.view_settings.exposure=float(OP.get('exp',0)); sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_depth='16'; sc.render.filepath=T+OP.get('saida','teste')+'.png'
bpy.ops.render.render(write_still=True); print('PRONTO',OP.get('saida','teste'))
