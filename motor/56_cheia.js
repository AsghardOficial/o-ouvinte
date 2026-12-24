// 56_cheia.js — A CASA CHEIA (Temporada 1): o que falta para os comodos enormes deixarem de parecer vazios.
// Paredes no meio dos comodos, colunas, vigas e umas trezentas pecas (tools/moveis/pecas_h1 a h6) nos lugares da lista PECAS.
// As listas abaixo sao JSON puro: tools/moveis/planta.py le as mesmas linhas e confere tudo em cima da planta de verdade
// (nada na frente de porta, janela, quadro, gaveta, esconderijo, nascimento, camera de cena nem no caminho da fuga).
// Tudo igual em todo aparelho: a colisao vem da tabela, nunca do modelo (celular fraco mostra a versao de caixas).
window.J = window.J || {};
J.casaCheia = (() => {
  // paredes novas, em metros do mundo: [andar, x0, z0, x1, z1, [[centro, largura, tipo], ...]]
  const PAREDES = /*PAREDES*/[
    [0, 13.5, 2.45, 15.3, 2.45, []], // banheiro: divisoria do vaso
    [0, 13.5, 18, 15.7, 18, []], // hall / corredor
    [0, 31.9, 10.4, 31.9, 15, []], [0, 31.9, 10.4, 33.3, 10.4, []], // cozinha: area de servico
    [1, 0, 17.6, 4.3, 17.6, []], // casal: closet
    [1, 0, 8.5, 3.9, 8.5, []], // hospedes: canto da cama
    [1, 28.4, 5.25, 28.4, 15, [[8.2, 2.2, "arco"]]], [1, 28.4, 10.1, 32.2, 10.1, []] // banheiro de cima: lavanderia, vaso e pia, banho
  ]/*fim PAREDES*/;
  // vigas de madeira no forro: [andar, x0, z0, x1, z1, largura, altura]; as largas passam por cima das colunas e dos pilares
  const VIGAS = /*VIGAS*/[
    [0, 0.1, 17.0, 13.44, 17.0, 0.16, 0.13], [0, 0.1, 20.3, 13.44, 20.3, 0.16, 0.13], [0, 0.1, 23.6, 13.44, 23.6, 0.16, 0.13], [0, 3.4, 13.56, 3.4, 26.9, 0.12, 0.1], [0, 6.75, 13.56, 6.75, 26.9, 0.12, 0.1], [0, 10.1, 13.56, 10.1, 26.9, 0.12, 0.1], // sala
    [0, 0.1, 3.5, 13.44, 3.5, 0.16, 0.13], [0, 0.1, 9.9, 13.44, 9.9, 0.16, 0.13], [0, 3.4, 0.1, 3.4, 13.44, 0.12, 0.1], [0, 10.2, 0.1, 10.2, 13.44, 0.12, 0.1], // escritorio
    [0, 22.56, 18.0, 35.9, 18.0, 0.24, 0.2], [0, 22.56, 24.0, 35.9, 24.0, 0.16, 0.13], [0, 25.4, 15.06, 25.4, 26.9, 0.14, 0.12], [0, 32.2, 15.06, 32.2, 26.9, 0.14, 0.12], // jantar
    [0, 22.56, 5.4, 35.9, 5.4, 0.16, 0.13], [0, 22.56, 10.4, 35.9, 10.4, 0.16, 0.13], [0, 26.9, 0.1, 26.9, 14.94, 0.12, 0.1], [0, 31.9, 0.1, 31.9, 14.94, 0.12, 0.1], // cozinha
    [0, 13.56, 18.0, 22.44, 18.0, 0.26, 0.22], [0, 13.56, 20.2, 22.44, 20.2, 0.14, 0.12], [0, 13.56, 24.2, 22.44, 24.2, 0.14, 0.12], // hall
    [0, 16.1, 5.31, 16.1, 18.0, 0.24, 0.2], [0, 13.56, 9.2, 19.44, 9.2, 0.14, 0.12], [0, 13.56, 12.9, 19.44, 12.9, 0.14, 0.12], [0, 13.56, 16.4, 19.44, 16.4, 0.14, 0.12], // corredor
    [1, 0.1, 17.6, 13.44, 17.6, 0.2, 0.15], [1, 0.1, 21.4, 13.44, 21.4, 0.16, 0.13], [1, 0.1, 24.9, 13.44, 24.9, 0.16, 0.13], [1, 4.56, 13.56, 4.56, 26.9, 0.12, 0.1], [1, 9.2, 13.56, 9.2, 26.9, 0.12, 0.1], // casal
    [1, 0.1, 4.4, 13.44, 4.4, 0.16, 0.13], [1, 0.1, 8.5, 13.44, 8.5, 0.2, 0.15], [1, 3.9, 0.1, 3.9, 13.44, 0.12, 0.1], [1, 9.2, 0.1, 9.2, 13.44, 0.12, 0.1], // hospedes
    [1, 15.6, 5.31, 15.6, 20.94, 0.24, 0.2], [1, 13.56, 7.7, 22.44, 7.7, 0.14, 0.12], [1, 13.56, 14.4, 22.44, 14.4, 0.14, 0.12], [1, 13.56, 18.9, 22.44, 18.9, 0.14, 0.12], // corredor de cima
    [1, 16.4, 21.06, 16.4, 26.9, 0.14, 0.12], [1, 20.2, 21.06, 20.2, 26.9, 0.14, 0.12], [1, 16.4, 0.1, 16.4, 5.19, 0.14, 0.12], [1, 19.6, 0.1, 19.6, 5.19, 0.14, 0.12], // costura e rouparia
    [1, 22.56, 18.0, 35.9, 18.0, 0.16, 0.13], [1, 22.56, 24.0, 35.9, 24.0, 0.16, 0.13], [1, 26.4, 15.06, 26.4, 26.9, 0.12, 0.1], [1, 32.1, 15.06, 32.1, 26.9, 0.12, 0.1], // crianca
    [1, 25.6, 0.1, 25.6, 5.19, 0.14, 0.12], [1, 30.6, 0.1, 30.6, 5.19, 0.14, 0.12], [1, 33.4, 0.1, 33.4, 5.19, 0.14, 0.12], // deposito
    [-1, 13.6, 5.1, 26.96, 5.1, 0.24, 0.2], [-1, 13.6, 13.2, 19.44, 13.2, 0.24, 0.2], [-1, 22.56, 9.6, 26.96, 9.6, 0.24, 0.2], [-1, 13.6, 17.7, 35.9, 17.7, 0.24, 0.2], [-1, 27.04, 12.4, 35.9, 12.4, 0.24, 0.2], [-1, 27.04, 7.6, 35.9, 7.6, 0.24, 0.2], // porao
    [-1, 15.0, 0.1, 15.0, 20.9, 0.1, 0.14], [-1, 17.3, 0.1, 17.3, 20.9, 0.1, 0.14], [-1, 19.3, 0.1, 19.3, 20.9, 0.1, 0.14], [-1, 21.0, 0.1, 21.0, 7.42, 0.1, 0.14], [-1, 21.0, 16.58, 21.0, 20.9, 0.1, 0.14], [-1, 22.7, 0.1, 22.7, 20.9, 0.1, 0.14], [-1, 24.9, 0.1, 24.9, 20.9, 0.1, 0.14],
    [-1, 28.6, 0.1, 28.6, 20.9, 0.1, 0.14], [-1, 30.6, 0.1, 30.6, 20.9, 0.1, 0.14], [-1, 32.6, 0.1, 32.6, 20.9, 0.1, 0.14], [-1, 34.6, 0.1, 34.6, 20.9, 0.1, 0.14]
  ]/*fim VIGAS*/;
  // colisao de cada peca, na medida do modelo: [x, z, meia largura, meio fundo, y0, y1]
  const COLISAO = /*COLISAO*/{
    "adega": [[0.01, 0.18, 0.83, 0.17, 0, 1.74]], "aquecedor": [[0.06, -0.0, 0.37, 0.09, 0, 0.68]], "armAco": [[-0.0, 0.02, 0.33, 0.29, 0, 1.95]],
    "armadura": [[-0.03, 0.04, 0.36, 0.25, 0, 2.39]], "arqT": [[-0.01, 0.03, 0.27, 0.29, 0, 0.88]], "balancaPe": [[0, 0.05, 0.17, 0.22, 0, 1.54]],
    "bancoPintor": [[-0.0, 0.0, 0.17, 0.17, 0, 0.81]], "bancoSap": [[0.01, -0.0, 0.55, 0.25, 0, 0.42]], "banquete": [[0.0, 0.02, 1.05, 0.57, 0, 1.22]],
    "banquinho": [[-0.0, -0.0, 0.15, 0.15, 0, 0.57]], "berco": [[0.01, 0.0, 0.65, 0.35, 0, 1.57]], "bicicleta": [[0, 0, 0.12, 0.86, 0, 0.98]], "bilhar": [[0.01, 0.01, 1.29, 0.75, 0, 0.81]],
    "biombo": [[0, -0.1, 0.92, 0.09, 0, 1.88]], "boiler": [[0, 0, 0.23, 0.23, 0, 2.4]], "bonecaL": [[0.01, 0.01, 0.11, 0.07, 0, 0.39]],
    "borne": [[0, 0, 0.72, 0.72, 0, 1.65], [0, 0, 0.45, 0.8, 0, 0.5], [0, 0, 0.8, 0.45, 0, 0.5]], "busto": [[0.02, 0.02, 0.21, 0.21, 0, 1.64]], "cabana": [[0, 0.02, 0.66, 0.8, 0, 1.35]],
    "cadT": [[0.01, -0.02, 0.21, 0.25, 0, 0.94]], "cadeira": [[0.01, -0.03, 0.23, 0.27, 0, 1.02]], "cadeiraBalanco": [[0.0, -0.11, 0.33, 0.37, 0, 1.2]],
    "cadeiraRodas": [[0.02, -0.01, 0.39, 0.51, 0, 1.14]], "caixaDagua": [[0, 0, 0.57, 0.57, 0, 2.3], [0.85, 0, 0.14, 0.14, 0, 2.3]], "camaFerro": [[-0.03, 0.01, 0.45, 1.01, 0, 1.11]],
    "canosC": [[0, 0.14, 1.18, 0.12, 0, 1.7]], "carrinhoBar": [[0.06, 0.0, 0.49, 0.23, 0, 0.99]], "carrinhoBebe": [[-0.02, 0.13, 0.25, 0.67, 0, 1.03]],
    "carrinhoCha": [[0.06, 0.0, 0.49, 0.23, 0, 0.84]], "carrinhoMao": [[0.0, 0.01, 0.33, 0.61, 0, 0.7]], "carteira": [[0.01, 0.22, 0.31, 0.51, 0, 0.82]],
    "carvao": [[0, 0.08, 0.86, 0.6, 0, 0.72]], "casaBonecas": [[0.01, -0.02, 0.57, 0.31, 0, 1.33]], "cavaleteA": [[0, 0, 0.34, 0.28, 0, 1.8]], "cavaleteB": [[0, 0, 0.34, 0.28, 0, 1.9]],
    "cavaleteC": [[0, 0, 0.34, 0.28, 0, 1.75]], "cepo": [[0.0, 0.0, 0.33, 0.31, 0, 0.9]], "cestoRoupa": [[0.12, 0, 0.36, 0.2, 0, 0.67]], "chaise": [[0.1, -0.01, 0.93, 0.35, 0, 0.93]],
    "closetV": [[0.02, 0.02, 0.51, 0.23, 0, 2.1]], "cofreP": [[-0.01, 0.0, 0.37, 0.35, 0, 1.18]], "coluna": [[0, 0, 0.18, 0.18, 0, 2.4]], "cristaleira14": [[0.01, 0.02, 0.73, 0.19, 0, 1.99]],
    "dossel": [[0.98, 1.2, 0.06, 0.06, 0, 2.4], [-0.98, 1.2, 0.06, 0.06, 0, 2.4], [0.98, -1.2, 0.06, 0.06, 0, 2.4], [-0.98, -1.2, 0.06, 0.06, 0, 2.4]],
    "engradados": [[0, 0.05, 0.86, 0.36, 0, 0.98], [0.2, 0.6, 0.55, 0.32, 0, 0.45]], "escadaBib": [[0, 0.27, 0.25, 0.27, 0, 2.19]], "escadaP": [[0.0, 0.0, 0.23, 0.45, 0, 2.19]],
    "espelhoPe": [[-0.02, -0.01, 0.31, 0.01, 0, 1.68]], "estante14A": [[0.0, 0.0, 0.71, 0.17, 0, 1.99]], "estante14B": [[0.0, 0.0, 0.71, 0.17, 0, 1.99]],
    "ferrorama": [[0.02, 0.02, 0.85, 0.57, 0, 0.21]], "fogaoLenha": [[0.0, 0.02, 0.89, 0.43, 0, 2.31]], "gaiola": [[-0.0, 0.0, 0.21, 0.21, 0, 1.63]],
    "globoChao": [[0.0, 0.02, 0.27, 0.29, 0, 0.96]], "gramofone": [[-0.03, -0.02, 0.29, 0.29, 0, 1.58]], "guardaChuva": [[-0.01, -0.0, 0.11, 0.15, 0, 0.89]],
    "latoes": [[0.08, 0.02, 0.4, 0.27, 0, 0.66]], "lavadora": [[0, -0.1, 0.29, 0.4, 0, 1.26]], "lenhaP": [[0.01, 0.26, 0.99, 0.25, 0, 1.08]], "lousaPe": [[0.01, 0.08, 0.63, 0.15, 0, 1.51]],
    "lustreCaido": [[0, 0, 0.4, 0.4, 0, 0.6]], "malas": [[0.02, -0.02, 0.43, 0.27, 0, 0.63]], "mesaC": [[-0.0, -0.0, 0.33, 0.33, 0, 0.75]], "mesaCorte": [[0.01, 0.02, 0.93, 0.47, 0, 0.93]],
    "mesaCoz": [[0, 0, 0.85, 0.42, 0, 0.86]], "mesaJogo": [[-0.01, -0.01, 0.51, 0.51, 0, 0.95]], "mesaMapas": [[0.01, 0.0, 0.85, 0.51, 0, 1.03]], "natalP": [[0.02, 0, 0.56, 0.56, 0, 2.1]],
    "noiva": [[0, -0.2, 0.42, 0.6, 0, 1.7]], "oratorio": [[0, 0.17, 0.37, 0.17, 0, 1.8]], "paleteP": [[0.01, -0.0, 0.61, 0.49, 0, 0.14]], "piaT": [[-0.0, -0.01, 0.25, 0.23, 0, 1.96]],
    "pianoC": [[0.03, -0.25, 0.86, 0.8, 0, 1.0], [0.03, 0.95, 0.34, 0.45, 0, 0.6]], "pilar": [[0, 0, 0.28, 0.28, 0, 2.4]], "roca": [[-0.02, 0.01, 0.37, 0.09, 0, 1.1]],
    "rolosTecido": [[0.12, -0.04, 0.42, 0.28, 0, 1.39]], "sacaria": [[0.23, -0.05, 0.8, 0.24, 0, 0.77], [-0.1, 0.1, 0.36, 0.42, 0, 0.7]], "tabuaPassar": [[-0.06, -0.01, 0.55, 0.17, 0, 1.03]],
    "tacos": [[0, 0.05, 0.48, 0.05, 0.08, 1.85]], "tamborP": [[0.02, 0.02, 0.27, 0.27, 0, 0.88]], "tanque": [[0.0, 0.02, 0.57, 0.29, 0, 0.96]], "tapetesV": [[-0.02, 0.03, 0.79, 0.17, 0, 2.4]],
    "tear": [[0, 0.18, 0.72, 0.84, 0, 1.6]], "teatrinho": [[0.02, 0.02, 0.63, 0.23, 0, 1.78]], "telasPilha": [[0, 0.24, 0.58, 0.2, 0, 1.2], [0.6, 0.33, 0.22, 0.12, 0, 0.7]],
    "telefoneMesa": [[-0.02, 0.0, 0.21, 0.23, 0, 0.88]], "telescopio": [[0.02, -0.04, 0.3, 0.26, 0, 1.4]], "tonelTres": [[0, 0.05, 0.98, 0.52, 0, 1.63]],
    "triciclo": [[0, 0.02, 0.24, 0.42, 0, 0.69]], "ursao": [[0, 0.15, 0.46, 0.36, 0, 1.3]], "varal": [[0, 0, 0.84, 0.03, -1.5, 0]], "varalB": [[0, 0, 0.84, 0.03, -1.3, 0]],
    "varalPe": [[0.01, -0.0, 0.51, 0.23, 0, 1.12]], "vassouras": [[0.17, 0.2, 0.4, 0.17, 0, 1.4]], "vitrineC": [[0.02, 0.02, 0.59, 0.31, 0, 0.88]]
  }/*fim COLISAO*/;
  // [peca, andar, x, z, giro (1 = 90 graus), { y: altura no modelo, teto: 1, s: escala, ok: zonas liberadas... }]
  const PECAS = /*PECAS*/[
    // ===== SALA DE ESTAR =====
    ["tapete", 0, 5.5, 24.75, 0, {"w": 4.4, "d": 3.0, "cor": "#4a1a1a"}],
    ["bilhar", 0, 5.5, 24.75, 0], ["luminariaB", 0, 5.5, 24.75, 0, {"teto": 1}], ["tacos", 0, 6.3, 26.86, 2],
    ["tapete", 0, 11.0, 17.5, 0, {"w": 3.0, "d": 3.0, "cor": "#3a1a2a"}],
    ["mesaJogo", 0, 11.0, 17.5, 0, {"g": 1}], ["cadeira", 0, 11.0, 16.5, 0, {"g": 1}], ["cadeira", 0, 11.0, 18.5, 2, {"g": 1}], ["cadeira", 0, 12.02, 17.5, 3, {"g": 1}],
    ["gramofone", 0, 13.0, 18.8, 3], ["busto", 0, 13.08, 20.4, 3], ["busto", 0, 13.08, 23.6, 3],
    ["cortinaArco", 0, 13.37, 22.0, 3, {"y": 2.04, "ok": "arco"}],
    ["biombo", 0, 6.05, 19.2, 1], ["carrinhoBar", 0, 0.47, 21.95, 1], ["veado", 0, 0.14, 21.9, 1, {"y": 1.48}],
    ["lustreCaido", 0, 9.3, 20.4, 0.3], ["lustreM", 0, 11.0, 17.5, 0.4, {"teto": 1}],
    ["quadrinhos", 0, 13.42, 16.9, 3, {"y": 1.38}], ["prateleiraP", 0, 13.35, 15.2, 3, {"y": 1.32}], ["arandela", 0, 13.42, 19.75, 3, {"y": 1.45}], ["arandela", 0, 13.42, 24.4, 3, {"y": 1.45}],
    ["chaoPapeis", 0, 5.0, 16.1, 0.2], ["chaoLivros", 0, 1.6, 17.4, 1.1], ["chaoGarrafas", 0, 1.6, 23.5, 0.4],
    // ===== ESCRITORIO =====
    ["estante14B", 0, 3.625, 2.25, 1, {"g": 2}], ["estante14A", 0, 3.625, 4.13, 1, {"g": 2}], ["estante14A", 0, 3.175, 2.25, 3, {"g": 2}], ["estante14B", 0, 3.175, 4.13, 3, {"g": 2}],
    ["estante14A", 0, 3.625, 10.25, 1, {"g": 3}], ["estante14B", 0, 3.625, 12.13, 1, {"g": 3}], ["estante14B", 0, 3.175, 10.25, 3, {"g": 3}], ["estante14A", 0, 3.175, 12.13, 3, {"g": 3}],
    ["estante14B", 0, 10.425, 2.95, 1, {"g": 4}], ["estante14A", 0, 10.425, 4.83, 1, {"g": 4}], ["estante14A", 0, 9.975, 2.95, 3, {"g": 4}], ["estante14B", 0, 9.975, 4.83, 3, {"g": 4}],
    ["tapete", 0, 6.8, 4.0, 0, {"w": 3.4, "d": 2.4, "cor": "#3a2a1a"}], ["mesaMapas", 0, 6.8, 4.0, 0],
    ["globoChao", 0, 8.75, 1.0, 0], ["telescopio", 0, 1.4, 6.9, 3], ["vitrineC", 0, 3.4, 7.2, 1],
    ["cofreP", 0, 8.7, 12.97, 2], ["arqT", 0, 11.55, 0.51, 0], ["arqT", 0, 12.2, 0.51, 0], ["gaiola", 0, 12.95, 10.5, 0],
    ["escadaBib", 0, 3.93, 11.2, 1, {"g": 3}], ["tapete", 0, 10.9, 11.3, 0, {"w": 3.8, "d": 2.6, "cor": "#3a2a1a"}],
    ["mapaParede", 0, 4.95, 13.42, 2, {"y": 1.4}], ["mundi", 0, 13.42, 11.6, 3, {"y": 1.78}], ["calendario", 0, 5.05, 0.13, 0, {"y": 1.55}], ["relogioParede", 0, 8.7, 13.42, 2, {"y": 1.78}], ["prateleiraP", 0, 11.9, 0.2, 0, {"y": 1.32}],
    ["busto", 0, 13.1, 8.0, 3], ["chaoPapeis", 0, 4.95, 2.5, 0.6], ["chaoLivros", 0, 5.0, 11.2, 0.3], ["chaoLivros", 0, 1.9, 9.9, 2.2], ["chaoFolhas", 0, 1.6, 8.6, 0], ["pele", 0, 6.85, 10.85, 0], ["lustreM", 0, 6.8, 7.4, 0, {"teto": 1}],
    // ===== BANHEIRO =====
    ["toaT", 0, 14.5, 2.58, 0, {"y": 1.15}], ["aquecedor", 0, 22.29, 3.0, 3], ["cestoRoupa", 0, 21.75, 4.75, 2], ["balancaPe", 0, 15.25, 0.42, 0],
    ["boiler", 0, 21.95, 0.45, 0], ["banquinho", 0, 21.35, 1.5, 0], ["varalPe", 0, 20.3, 3.5, 0.15], ["prateleiraP", 0, 18.3, 5.1, 2, {"y": 1.25}], ["bancoSap", 0, 18.3, 4.85, 2], ["espelhoPe", 0, 13.68, 3.9, 1], ["chaoRoupas", 0, 18.7, 2.3, 0.4],
    // ===== HALL E CORREDOR =====
    ["coluna", 0, 15.96, 18.0, 0, {"ok": "velha"}], ["tapete", 0, 15.5, 19.75, 0, {"w": 2.7, "d": 2.7, "cor": "#2a1a3a"}], ["borne", 0, 15.5, 19.75, 0], ["telefoneMesa", 0, 13.96, 20.4, 1],
    ["malas", 0, 15.2, 26.25, 2], ["guardaChuva", 0, 16.0, 26.62, 0], ["vitrineC", 0, 20.75, 26.45, 2], ["armadura", 0, 22.0, 18.86, 3],
    ["arandela", 0, 13.58, 18.55, 1, {"y": 1.45}], ["arandela", 0, 22.42, 23.55, 3, {"y": 1.45}], ["chaoFolhas", 0, 18.4, 25.5, 0.7],
    ["coluna", 0, 16.1, 9.2, 0], ["vitrineC", 0, 16.1, 11.05, 1], ["coluna", 0, 16.1, 12.9, 0], ["busto", 0, 16.1, 14.65, 1], ["coluna", 0, 16.1, 16.4, 0],
    ["armadura", 0, 14.0, 7.4, 1], ["arandela", 0, 13.58, 10.25, 1, {"y": 1.45}], ["arandela", 0, 13.58, 15.25, 1, {"y": 1.45}], ["arandela", 0, 19.42, 10.75, 3, {"y": 1.45, "ok": "rota"}], ["arandela", 0, 19.42, 14.6, 3, {"y": 1.45, "ok": "rota"}], ["chaoReboco", 0, 15.0, 15.7, 0.5],
    // ===== SALA DE JANTAR =====
    ["tapete", 0, 32.5, 24.45, 0, {"w": 4.2, "d": 3.0, "cor": "#3a1a1a"}], ["banquete", 0, 32.5, 24.35, 0, {"g": 5}], ["lustreM", 0, 32.5, 24.6, 0.1, {"teto": 1, "s": 0.85}], ["tapete", 0, 28.8, 17.0, 0, {"w": 1.7, "d": 3.0, "cor": "#3a1a1a"}], ["tapete", 0, 34.35, 18.8, 0, {"w": 2.4, "d": 2.8, "cor": "#3a1a1a"}],
    ["cadT", 0, 31.85, 23.2, 0.05, {"g": 5}], ["cadT", 0, 33.1, 23.2, -0.08, {"g": 5}], ["cadT", 0, 31.85, 25.5, 2, {"g": 5}], ["cadT", 0, 33.2, 25.6, 2.2, {"g": 5}],
    ["coluna", 0, 25.4, 18.0, 0], ["coluna", 0, 32.2, 18.0, 0], ["carrinhoCha", 0, 24.4, 19.3, 1],
    ["mesaC", 0, 24.9, 24.3, 0, {"g": 6}], ["cadT", 0, 24.9, 23.4, 0, {"g": 6}], ["cadT", 0, 24.85, 25.2, 2, {"g": 6}], ["busto", 0, 22.95, 20.35, 1], ["busto", 0, 22.95, 23.65, 1],
    ["chaise", 0, 34.7, 19.5, 1], ["tapecaria", 0, 30.75, 15.08, 0, {"y": 1.95, "s": 0.85}], ["cristaleira14", 0, 29.6, 26.64, 2], ["quadrinhos", 0, 24.5, 26.87, 2, {"y": 1.38}], ["arandela", 0, 27.4, 15.08, 0, {"y": 1.45}],
    ["cortinaArco", 0, 22.63, 22.0, 1, {"y": 2.04, "ok": "arco"}], ["chaoCacos", 0, 29.7, 24.6, 0.3],
    // ===== COZINHA =====
    ["fogaoLenha", 0, 23.07, 11.0, 1], ["lenhaP", 0, 22.6, 13.5, 1], ["sacaria", 0, 25.3, 14.42, 2], ["latoes", 0, 27.0, 14.52, 2], ["cristaleira14", 0, 30.75, 14.69, 2],
    ["paneleiro", 0, 28.8, 4.37, 0, {"teto": 1, "ok": "ilha"}], ["cepo", 0, 25.6, 6.7, 0.1, {"g": 9}], ["gancho", 0, 25.45, 6.75, 0.3, {"teto": 1, "s": 0.72, "g": 9}], ["gancho", 0, 25.95, 6.55, 1.2, {"teto": 1, "s": 0.8, "g": 9}], ["engradados", 0, 32.0, 6.6, 0], ["cadT", 0, 24.7, 10.2, 3.2],
    ["tanque", 0, 33.2, 14.55, 2], ["lavadora", 0, 34.9, 14.27, 2], ["varal", 0, 32.35, 12.6, 1, {"y": 2.0}], ["tabuaPassar", 0, 33.9, 12.4, 1], ["cestoRoupa", 0, 35.4, 13.25, 2],
    ["relogioParede", 0, 22.58, 9.05, 1, {"y": 1.78}], ["calendario", 0, 22.58, 4.5, 1, {"y": 1.55}], ["prateleiraP", 0, 26.9, 14.85, 2, {"y": 1.32}], ["mesaCoz", 0, 27.0, 11.95, 0], ["vassouras", 0, 22.6, 8.95, 1], ["prateleiraP", 0, 31.75, 12.2, 3, {"y": 1.3}], ["relogioParede", 0, 31.82, 13.7, 3, {"y": 1.7}], ["calendario", 0, 31.82, 11.1, 3, {"y": 1.45}], ["chaoCacos", 0, 24.2, 9.0, 1.2], ["chaoGarrafas", 0, 31.0, 9.2, 0.3],
    // ===== QUARTO DO CASAL =====
    ["coluna", 1, 4.56, 17.6, 0, {"ok": "velha"}], ["closetV", 1, 1.0, 17.2, 2], ["closetV", 1, 2.45, 17.2, 2], ["espelhoPe", 1, 3.7, 17.42, 2], ["malas", 1, 0.75, 15.3, 1], ["chaoRoupas", 1, 1.9, 16.0, 0.3],
    ["dossel", 1, 1.56, 23.6, 1, {"s": 0.9, "ok": "gaveta,camaCasal,criado2"}], ["noiva", 1, 7.2, 20.0, 2], ["chaise", 1, 6.3, 23.1, 0], ["lustreM", 1, 6.4, 23.1, 0.2, {"teto": 1}], ["mesaC", 1, 8.35, 23.1, 0], ["biombo", 1, 10.6, 22.9, 1], ["espelhoPe", 1, 13.35, 21.3, 3], ["oratorio", 1, 13.41, 19.75, 3],
    ["tapete", 1, 9.8, 16.4, 0, {"w": 3.6, "d": 2.6, "cor": "#3a2030"}], ["berco", 1, 9.0, 15.6, 0], ["cadeiraBalanco", 1, 10.7, 17.0, 2.8], ["tapecaria", 1, 8.85, 13.58, 0, {"y": 1.95}],
    ["quadrinhos", 1, 11.6, 26.87, 2, {"y": 1.38}], ["gaiola", 1, 12.95, 25.35, 0], ["chaoCacos", 1, 11.8, 24.6, 0.4], ["chaoPapeis", 1, 4.7, 21.2, 0.8], ["chaoVelas", 1, 8.9, 20.4, 0.2],
    // ===== QUARTO DE HOSPEDES =====
    ["pianoC", 1, 6.9, 7.7, 0], ["lustreM", 1, 6.9, 7.0, 0.3, {"teto": 1}], ["cadeiraRodas", 1, 1.9, 6.6, 3.1], ["cavaleteA", 1, 4.3, 4.2, 3.7], ["cavaleteB", 1, 6.5, 3.3, 0.1], ["cavaleteC", 1, 10.6, 6.7, 3.2], ["bancoPintor", 1, 4.6, 5.6, 0.3], ["telasPilha", 1, 9.4, 13.41, 2], ["telasPilha", 1, 13.41, 3.0, 3],
    ["camaFerro", 1, 9.6, 10.95, 1], ["biombo", 1, 10.75, 8.6, 0], ["busto", 1, 7.8, 2.1, 0.3], ["mesaC", 1, 2.9, 3.6, 0], ["malas", 1, 9.9, 0.75, 0], ["espelhoPe", 1, 5.0, 13.3, 2], ["quadrinhos", 1, 13.42, 11.3, 3, {"y": 1.38}],
    ["chaoPapeis", 1, 5.6, 4.9, 0.3], ["chaoFolhas", 1, 2.3, 5.0, 0.5], ["chaoVelas", 1, 9.0, 8.2, 0.9],
    // ===== CORREDOR DE CIMA =====
    ["coluna", 1, 15.6, 7.7, 0], ["coluna", 1, 15.6, 14.4, 0], ["coluna", 1, 15.6, 18.9, 0], ["carrinhoBebe", 1, 17.9, 10.0, 2.2], ["vitrineC", 1, 19.0, 14.7, 3], ["busto", 1, 19.1, 9.2, 3], ["bonecaL", 1, 20.75, 16.94, 2], ["oratorio", 1, 13.59, 19.8, 1],
    ["arandela", 1, 13.58, 7.3, 1, {"y": 1.45}], ["arandela", 1, 13.58, 14.75, 1, {"y": 1.45}], ["arandela", 1, 22.42, 19.9, 3, {"y": 1.45}], ["malas", 1, 15.3, 20.3, 2], ["quadrinhos", 1, 14.7, 5.33, 0, {"y": 1.38}], ["relogioParede", 1, 15.3, 20.92, 2, {"y": 1.78}],
    ["chaoReboco", 1, 18.0, 7.5, 0.2], ["chaoFolhas", 1, 15.2, 8.3, 0.4], ["chaoPapeis", 1, 18.2, 17.4, 0.9],
    // ===== COSTURA E ROUPARIA =====
    ["tear", 1, 14.95, 23.3, 0], ["mesaCorte", 1, 19.3, 24.2, 0], ["roca", 1, 20.6, 26.4, 0.1], ["rolosTecido", 1, 15.4, 21.62, 0], ["cestoRoupa", 1, 16.6, 26.4, 0], ["calendario", 1, 22.42, 22.4, 3, {"y": 1.55}], ["prateleiraP", 1, 20.7, 26.8, 2, {"y": 1.32}], ["chaoRoupas", 1, 17.0, 24.8, 0.8],
    ["varal", 1, 19.7, 3.95, 1, {"y": 2.0}], ["varalB", 1, 20.7, 4.0, 1, {"y": 2.0}], ["tabuaPassar", 1, 15.3, 0.6, 0], ["cestoRoupa", 1, 16.9, 0.55, 0], ["armAco", 1, 22.02, 4.6, 3], ["chaoRoupas", 1, 20.0, 1.7, 0.2],
    // ===== QUARTO DA CRIANCA =====
    ["casaBonecas", 1, 25.4, 15.5, 0], ["cabana", 1, 23.9, 23.0, 1], ["ferrorama", 1, 27.0, 24.4, 0], ["lousaPe", 1, 30.55, 15.78, 0], ["carteira", 1, 30.1, 17.4, 0], ["carteira", 1, 31.15, 17.4, 0],
    ["ursao", 1, 35.1, 19.25, 3], ["teatrinho", 1, 35.54, 17.2, 3], ["tapete", 1, 32.8, 18.5, 0, {"w": 2.4, "d": 2.8, "cor": "#2a3a5a"}], ["triciclo", 1, 26.6, 20.2, 0.6], ["mundi", 1, 27.3, 15.08, 0, {"y": 1.78}], ["prateleiraP", 1, 22.65, 16.6, 1, {"y": 1.32}],
    ["chaoBrinq", 1, 33.7, 22.9, 0.4], ["chaoBrinq", 1, 25.6, 19.2, 1.7], ["chaoPapeis", 1, 31.2, 21.2, 0.2],
    // ===== BANHEIRO DE CIMA E DEPOSITO =====
    ["boiler", 1, 22.95, 14.4, 0], ["tanque", 1, 25.0, 14.55, 2], ["lavadora", 1, 26.75, 14.27, 2], ["cestoRoupa", 1, 27.95, 12.6, 3], ["varal", 1, 25.4, 11.5, 0, {"y": 2.0}], ["varalB", 1, 25.9, 9.9, 0, {"y": 2.0}], ["tabuaPassar", 1, 24.0, 8.9, 1], ["vassouras", 1, 22.6, 10.4, 1],
    ["bancoSap", 1, 28.78, 12.6, 1], ["toaT", 1, 28.54, 12.6, 1, {"y": 1.2}], ["balancaPe", 1, 30.9, 9.72, 2], ["piaT", 1, 31.6, 5.65, 0], ["prateleiraP", 1, 33.2, 5.4, 0, {"y": 1.2}], ["cestoRoupa", 1, 33.0, 5.6, 0], ["biombo", 1, 32.6, 13.3, 1], ["banquinho", 1, 33.3, 14.0, 0], ["cadT", 1, 34.9, 9.0, 3.1], ["chaoRoupas", 1, 31.0, 11.9, 0.5], ["aquecedor", 1, 30.6, 14.79, 2], ["espelhoPe", 1, 29.7, 10.32, 0], ["bancoSap", 1, 32.0, 8.0, 0.1],
    ["natalP", 1, 34.5, 2.9, 3], ["bicicleta", 1, 28.9, 4.8, 1], ["tapetesV", 1, 32.95, 4.86, 2, {"s": 0.85}], ["malas", 1, 24.1, 0.75, 0], ["escadaP", 1, 23.3, 4.8, 1], ["espelhoPe", 1, 31.1, 0.3, 0], ["chaoPapeis", 1, 29.6, 3.6, 0.4], ["chaoLivros", 1, 26.1, 1.9, 0.8],
    // ===== PORAO =====
    ["pilar", -1, 17.3, 5.1, 0], ["pilar", -1, 17.3, 13.2, 0], ["pilar", -1, 21.0, 5.1, 0], ["pilar", -1, 24.9, 9.6, 0], ["pilar", -1, 24.9, 17.7, 0],
    ["adega", -1, 17.33, 8.25, 1, {"g": 7}], ["adega", -1, 17.27, 8.25, 3, {"g": 7}], ["adega", -1, 17.33, 10.36, 1, {"g": 7}], ["lenhaP", -1, 20.2, 0.14, 0], ["carrinhoMao", -1, 20.4, 3.0, 1.3],
    ["tamborP", -1, 25.6, 0.65, 0], ["tamborP", -1, 26.45, 0.62, 0], ["tamborP", -1, 26.1, 1.5, 0.3], ["armAco", -1, 26.52, 3.2, 3], ["engradados", -1, 23.9, 3.7, 0], ["gancho", -1, 21.3, 6.6, 0, {"teto": 1}], ["gancho", -1, 24.1, 14.8, 0.5, {"teto": 1}],
    ["escadaP", -1, 14.4, 1.2, 0], ["malas", -1, 14.25, 6.25, 1], ["paleteP", -1, 15.6, 13.0, 0.05], ["canosC", -1, 22.59, 12.0, 1], ["bicicleta", -1, 26.45, 8.3, 0],
    ["chaoReboco", -1, 19.0, 5.6, 0.2], ["chaoGarrafas", -1, 18.6, 12.4, 0.6], ["chaoVelas", -1, 23.6, 17.6, 0.3], ["chaoPapeis", -1, 15.6, 2.4, 0.4],
    // ===== PORAO DOS FUNDOS E CALDEIRA =====
    ["tonelTres", -1, 31.5, 11.21, 0], ["adega", -1, 35.86, 15.65, 3], ["adega", -1, 35.86, 17.75, 3], ["pilar", -1, 28.6, 12.4, 0], ["pilar", -1, 34.4, 17.7, 0], ["mesaC", -1, 28.4, 19.4, 0, {"g": 8}], ["cadT", -1, 27.6, 19.4, 1, {"g": 8}], ["cadT", -1, 29.25, 19.35, 3.1, {"g": 8}],
    ["chaoGarrafas", -1, 34.2, 17.6, 0.2], ["chaoCacos", -1, 30.4, 13.1, 0.7],
    ["caixaDagua", -1, 28.0, 9.55, 0], ["carvao", -1, 31.4, 0.98, 0], ["carrinhoMao", -1, 29.7, 3.6, 0.3], ["canosC", -1, 33.0, 10.41, 2], ["canosC", -1, 27.09, 7.35, 1], ["tamborP", -1, 35.35, 9.95, 0], ["tamborP", -1, 35.3, 9.1, 0.5], ["armAco", -1, 35.44, 1.25, 3], ["pilar", -1, 28.95, 7.6, 0], ["chaoReboco", -1, 32.6, 8.6, 0.3], ["chaoCacos", -1, 29.2, 5.0, 0.9]
  ]/*fim PECAS*/;

  const leve = () => J.cfg.d.qualidade === 'baixa' || (J.mobile && !J.celForte), cor = new THREE.Color(), feitos = {};
  let mCor = null;
  // versao de caixas (celular fraco ou sem internet): o que e de madeira usa a madeira dos moveis; o resto, um material so com a cor nos vertices
  function caixas(nome, mad) {
    const ch = nome + mad; if (feitos[ch]) return feitos[ch]; const L = ((J.CHEIA_SIMPLES || {})[nome] || []).filter(b => b[0] === mad); if (!L.length) return null;
    const P = [], N = [], U = [], C = [], I = [], tile = 1.3 / 1.25;
    for (const [, hex, x0, y0, z0, x1, y1, z1] of L) {
      const a = [x0 / 100, y0 / 100, z0 / 100], b = [x1 / 100, y1 / 100, z1 / 100]; cor.set('#' + hex).convertSRGBToLinear();
      for (let e = 0; e < 3; e++) for (const l of [0, 1]) { // duas faces em cada eixo
        const u = (e + 1) % 3, v = (e + 2) % 3, k = P.length / 3, du = b[u] - a[u], dv = b[v] - a[v];
        for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = [0, 0, 0], n = [0, 0, 0]; p[e] = l ? b[e] : a[e]; p[u] = i ? b[u] : a[u]; p[v] = j ? b[v] : a[v]; n[e] = l ? 1 : -1; P.push(...p); N.push(...n); U.push(i * du / tile, j * dv / tile); C.push(cor.r, cor.g, cor.b); }
        if (l) I.push(k, k + 1, k + 2, k, k + 2, k + 3); else I.push(k, k + 2, k + 1, k, k + 3, k + 2);
      }
    }
    const g = new THREE.BufferGeometry(), at = (n, l, t) => g.setAttribute(n, new THREE.Float32BufferAttribute(l, t)); at('position', P, 3); at('normal', N, 3); at('uv', U, 2); if (!mad) at('color', C, 3); g.setIndex(I); return feitos[ch] = g;
  }
  // api.peca(nome, x, y, z, giro, opcoes): qualquer modelo do pacote, no lugar exato (metros do mundo), com a colisao da tabela
  function fabrica(api, h) {
    const { base, ctx, K } = h; api.ajuda = h;
    api.peca = (nome, x, y, z, rot, o) => {
      o = o || {}; const e = o.s || 1, ang = rot * Math.PI / 2, co = Math.cos(ang), se = Math.sin(ang), reto = Math.abs(rot - Math.round(rot)) < 0.02 ? 1 : 0.88; y += ((o.y || 0) + (o.teto ? 2.4 : 0)) * K + (/^chao/.test(nome) ? 0.007 : 0); // (o que esta espalhado no chao fica por cima do tapete)
      const g = base(x, y, z, rot); g.userData.cheia = nome; if (e !== 1) g.scale.multiplyScalar(e);
      for (const [lx, lz, hx, hz, y0, y1] of COLISAO[nome] || []) {
        const q = K * e, cx = x + (lx * co + lz * se) * q, cz = z + (-lx * se + lz * co) * q, wx = (Math.abs(co) * hx + Math.abs(se) * hz) * q * reto, wz = (Math.abs(se) * hx + Math.abs(co) * hz) * q * reto;
        const c = ctx.colisor(cx - wx, cz - wz, cx + wx, cz + wz, y + y0 * q, y + y1 * q); if (c) c.cheia = true;
      }
      if (J.moveis3D && J.moveis3D.tem(nome)) return J.moveis3D.por(g, nome, h);
      if (!mCor) { mCor = new THREE.MeshStandardMaterial({ roughness: 0.8, vertexColors: true }); Object.assign(mCor.userData, { lin: true, corLin: true, hdFeito: true, semRelevo: true, relevoAuto: false }); }
      for (const m of [0, 1]) { const q = caixas(nome, m); if (!q) continue; const me = new THREE.Mesh(q, m ? h.m.madeira() : mCor); me.castShadow = me.receiveShadow = true; me.userData.estatico = true; g.add(me); }
      return {};
    };
  }
  // viga (quinas embaixo) ou corrimao (quinas em cima e embaixo): uma peca comprida entre dois pontos, com a madeira no sentido do comprimento
  function tora(x0, z0, x1, z1, y, w, a, mat, corr, tom, frio) {
    const L = Math.hypot(x1 - x0, z1 - z0), q = Math.min(w, a) * (corr ? 0.32 : 0.16), P = [], N = [], U = [], C = [], I = [], per = corr ? [[-w / 2, -q], [-w / 2, -a + q * 0.5], [-w / 2 + q * 0.5, -a], [w / 2 - q * 0.5, -a], [w / 2, -a + q * 0.5], [w / 2, -q], [w / 2 - q, 0], [-w / 2 + q, 0], [-w / 2, -q]] : [[-w / 2, 0], [-w / 2, -a + q], [-w / 2 + q, -a], [w / 2 - q, -a], [w / 2, -a + q], [w / 2, 0]];
    let v = 0; for (let k = 0; k < per.length - 1; k++) {
      const [s0, t0] = per[k], [s1, t1] = per[k + 1], l = Math.hypot(s1 - s0, t1 - t0), nx = (t1 - t0) / l, ny = -(s1 - s0) / l, b = P.length / 3;
      for (const [e, s, t, vv] of [[0, s0, t0, v], [L, s0, t0, v], [L, s1, t1, v + l], [0, s1, t1, v + l]]) { P.push(e, t, s); N.push(0, ny, nx); U.push((e + x0 * 0.37 + z0 * 0.61) / 1.3, vv / 1.3 + x0 * 0.13 + z0 * 0.29); const c = tom * (corr ? 1 : 0.55 + 0.45 * Math.min(1, -t / (a - q))); if (frio) C.push(c * 0.72, c * 0.86, c); else C.push(c, c * 0.93, c * 0.85); }
      I.push(b, b + 1, b + 2, b, b + 2, b + 3); v += l;
    }
    const g = new THREE.BufferGeometry(), at = (n, l, t) => g.setAttribute(n, new THREE.Float32BufferAttribute(l, t)); at('position', P, 3); at('normal', N, 3); at('uv', U, 2); at('color', C, 3); g.setIndex(I);
    const m = new THREE.Mesh(g, mat); m.position.set(x0, y, z0); m.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); m.castShadow = !!corr; m.receiveShadow = true; m.userData.estatico = true; m.userData.cheia = 'viga'; return m;
  }
  // o que se mexe sozinho
  const VIVAS = {
    cadeiraBalanco(q, c, i) { const b = q.balanco; if (!b) return; J.juntarGrupo(b); c.dinamico({ atualizar(t) { const f = Math.max(0, Math.sin(t * 0.13 + i)); b.rotation.x = Math.sin(t * 2.05) * 0.085 * f * f; } }); }, // balanca, para, e recomeca
    armAco(q, c, i) { const p = q.porta; if (p) { p.rotation.y = -0.18 - (i * 0.37 % 1) * 0.5; p.userData.dinamico = false; p.traverse(o => { if (o.isMesh) o.userData.estatico = true; }); } } // porta meio aberta, parada
  };
  function montar(mv, c) {
    if (!mv.peca) return;
    const mad = n => J.moveis3D && J.moveis3D.tem('coluna') ? J.moveis3D.mat(mv.ajuda, n) : mv.ajuda.m.madeira();
    VIGAS.forEach(([a, x0, z0, x1, z1, w, h]) => c.grupoAdd(tora(x0, z0, x1, z1, c.yDe(a) + 3, w, h, mad(a < 0 ? 'velha' : 'madeira'), 0, a < 0 ? 0.13 : 0.62, a < 0)));
    if (J.moveis3D && J.moveis3D.tem('balaustre')) { // corrimao torneado em volta do vao da escada (a colisao e a de sempre)
      const { x0, x1, z0, z1 } = c.esc, y = c.yDe(1), xf = x1 - 0.1, m = mad('madeira'); for (const [a, b, d, e] of [[x0, z0, x0, z1], [x0, z1, xf, z1]]) { c.grupoAdd(tora(a, b, d, e, y + 1.035, 0.085, 0.055, m, 1, 0.75)); c.grupoAdd(tora(a, b, d, e, y + 0.05, 0.075, 0.05, m, 1, 0.6)); const L = Math.hypot(d - a, e - b), n = Math.round(L / 0.3); for (let k = 1; k < n; k++) mv.peca('balaustre', a + (d - a) * k / n, y, b + (e - b) * k / n, 0); }
      [[x0, z0], [x0, (z0 + z1) / 2], [x0, z1], [xf, z1]].forEach(([x, z]) => mv.peca('pinhao', x, y, z, 0));
    }
    mv.mundo(() => PECAS.forEach(([n, a, x, z, rot, o], i) => { const y = c.yDe(a); if (n === 'tapete') return mv.tapete(x, y, z, o.w, o.d, o.cor); const q = mv.peca(n, x, y, z, rot, o); if (VIVAS[n]) VIVAS[n](q, c, i); }));
  }
  return { PAREDES, VIGAS, COLISAO, PECAS, fabrica, montar };
})();
