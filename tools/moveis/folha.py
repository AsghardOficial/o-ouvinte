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

# quarta folha (2048 x 2048): as frentes das gavetas, o forro e a madeira de dentro, o latao dos puxadores. Tem relevo e brilho proprios (folha4n). Quem pinta: tools/moveis/pinta4.py
REG4 = {
    **{f'gA{k}': (0, 204 * k, 1024, 204 * k + 204) for k in range(3)},            # comoda antiga: raiz de nogueira espelhada (o veio continua de uma gaveta para a outra)
    **{f'gB{k}': (0, 612 + 204 * k, 1024, 816 + 204 * k) for k in range(3)},      # comoda dos anos 30: nogueira em chama com losango de marchetaria
    **{f'gC{k}': (0, 1224 + 204 * k, 1024, 1428 + 204 * k) for k in range(3)},    # comoda pintada: creme com flores, descascando
    'criadoA': (1024, 0, 1400, 172), 'criadoC': (1400, 0, 1776, 172), 'latao': (1776, 0, 2048, 256),
    'mesaA': (1024, 172, 1728, 292), 'mesaB': (1024, 292, 1728, 412), 'mesaP0': (1024, 412, 1472, 540), 'mesaP1': (1472, 412, 1920, 540),
    **{f'coz{k}': (1024, 540 + 152 * k, 2048, 692 + 152 * k) for k in range(2)},  # cozinha: gavetas pintadas
    'cozP0': (1024, 844, 1440, 1356), 'cozP1': (1440, 844, 1856, 1356),           # cozinha: portas
    'forro0': (1024, 1356, 1536, 1612), 'forro1': (1536, 1356, 2048, 1612), 'rabo': (1024, 1612, 1536, 1740), 'pinho': (1536, 1612, 2048, 1740),
    'pintado': (1024, 1740, 1332, 2048), 'pintadoV': (1332, 1740, 1640, 2048), 'tampo': (1640, 1740, 2048, 2048), 'branco': (1856, 844, 1920, 908), 'louca': (1920, 844, 1984, 908), 'espelhoF': (1728, 256, 1856, 412),
}

# quinta folha (2048 x 2048): o que tem dentro das gavetas e os objetos que enchem os comodos (cartas, fotos, baralho, lousa, biombo, mapas, rotulos). Quem pinta: tools/moveis/pinta5.py
_T5 = [*[(f'env{k}', 224, 144) for k in range(3)], *[(f'carta{k}', 176, 232) for k in range(2)], *[(f'foto{k}', 128, 160) for k in range(5)], *[(f'postal{k}', 160, 104) for k in range(2)], *[(f'nipe{k}', 80, 112) for k in range(8)],
    ('regua', 320, 32), ('metro', 384, 24), ('lapiscx', 160, 96), ('fosforo', 96, 64), ('charuto', 176, 128), ('sabon', 96, 64), ('talco', 192, 96), ('caderneta', 112, 144), ('relogioB', 96, 96), ('disco', 128, 128), ('balanca', 128, 128),
    ('veludo', 128, 128), *[(f'pano{k}', 128, 128) for k in range(4)], ('patch', 256, 256), ('vime', 128, 128), ('damasco', 192, 192), ('feltro', 160, 160), ('bolas', 512, 128), ('dama', 224, 224), ('gamao', 256, 224), ('partit', 256, 184), ('calend', 192, 272),
    ('mapaP', 368, 256), ('lousa', 480, 288), *[(f'biombo{k}', 168, 480) for k in range(4)], ('globo', 512, 256), *[(f'tela{k}', 208, 272) for k in range(3)], ('tapec', 400, 272), ('teatro', 320, 224), *[(f'vinho{k}', 96, 80) for k in range(3)], *[(f'carimbo{k}', 224, 88) for k in range(3)],
    ('circo', 176, 256), ('telhaB', 128, 96), ('tabuaB', 128, 96), *[(f'papelB{k}', 96, 96) for k in range(4)], ('trama', 128, 224), ('costas', 128, 128), ('latao5', 96, 96), ('preto5', 32, 32), ('branco5', 32, 32)]
REG5 = _arruma(_T5); ALTO5 = max(r[3] for r in REG5.values())
