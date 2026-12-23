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
