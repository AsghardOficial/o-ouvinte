# pronto.py — junta o que os outros programas desta pasta fizeram e grava em assets/papeis (o que o jogo baixa)
# uso: python3 tools/telas/papeis/pronto.py <pasta com as imagens> <pasta com os pacotes @fontsource>
import sys, os, shutil, numpy as np
from PIL import Image, ImageEnhance
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))) + '/'; E, F = sys.argv[1] + '/', sys.argv[2]; S = R + 'assets/papeis/'; os.makedirs(S, exist_ok=True)
sys.dont_write_bytecode = True; sys.path.insert(0, R + 'tools/fontes'); tot = 0
def diz(n):
    global tot; t = os.path.getsize(S + n); tot += t; print('%-26s %6.1f KB' % (n, t / 1024))
for n in ['papel_b%d' % i for i in range(1, 8)] + ['foto_natal', 'foto_antena', 'foto_corredor', 'foto_jornal', 'foto_verso', 't3_michael', 't3_dupla', 't3_torre', 'folha']: shutil.copy(E + n + '.webp', S); diz(n + '.webp')
# gravador inteiro + remendos (a parte da fita sem etiqueta e a tecla de tocar solta), cortados nos mesmos lugares do css
a, b = Image.open(E + 'gravador.png').convert('RGBA'), Image.open(E + 'gravadorB.png').convert('RGBA'); W, H = a.size; print('gravador', a.size); y, x = np.mgrid[0:H, 0:W]; bd = np.clip(np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, H - 1 - y)) / (W * .042), 0, 1); q = np.asarray(a).copy(); q[..., 3] = (q[..., 3] * (bd * bd * (3 - 2 * bd))).astype(np.uint8); a = Image.fromarray(q) # a sombra some antes do fim da imagem
a.save(S + 'gravador.webp', quality=80, method=6); diz('gravador.webp'); c = lambda x, y, w, h: tuple(round(v) for v in (x * W, y * H, (x + w) * W, (y + h) * H))
b.crop(c(.33, .16, .635, .475)).convert('RGB').save(S + 'gravador_semetiq.webp', quality=78, method=6); diz('gravador_semetiq.webp'); b.crop(c(.48, .695, .10, .22)).convert('RGB').save(S + 'gravador_solta.webp', quality=80, method=6); diz('gravador_solta.webp')
Image.open(E + 'carretel.png').convert('RGBA').resize((112, 112), Image.LANCZOS).save(S + 'carretel.webp', quality=82, method=6); diz('carretel.webp')
# a mesa: nogueira escura com a luz de um abajur
m = Image.open(R + 'assets/tex/2k/nogueira_cor.jpg').convert('RGB'); w, h = m.size; m = m.crop((0, 0, w, int(w * .5625))).resize((1280, 720), Image.LANCZOS); q = np.asarray(m, np.float32) / 255; y, x = np.mgrid[0:720, 0:1280]; d = np.hypot((x - 470) / 760, (y - 300) / 520); luz = .20 + .80 * np.exp(-d ** 2 * 1.1); q = (q ** 1.12) * luz[..., None] * np.array([.92, .80, .70]) * .86
Image.fromarray((np.clip(q, 0, 1) * 255).astype(np.uint8)).save(S + 'mesa.webp', quality=66, method=6); diz('mesa.webp')
# figurinhas da colecao: 4 colunas x 3 linhas
mi = Image.new('RGB', (4 * 138, 3 * 105), (24, 17, 14))
for i, n in enumerate(['foto_natal', 'foto_antena', 'foto_corredor', 'foto_jornal'] + ['papel_b%d' % k for k in range(1, 8)] + ['fita']):
    im = b.crop(c(.35, .17, .60, .46)) if n == 'fita' else Image.open(E + n + '.webp').convert('RGBA'); im = a.crop(c(.42, .20, .456, .44)) if n == 'fita' else im; w, h = im.size
    k = max(138 / w, 105 / h) * 1.03; im = im.resize((round(w * k), round(h * k)), Image.LANCZOS); cel = Image.new('RGB', (138, 105), (24, 17, 14)); cel.paste(im, ((138 - im.width) // 2, (105 - im.height) // 2 if n != 'foto_corredor' else -30), im); mi.paste(cel, ((i % 4) * 138, (i // 4) * 105))
mi.save(S + 'minis.webp', quality=78, method=6); diz('minis.webp')
import fontes
for quem, pac in (('helena', 'la-belle-aurore'), ('artur', 'nothing-you-could-do'), ('davi', 'shadows-into-light'), ('clara', 'schoolbell'), ('michael', 'architects-daughter'), ('gazeta', 'old-standard-tt')): open(S + 'letra_' + quem + '.woff2', 'wb').write(fontes.corta(pac, '400', 'normal', fontes.BASE, F)); diz('letra_' + quem + '.woff2')
print('total %.0f KB' % (tot / 1024))
