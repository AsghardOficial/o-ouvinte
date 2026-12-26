# monta as fotos da loja: PNGs grandes e transparentes (um por item) -> folhas WebP por categoria
#   python3 tools/loja/monta_fotos.py <pasta com os PNG> [categorias]   (sem categorias: todas; com elas: so essas, o resto fica como esta)
# saida: assets/loja/<cat>_<versao>.webp (nitidas, 256 px por item) e motor/39_loja_dados.js (versao pequena que vai dentro do jogo)
import sys, os, io, json, base64, math
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); FONTE = sys.argv[1]; VERSAO = {'cabelo': 'd', 'mtp': 'b', 'mtm': 'b', 'mtf': 'b'}  # (mudou uma folha que ja esta no ar: troque a letra dela, o navegador guarda a antiga)
n = lambda p, a, b: ['%s%d' % (p, i) for i in range(a, b)]
CAT = {  # categoria: (ids, colunas, lado grande, lado pequeno, jeito)
  'roupa': (n('roupa', 0, 30), 6, 256, 104, 'busto'), 'cabelo': (n('cab', 0, 31), 6, 256, 104, 'busto'), 'chapeu': (n('chapeu', 1, 23), 6, 256, 104, 'busto'),
  'extra': (['extra0'] + n('extra', 2, 12), 4, 256, 104, 'solto'), 'lanterna': (n('lant', 0, 5), 5, 256, 104, 'solto'), 'pele': (n('pele', 0, 5), 5, 256, 104, 'busto'),
  'monstro': (n('mon', 0, 5), 5, 256, 104, 'busto'), 'skin': (['skin0', 'skinGru', 'skinNerd', 'skinPombo', 'skinUni', 'skinMarq', 'skinRoxo', 'skinGato'], 4, 256, 104, 'busto'),
  'tinta': (n('tinta', 0, 12), 6, 132, 48, 'cheio'), 'olho': (n('olho', 0, 9), 5, 132, 48, 'cheio'),
  # tela "Construa personagem" (tools/loja/fotos_moldes.js): partes do corpo; peso no corpo de homem e no de mulher
  'mtp': ('Pcorpo Pcabeca Ptronco Pbraco Pperna Ppes tipo peso pele cabelo rosto testa sobrancelha olhos nariz boca orelhas bochechas queixo maxilar pescoco ombros peito barriga cintura quadril braco antebraco mao coxa panturrilha'.split(), 6, 160, 60, 'parte'),
  'mtt': (n('tipo', 0, 2), 2, 340, 96, 'parte'),
  'mtm': (n('peso', 0, 6), 6, 160, 56, 'parte'), 'mtf': (n('peso', 0, 6), 6, 160, 0, 'parte')}  # (lado pequeno 0: so a versao nitida, pedida quando precisa)

# os 16 formatos de cada parte do rosto (41_rostos.js): uma folha para o rosto de homem (rh_) e uma para o de mulher (rm_), pedidas quando a pessoa abre a parte. As fotos ficam em <pasta>/rh e <pasta>/rm
PARTES = 'rosto testa sobrancelha olhos nariz boca orelhas bochechas queixo maxilar'.split(); CAT.update({s + p: (n(p, 0, 16), 4, 208, 0, 'parte') for p in PARTES for s in ('rh_', 'rm_')})

def ajusta(im, jeito):  # cor um pouco mais viva, contraste leve e, nos bustos, a base some no cartao
    a = np.asarray(im.convert('RGBA'), dtype=np.float32) / 255; c, al = a[..., :3], a[..., 3:4]
    l = (c * [0.3, 0.6, 0.1]).sum(-1, keepdims=True); c = l + (c - l) * 1.10; c = np.clip(c, 0, 1); c = c + (c * c * (3 - 2 * c) - c) * 0.30
    if jeito == 'parte':  # a foto some nas beiradas, como uma luz em cima da parte (nada de quadrado cortado)
        h = al.shape[0]; g = np.linspace(-1, 1, h); d = (np.abs(g[None, :]) ** 3.2 + np.abs(g[:, None]) ** 3.2) ** (1 / 3.2); k = np.clip((1.0 - d) / 0.24, 0, 1); al = al * (k * k * (3 - 2 * k))[..., None]
    if jeito == 'busto':
        h = al.shape[0]; y = np.linspace(0, 1, h)[:, None, None]; k = np.clip((1.0 - y) / 0.10, 0, 1); al = al * (k * k * (3 - 2 * k))
    return np.concatenate([np.clip(c, 0, 1), al], -1)

def reduz(a, lado):  # diminui com alfa certo (sem borda preta) e devolve a nitidez que a reducao tira
    p = np.concatenate([a[..., :3] * a[..., 3:4], a[..., 3:4]], -1); ch = [np.asarray(Image.fromarray(p[..., i].astype(np.float32), 'F').resize((lado, lado), Image.LANCZOS)) for i in range(4)]
    al = np.clip(ch[3], 0, 1); rgb = np.stack(ch[:3], -1)
    borra = lambda x: gaussian_filter(x, 0.7)
    nit = np.stack([rgb[..., i] + (rgb[..., i] - borra(rgb[..., i])) * 0.55 for i in range(3)], -1); nit = np.clip(nit, 0, al[..., None]); c = np.where(al[..., None] > 1e-3, nit / np.maximum(al[..., None], 1e-3), 0)
    return Image.fromarray((np.clip(np.concatenate([c, al[..., None]], -1), 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')

def folha(fotos, cols, lado, cheio):
    lin = math.ceil(len(fotos) / cols); im = Image.new('RGB' if cheio else 'RGBA', (cols * lado, lin * lado), (0, 0, 0) if cheio else (0, 0, 0, 0))
    for i, f in enumerate(fotos): f = reduz(f, lado); im.paste(f.convert('RGB') if cheio else f, (i % cols * lado, i // cols * lado))
    return im

def webp(im, q): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, alpha_quality=85, method=6); return b.getvalue()

def categoria(cat):
    ids, cols, G, P, jeito = CAT[cat]; onde = lambda i: next(p for p in (os.path.join(FONTE, cat, i + '.png'), os.path.join(FONTE, cat[:2], i + '.png'), os.path.join(FONTE, i + '.png')) if os.path.exists(p)); fotos = [ajusta(Image.open(onde(i)), jeito) for i in ids]; cheio = jeito == 'cheio'  # (mtf: o que nao tiver foto propria usa a de homem, como as orelhas)
    return cat, webp(folha(fotos, cols, G, cheio), (80 if cat[:3] in ('rh_', 'rm_') else 84) if jeito == 'parte' else 86), webp(folha(fotos, cols, P, cheio), 66) if P else b''

SAI = RAIZ + '/motor/39_loja_dados.js'; quais = sys.argv[2:] or list(CAT); dados, tG, tP = {}, 0, 0
if sys.argv[2:]: t = open(SAI).read(); dados = json.loads(t[t.index('{'):t.rindex('}') + 1])
os.makedirs(RAIZ + '/assets/loja', exist_ok=True)
with Pool(3) as pool: prontas = {c: (g, p) for c, g, p in pool.imap_unordered(categoria, sorted(quais, key=lambda c: -len(CAT[c][0])))}
for cat, (ids, cols, G, P, jeito) in CAT.items():
    if cat not in prontas: continue
    g, p = prontas[cat]; nome = '%s_%s.webp' % (cat, VERSAO.get(cat, 'a')); open(RAIZ + '/assets/loja/' + nome, 'wb').write(g); dados[cat] = {'arq': 'loja/' + nome, 'cols': cols, 'lin': math.ceil(len(ids) / cols), 'ids': ids, **({'img': base64.b64encode(p).decode()} if p else {})}
    tG += len(g); tP += len(p); print('%-9s %2d fotos  grande %4d KB  pequena %4d KB' % (cat, len(ids), len(g) // 1024, len(p) // 1024))
m = os.path.join(FONTE, 'moeda.png')  # a moeda de ouro (com a orelha) que aparece em todo lugar que mostra preco
if os.path.exists(m): dados['moeda'] = base64.b64encode(webp(reduz(ajusta(Image.open(m), 'solto'), 80), 82)).decode(); print('moeda     %d bytes' % (len(dados['moeda']) * 3 // 4))
open(SAI, 'w').write('// loja_dados.js - fotos pequenas dos itens da loja (gerado por tools/loja/monta_fotos.py; nao editar)\nJ.fotosDados = ' + json.dumps(dados, separators=(',', ':')) + ';\n')
print('total: grande %d KB, dentro do jogo %d KB (em texto: %d KB)' % (tG // 1024, tP // 1024, tP * 4 // 3 // 1024))
