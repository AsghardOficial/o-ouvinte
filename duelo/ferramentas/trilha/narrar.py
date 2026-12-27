"""Grava as falas do narrador com a voz neural livre Kokoro-82M (Apache-2.0), a mesma ferramenta de voz do jogo (tools/gerar_narracao.py).
   KOKORO_DIR=pasta python narrar.py roteiro.json ../../som/voz      (a pasta precisa de kokoro-v1.0.onnx ou .int8.onnx e voices-v1.0.bin)"""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'tools'))
import numpy as np
import gerar_narracao as gn
from g2p_ptbr import fonemizar

ABRE = {'pode ': ('pˈodʒy', 'pˈɔdʒy'), 'toque': ('tˈoky', 'tˈɔky'), 'fera': ('fˈeɾæ', 'fˈɛɾæ'), 'olpe': ('ɡˈowpy', 'ɡˈɔwpy')}      # vogais abertas no portugues do Brasil
VOZ, TOM = {'pm_alex': .6, 'pm_santa': .4}, -1.3
def fala(K, txt, cabe):
    vel = .80
    for _ in range(8):
        p = []
        for f in gn.frases(txt):
            fo = fonemizar(f)
            for k, (a, b) in ABRE.items(): fo = fo.replace(a, b) if k in txt.lower() + ' ' else fo
            p += [gn.aparar(K.falar(fo, VOZ, vel / 2 ** (TOM / 12))), np.zeros(int(.34 * gn.SR))]
        x = np.concatenate(p[:-1]); x = gn.signal.resample(x, int(round(len(x) / 2 ** (TOM / 12))))
        if len(x) / gn.SR <= cabe: break
        vel *= max(1.03, len(x) / gn.SR / cabe)
    return x, vel
if __name__ == '__main__':
    R = json.load(open(sys.argv[1])); sai = sys.argv[2]; os.makedirs(sai, exist_ok=True); K = gn.Kokoro(os.environ['KOKORO_DIR']); L = []
    for i, x in enumerate([x for x in R['textos'] if x['tipo'] == 'fala']):
        y, vel = fala(K, x['txt'], x['d'] + .25); y = gn.passa(y, 'highpass', 65, 2); y = gn.eq(y, ('lowshelf', 170, .7, 3.), ('peak', 420, 1.2, -2.), ('peak', 3200, 1., 2.2), ('highshelf', 7500, .7, 2.)); y = gn.compressor(y, -24, 2.6); y = np.concatenate([y, np.zeros(int(.9 * gn.SR))]); y = gn.sala(y, 1.5, .17); y = gn.nivelar(y, -17.5); y[-2400:] *= np.linspace(1, 0, 2400)
        d = gn.gravar_mp3(y, f'{sai}/{i + 1:02d}.mp3', 80); L.append({'T': round(x['T'] + .12, 2), 'arq': f'{i + 1:02d}.mp3', 'dur': d, 'txt': x['txt']}); print(f"{x['T']:7.2f} cabe {x['d']:.1f}  falou {d - .9:.2f}  vel {vel:.2f}  {x['txt']}", flush=True)
    json.dump(L, open(f'{sai}/voz.json', 'w'), ensure_ascii=False, separators=(',', ':'))
