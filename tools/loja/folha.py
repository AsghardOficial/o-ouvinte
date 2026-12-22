# junta PNGs transparentes sobre fundo escuro: python3 folha2.py saida.jpg cols lado arq...
import sys,glob
from PIL import Image,ImageDraw
sai,cols,lado=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); fs=[]
for a in sys.argv[4:]: fs+=sorted(glob.glob(a)) or []
lin=(len(fs)+cols-1)//cols; im=Image.new('RGB',(cols*lado,lin*lado),(24,21,19)); d=ImageDraw.Draw(im)
for k,f in enumerate(fs):
    a=Image.open(f).convert('RGBA').convert('RGBa').resize((lado,lado),Image.LANCZOS).convert('RGBA'); x,y=k%cols*lado,k//cols*lado
    bg=Image.new('RGBA',(lado,lado),(34+(k+k//cols)%2*8,30+(k+k//cols)%2*8,28+(k+k//cols)%2*8,255)); bg.alpha_composite(a); im.paste(bg.convert('RGB'),(x,y)); d.text((x+4,y+2),f.split('/')[-1][:-4],fill=(230,200,120))
im.save(sai,quality=90); print(len(fs))
