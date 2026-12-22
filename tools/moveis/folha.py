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
