# folha.py — onde cada desenho fica na folha de texturas dos moveis (2048 x 2048, y de cima para baixo). Quem pinta: tools/moveis/pinta.py
REG = {
    'mostrador': (0, 0, 512, 724),        # relogio de pendulo
    'rosto': (512, 0, 1024, 512),         # rosto de porcelana da boneca
    'maquina': (1024, 0, 1792, 448),      # maquina de costura: preto com arabescos dourados
    'manometro': (1792, 0, 2048, 256),    # relogio de pressao da caldeira
    'olho': (1792, 256, 1984, 448),       # olho de vidro da boneca
    'datilo': (0, 724, 512, 1024),        # a folha presa na maquina de escrever
    **{f'rotulo{k}': (512 + 256 * (k % 6), 512 + 256 * (k // 6), 768 + 256 * (k % 6), 768 + 256 * (k // 6)) for k in range(12)},   # latas e vidros
    **{f'livro{k}': (64 * k, 1024, 64 * k + 64, 1536) for k in range(32)},   # lombadas
    **{f'caixa{k}': (256 * k, 1536, 256 * k + 256, 1792) for k in range(8)},   # etiquetas das caixas, adesivos do bau
    'teclas': (0, 1792, 704, 2048),       # 11 x 4 teclas da maquina de escrever
    'bau': (704, 1792, 1216, 2048),       # nome pintado no bau
    'chapinha': (1216, 1792, 1472, 2048), # chapa gravada da maquina de costura
}
# segunda folha (2048 x 1024): jornal, radio, sacos, brinquedos, loucas, espelho. Quem pinta: tools/moveis/pinta2.py
REG2 = {
    'jornal': (0, 0, 384, 512), 'radio': (384, 0, 896, 320), 'tambor': (384, 320, 896, 448),
    **{f'jogo{k}': (896, 64 * k, 1408, 64 * k + 64) for k in range(4)}, 'faixa': (896, 256, 1408, 384), 'prato': (896, 384, 1152, 640),
    'saco0': (1408, 0, 1664, 256), 'saco1': (1664, 0, 1920, 256), 'saco2': (1408, 256, 1664, 512), 'monograma': (1664, 256, 1920, 512),
    **{f'remedio{k}': (1920, 128 * k, 2048, 128 * k + 128) for k in range(4)},
    'espelho': (0, 512, 512, 1024), 'papelao0': (512, 512, 768, 768), 'papelao1': (512, 768, 896, 1024),
    'revista0': (896, 640, 1088, 896), 'revista1': (1088, 640, 1280, 896), 'retalho': (1280, 512, 1536, 768), 'biscoito': (1280, 768, 1536, 1024), 'croche': (896, 896, 1152, 1024), 'capa': (1152, 384, 1280, 512),
    **{f'bloco{k}': (1536 + 128 * (k % 4), 512 + 128 * (k // 4), 1664 + 128 * (k % 4), 640 + 128 * (k // 4)) for k in range(16)},
}
LETRAS = 'ELOUVABCDMNRSTIH' # a letra de cada bloco de montar

# terceira folha (2048 x 2048): o shopping da Temporada 2 — embalagens, livros, cartazes, cardapio, placas. Quem pinta: tools/moveis/pinta3.py
_T3 = [('moda0', 256, 384), ('moda1', 256, 384), ('tec', 256, 384), ('desap', 256, 384), ('esporte0', 256, 384), ('esporte1', 256, 384), ('refri', 192, 384), ('sapatoP', 256, 256), ('livroP', 256, 256), ('doceP', 256, 256), ('perfP', 256, 256), ('avisos', 256, 256), ('menu', 512, 256), ('mural', 512, 256),
    *[(f'papelao{k}', 224, 160) for k in range(4)], ('aluga', 256, 192), ('piso', 96, 192), *[(f'esp{k}', 24, 192) for k in range(48)], *[(f'eletro{k}', 160, 160) for k in range(10)], *[(f'brinq{k}', 128, 160) for k in range(12)],
    ('liquida', 512, 128), ('bolaF', 256, 128), ('bolaB', 256, 128), ('bolaV', 256, 128), ('perigo', 128, 128), ('promo', 128, 128), ('cruz', 128, 128), *[(f'capa{k}', 96, 128) for k in range(16)], *[(f'rot{k}', 64, 96) for k in range(12)], *[(f'rev{k}', 64, 88) for k in range(8)],
    *[(f'med{k}', 96, 64) for k in range(16)], *[(f'sap{k}', 128, 64) for k in range(4)], ('remfaixa', 512, 64), ('provador', 256, 64), ('caixa', 256, 64), ('teclas', 128, 64), ('ficha', 128, 64), ('fone', 96, 96), ('visor', 64, 32), ('precos', 512, 32)]
def _arruma(itens, L=2048): # prateleiras: do mais alto para o mais baixo
    R_, y, x, h = {}, 0, 0, 0
    for n, w, a in sorted(itens, key=lambda q: -q[2]):
        if x + w > L: y += h; x = 0; h = 0
        R_[n] = (x, y, x + w, y + a); x += w; h = max(h, a)
    return R_
REG3 = _arruma(_T3); ALTO3 = max(r[3] for r in REG3.values())
