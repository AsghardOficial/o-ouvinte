# gera a lista de fotos por categoria -> loja/_f_<cat>.js
import json,sys
M={'manequim':True}
roupa={ # id: (alvo y, raio, giro)
 'roupa7':(1.07,.555,24),'roupa11':(1.09,.535,24),'roupa12':(0.97,.655,24),'roupa13':(1.09,.535,24),'roupa19':(1.02,.605,24)}
L={}
L['roupa']=[['roupa%d'%i,{'roupa':'roupa%d'%i},{'manequim':True,'semCabeca':True},dict(alvo=[0,roupa.get('roupa%d'%i,(1.130,.495,24))[0],0],raio=roupa.get('roupa%d'%i,(1.130,.495,24))[1],giro=roupa.get('roupa%d'%i,(1.130,.495,24))[2],alt=4)] for i in range(30)]
BU=dict(manequim=True,busto=True)
cab={0:(28,6),1:(38,8),2:(28,4),3:(30,5),4:(42,4),5:(30,6),6:(24,5),7:(36,5),8:(48,4),9:(128,6),10:(30,6),11:(48,8),12:(30,4)}
L['cabelo']=[['cab%d'%i,{'cabelo':'cab%d'%i,'roupa':'roupa8','corCabelo':0x54381f},BU,dict(alvo=[0,1.60,-.01],raio=.24,giro=cab[i][0],alt=cab[i][1],foco='fio',pontos=[[0,1.488,.09]],margem=[.06,.06,.16,.06],minimo=.155)] for i in range(13)]
ch={i:(30,7,1.625,.205) for i in range(1,23)}; FC={14:dict(raio=.7,pontos=[],margem=[.06,.06,.06,.06]),17:dict(foco=None,alvo=[0,1.575,.0],raio=.205)}
L['chapeu']=[['chapeu%d'%i,{'chapeu':'chapeu%d'%i,'roupa':'roupa8','cabelo':'cab1'},dict(BU,semFio=(i not in (10,17))),dict(alvo=[0,ch[i][2],0],raio=.26,giro=ch[i][0],alt=ch[i][1],foco='fio' if i in (10,17) else 'chapeu',pontos=[[0,1.488,.09],[0,1.70,0]],margem=[.06,.06,.16,.06],minimo=.150)|FC.get(i,{})] for i in range(1,23)]
ex={0:(212,8),2:(24,4),3:(205,4),4:(205,4),5:(192,4),6:(150,8),7:(212,8),8:(20,0),9:(30,6),10:(200,4),11:(320,6)}
ex={0:(212,8,{},{}),2:(24,4,{},{}),3:(205,4,{},{}),4:(205,4,{},{}),5:(192,4,{},{}),6:(150,8,{},{}),7:(212,8,{},{}),8:(-28,-6,{},{'rola':168,'luz':{'amb':1.9}}),9:(30,6,{'magro':.2},{}),10:(200,4,{},{}),11:(-62,6,{'magro':.2},{})}
L['extra']=[['extra%d'%i,{'extra':'extra%d'%i},dict({'so':'acessorio'},**ex[i][2]),dict(dict(alvo='auto',raio=1.2,giro=ex[i][0],alt=ex[i][1],foco='acessorio'),**ex[i][3])] for i in ex]
L['pele']=[['pele%d'%i,{'pele':'pele%d'%i,'tinta':'tinta0','roupa':'roupa8'},{},dict(alvo=[0,1.60,0],raio=.24,giro=24,alt=3,foco='fio',pontos=[[0,1.488,.09]],margem=[.06,.06,.16,.06])] for i in range(5)]
L['olho']=[['olho%d'%i,{'olho':'olho%d'%i},{},dict(alvo='olho',dx=0,dy=.0035,raio=.0195,giro=8,alt=1)] for i in range(9)]
L['tinta']=[['tinta%d'%i,{'tinta':'tinta%d'%i,'cabelo':'cab4'},{},dict(alvo=[0.012,1.56,-.10],raio=.046,giro=180,alt=0,rola=-24)] for i in range(12)]
L['lanterna']=[['lant%d'%i,{},{'lant':'lant%d'%i},dict(alvo=[.045,.040,0.03],raio=.150,giro=0,alt=0,luz=dict(amb=2.0,recE=4.2,recD=4.2,ench=.7,chave=2.1))] for i in range(5)]
L['skin']=[[k,{'skin':k},{'pele':True},dict(alvo=[0,1.0,0],raio=1.3,giro=24,alt=3,foco='tudo',recorte=r,margem=[.07,0,0,0])] for k,r in (('skin0',.40),('skinGru',.56),('skinNerd',.80),('skinPombo',.80),('skinUni',.80),('skinMarq',.80),('skinRoxo',.44),('skinGato',.40))]
LM=dict(chave=1.35,ench=.22,recE=3.0,recD=2.8,amb=1.0)
L['monstro']=[['mon%d'%i,{},{'mon':'mon%d'%i,'est':e,'qd':q},dict(alvo='cabeca',dy=dy,dx=dx,raio=r,giro=g,alt=al,luz=LM)] for i,e,q,dy,dx,r,g,al in ((0,'cacando',60,-.02,0,.195,16,-8),(1,'cacando',60,-.05,.02,.30,14,-6),(2,'cacando',60,.045,.01,.245,14,-6),(3,'cacando',60,.005,0,.235,14,-10),(4,'cacando',60,0,0,.215,14,-8))]
if len(sys.argv)>1:
    c=sys.argv[1]; ids=sys.argv[2].split(',') if len(sys.argv)>2 else None
    l=[x for x in L[c] if not ids or x[0] in ids]
    open('./fotos_loja/_f.js','w').write(open('./fotos_loja/teste2.js').read().replace('__L__',json.dumps(l)))
    print(len(l))
