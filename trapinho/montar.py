#!/usr/bin/env python3
"""Junta os arquivos de fontes/ em um so: trapinho/index.html (o jogo inteiro, sem precisar de internet)."""
import glob, os, re
AQUI = os.path.dirname(os.path.abspath(__file__)); F = os.path.join(AQUI, 'fontes'); le = lambda n: open(os.path.join(F, n), encoding='utf8').read()
js = '\n'.join(open(p, encoding='utf8').read() for p in sorted(glob.glob(os.path.join(F, '[0-9]*.js'))))
assert '</script' not in js.lower(), 'nao pode ter </script dentro do codigo'
# no estilo, 12u, 3w e 5v sao quadradinhos da tela (o jogo decide quantos pontos cada um tem): viram calc()
conta = lambda t: re.sub(r'(?<![\w#.-])(-?\d*\.?\d+)([uwv])(?![\w%-])', r'calc(var(--\2)*\1)', t)
css = le('letra.css') + conta(le('estilo.css')); pag = le('pagina.html').replace('/*ESTILO*/', css).replace('/*JOGO*/', "'use strict';\n(() => {\n" + re.sub(r"^'use strict';\s*", '', js, flags=re.M) + '\n})();')
with open(os.path.join(AQUI, 'index.html'), 'w', encoding='utf8') as f: f.write(pag)
print(f"index.html pronto: {len(pag.encode()) / 1024:.0f} KB, {js.count(chr(10))} linhas de codigo")
