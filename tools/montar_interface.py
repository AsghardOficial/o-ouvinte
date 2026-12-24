#!/usr/bin/env python3
# junta a interface nova (interface/*.css + interface/pecas/*.webp) dentro do index.html, em <style id="iu">
# uso: python3 tools/montar_interface.py            -> grava no index.html
#      python3 tools/montar_interface.py saida.css   -> so escreve o css pronto (para testar numa pagina aberta)
# no css: $grupo vira a lista de seletores de interface/grupos.json; peca(nome) vira a imagem de interface/pecas/nome.webp. Cada peca so pode aparecer UMA vez (ponha todos os seletores juntos).
import base64, json, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; D = R + 'interface/'
P = os.environ.get('PECAS_IU', D + 'pecas') + '/'
css = '\n'.join(open(D + f, encoding='utf-8').read() for f in sorted(os.listdir(D)) if f.endswith('.css'))
css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
# $grupo:active -> todos os seletores daquele grupo (interface/grupos.json), cada um com :active
G = json.load(open(D + 'grupos.json', encoding='utf-8')); css = re.sub(r'\$(\w+)((?:::?[\w-]+)*)', lambda m: ','.join(x + m[2] for x in G[m[1]]), css)
css = re.sub(r'\s+', ' ', css); css = re.sub(r'\s*([{};,>])\s*', r'\1', css); css = css.replace(';}', '}').replace(': ', ':').strip()
usos = re.findall(r'peca\((\w+)\)', css); rep = sorted({u for u in usos if usos.count(u) > 1})
if rep: sys.exit('ERRO: peca repetida no css: ' + ', '.join(rep))
peso = 0
def troca(m):
    global peso
    b = open(P + m[1] + '.webp', 'rb').read(); peso += len(b); return 'url("data:image/webp;base64,' + base64.b64encode(b).decode() + '")'
css = re.sub(r'peca\((\w+)\)', troca, css); assert '</style' not in css.lower()
if len(sys.argv) > 1: open(sys.argv[1], 'w', encoding='utf-8').write(css); print('css', len(css) // 1024, 'KB, pecas', peso // 1024, 'KB'); sys.exit()
A = R + 'index.html'; s = open(A, encoding='utf-8').read(); ini, fim = '<style id="iu">', '</style><!--/iu-->'
if ini in s: i = s.index(ini); j = s.index(fim, i) + len(fim)
else: i = j = s.index('<script>\n/**\n * @license')
s = s[:i] + ini + css + fim + ('' if ini in s else '\n\n') + s[j:]; assert s.count(ini) == 1
open(A, 'w', encoding='utf-8').write(s); print('interface no index.html:', len(css) // 1024, 'KB, pecas', peso // 1024, 'KB, total', len(s.encode()) // 1024, 'KB')
