#!/usr/bin/env python3
"""Monta assets/baixar.json: o que cada tipo de aparelho baixa na primeira vez (rode sempre que mudar algo em assets/).

Perfis: fraco (Modo desempenho), simples (celular comum ou qualidade Baixa), bom (celular forte), pc (computador).
Cada linha: [caminho, tamanho em bytes, resumo do conteudo]. O resumo muda quando o arquivo muda, e o aparelho baixa de novo.
"""
import fnmatch, glob, hashlib, json, os

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
COMUM = ['manifesto.json', 'loja/*', 'papeis/*', 'telas/*', 'tex/texturas.json', 'tex/256/*', 'pessoa/pessoa.json']
MOVEIS = ['moveis/*.bin', 'moveis/*_2k.webp', 'moveis/folha4n_1k.webp']
MONSTRO = ['monstro3/ouvinte3_alta.bin', 'monstro3/ouvinte3_cor_2k.jpg', 'monstro3/ouvinte3_nor_alta_2k.jpg', 'monstro3/ouvinte3_rug_1k.jpg']
PERFIS = {
    'fraco': COMUM + ['sons1l/*', 'tex/512/*', 'pessoa/*_baixa.bin', 'pessoa/tex/512/*'],
    'simples': COMUM + ['sons1/*', 'tex/512/*', 'pessoa/*_baixa.bin', 'pessoa/tex/512/*'],
    'bom': COMUM + ['sons1/*', 'tex/512/*', 'tex/1k/*', 'pessoa/*_alta.bin', 'pessoa/tex/1k/*', 'pessoa/tex/2k/pele_cor.webp', 'pessoa/tex/512/pele_rug.webp'] + MOVEIS + MONSTRO,
}
PERFIS['pc'] = PERFIS['bom'] + ['monstro3/ouvinte3_cor_1k.jpg', 'monstro3/ouvinte3_nor_alta_1k.jpg', 'pessoa/tex/2k/*']


def main():
    base = os.path.join(RAIZ, 'assets')
    todos = sorted(os.path.relpath(p, base).replace(os.sep, '/') for p in glob.glob(os.path.join(base, '**'), recursive=True) if os.path.isfile(p))
    saida = {}
    for perfil, regras in PERFIS.items():
        for r in regras:
            if not any(fnmatch.fnmatch(a, r) for a in todos):
                raise SystemExit(f'{perfil}: nenhuma coisa bate com {r}')
        lista = []
        for a in todos:
            if any(fnmatch.fnmatch(a, r) for r in regras):
                with open(os.path.join(base, a), 'rb') as f:
                    d = f.read()
                lista.append(['assets/' + a, len(d), hashlib.sha1(d).hexdigest()[:8]])
        saida[perfil] = lista
        print(perfil, len(lista), 'arquivos,', round(sum(x[1] for x in lista) / 1e6, 1), 'MB')
    with open(os.path.join(base, 'baixar.json'), 'w') as f:
        json.dump(saida, f, separators=(',', ':'))


if __name__ == '__main__':
    main()
