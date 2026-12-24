#!/usr/bin/env python3
# junta a camada de aparencia (interface/*.css) dentro do index.html, em <style id="iu">
# uso: python3 tools/montar_interface.py            -> grava no index.html
#      python3 tools/montar_interface.py saida.css   -> so escreve o css pronto (para testar numa pagina aberta)
# no css: $grupo vira a lista de seletores de interface/grupos.json; onda(largura,altura,jeito) vira o desenho do som em barrinhas
# (d = some para a direita, e = cresce para a direita, m = cheio no meio), para usar como mask: a cor vem do background;
# grao() vira a textura fininha de interface/grao.webp (para os quadros nao ficarem chapados).
import base64, json, math, os, random, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; D = R + 'interface/'
css = '\n'.join(open(D + f, encoding='utf-8').read() for f in sorted(os.listdir(D)) if f.endswith('.css'))
css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
# $grupo:active -> todos os seletores daquele grupo (interface/grupos.json), cada um com :active
G = json.load(open(D + 'grupos.json', encoding='utf-8')); css = re.sub(r'\$(\w+)((?:::?[\w-]+)*)', lambda m: ','.join(x + m[2] for x in G[m[1]]), css)
css = re.sub(r'\s+', ' ', css); css = re.sub(r'\s*([{};,>])\s*', r'\1', css); css = css.replace(';}', '}').replace(': ', ':').strip()
def onda(m):
    l, a, jeito = int(m[1]), float(m[2]), m[3]; r = random.Random(l * 7 + ord(jeito)); n = l // 4; p = ''
    for i in range(n):
        t = i / (n - 1); env = {'d': (1 - t) ** 1.25 * min(1, .45 + t * 9), 'e': t ** 1.5, 'm': math.sin(math.pi * t) ** 1.1}[jeito]
        forma = .34 + .66 * abs(math.sin(i * .83 + 1.3 * math.sin(i * .31))); h = max(.6, (a - 2) * env * forma * (.72 + .28 * r.random())); p += 'M%d %.1fv%.1f' % (i * 4 + 1, (a - h) / 2, h)
    return 'url("data:image/svg+xml,%%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 %d %g\'%%3E%%3Cpath d=\'%s\' stroke=\'%%23000\' stroke-width=\'2\' stroke-linecap=\'round\'/%%3E%%3C/svg%%3E")' % (l, a, p)
css = re.sub(r'onda\((\d+),([\d.]+),(\w)\)', onda, css); css = css.replace('grao()', 'url(data:image/webp;base64,' + base64.b64encode(open(D + 'grao.webp', 'rb').read()).decode() + ')'); assert '</style' not in css.lower()
if len(sys.argv) > 1: open(sys.argv[1], 'w', encoding='utf-8').write(css); print('css', len(css) // 1024, 'KB'); sys.exit()
A = R + 'index.html'; s = open(A, encoding='utf-8').read(); ini, fim = '<style id="iu">', '</style><!--/iu-->'
if ini in s: i = s.index(ini); j = s.index(fim, i) + len(fim)
else: i = j = s.index('<script>\n/**\n * @license')
s = s[:i] + ini + css + fim + ('' if ini in s else '\n\n') + s[j:]; assert s.count(ini) == 1
open(A, 'w', encoding='utf-8').write(s); print('interface no index.html:', len(css) // 1024, 'KB, total', len(s.encode()) // 1024, 'KB')
