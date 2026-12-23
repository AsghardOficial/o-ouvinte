"""Compacta um modulo do jogo antes de ir para o index.html (que precisa ficar abaixo de 25 MB).

Tira comentarios e espacos e encurta os nomes locais; nao reescreve a logica (compress desligado) e nao mexe nos nomes globais.
Os fontes em motor/, temporada2/ e parte2/ continuam legiveis. Usa o terser (npm), guardado em ~/.cache/o-ouvinte; sem ele, o texto entra como esta.
Para montar sem compactar:  LEGIVEL=1 python3 tools/montar_motor.py
"""
import hashlib
import os
import subprocess

CASA = os.path.join(os.path.expanduser('~'), '.cache', 'o-ouvinte')
OPCOES = '{compress:false,mangle:true,format:{comments:false,ecma:2020,max_line_len:4000}}'
_JS = "const t=require('terser');let s='';process.stdin.setEncoding('utf8').on('data',d=>s+=d).on('end',()=>t.minify(s,%s).then(r=>process.stdout.write(r.code)).catch(e=>{console.error(e.message,e.line,e.col);process.exit(1)}))" % OPCOES


def _tem_terser():
    if os.path.isdir(os.path.join(CASA, 'node_modules', 'terser')):
        return True
    os.makedirs(CASA, exist_ok=True)
    r = subprocess.run(['npm', 'install', '--silent', '--no-fund', '--no-audit', 'terser@5'], cwd=CASA, capture_output=True)
    return r.returncode == 0 and os.path.isdir(os.path.join(CASA, 'node_modules', 'terser'))


def compacta(nome, txt):
    if os.environ.get('LEGIVEL') or nome.endswith('_dados.js'):  # os arquivos de dados ja sao so numeros
        return txt
    guarda = os.path.join(CASA, 'feitos', hashlib.sha256((OPCOES + txt).encode()).hexdigest() + '.js')
    if os.path.exists(guarda):
        with open(guarda, encoding='utf-8') as f:
            return f.read()
    try:
        if not _tem_terser():
            raise OSError('sem terser')
        r = subprocess.run(['node', '-e', _JS], input=txt, cwd=CASA, capture_output=True, text=True, encoding='utf-8')
    except OSError as e:
        print(f'aviso: {nome} entrou sem compactar ({e})')
        return txt
    if r.returncode or not r.stdout.strip():
        raise SystemExit(f'{nome}: {r.stderr.strip()[:300]}')
    os.makedirs(os.path.dirname(guarda), exist_ok=True)
    out = '// ' + nome + '\n' + r.stdout.strip()
    with open(guarda, 'w', encoding='utf-8') as f:
        f.write(out)
    return out
