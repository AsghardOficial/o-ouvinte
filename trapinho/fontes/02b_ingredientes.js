/* ============================================================================
   02b_ingredientes: os liquidos, pos e massas das misturas. Cozinha, doces,
   slime, cores e experiencias. Densidades e temperaturas perto das reais.
   ACEITA: deixa o corante entrar. MIS: liquidos que se misturam entre si
   (os outros ficam em camadas, como oleo e agua).
   ========================================================================== */
const ACEITA = new Uint8Array(256), MIS = new Uint8Array(256), PEGACOR = new Float32Array(256).fill(1), AMOLECE = new Uint8Array(256), LEVEV = new Uint8Array(256), POEIRA = new Uint8Array(256), CINTILA = new Uint8Array(256), FICA = new Uint8Array(256), FICAP = new Float32Array(256);
/* liquido a base de agua: ferve, congela e aceita corante */
const aguado = (nome, cores, f) => { const m = material(nome, T_LIQ, Object.assign({ dens: 1010, espalha: 8, cap: 3.9, cond: .48, frio: -2, quente: 101, elet: .98, vivo: 1, opaco: 210, cores }, f)); ACEITA[m] = MIS[m] = 1; if (!f || !f.semgelo) vira(m, GELO, VAPOR); return m; };
/* creme ou massa mole: escorre devagar e amolece no calor */
const grosso = (nome, cores, f) => { const m = material(nome, T_LIQ, Object.assign({ dens: 1200, espalha: 2, escorre: .14, cap: 2.6, cond: .2, vivo: 1, acida: .08, opaco: 255, cores }, f)); ACEITA[m] = MIS[m] = 1; return m; };
const pozinho = (nome, cores, f) => { const m = material(nome, T_PO, Object.assign({ dens: 1400, cap: 1.2, cond: .07, duro: 2, vivo: 1, acida: .1, escorre: .55, cores }, f)); if (f && f.leve) LEVEV[m] = f.leve; if (f && f.poeira) POEIRA[m] = 1; return m; };
const firmeza = (nome, cores, f) => material(nome, T_SOLIDO, Object.assign({ cap: 1.8, cond: .1, duro: 7, vivo: 1, acida: .08, atrito: .8, textura: 'liso', cores }, f));
for (const m of [AGUA, AGUASAL, VINAGRE, LEITE, REFRI, SABAO, ALCOOL, MEL, COLA]) MIS[m] = ACEITA[m] = 1; ACEITA[NEVE] = ACEITA[ESPUMA] = ACEITA[COALHO] = ACEITA[CIMOLE] = ACEITA[CERALIQ] = 1; AMOLECE[MEL] = AMOLECE[CHOCOLIQ] = AMOLECE[CERALIQ] = 1; PEGACOR[REFRI] = .3; PEGACOR[LAMA] = .2;
LEVEV[FELPA] = LEVEV[ESPUMA] = LEVEV[CONFETE] = 9; LEVEV[NEVE] = 14; LEVEV[CINZA] = 22;

/* ---------- cozinha: pos ---------- */
const ACUCAR = pozinho('Açúcar', ['#e9e6ea', '#f6f3f6', '#ffffff', '#dcd8de'], { dens: 1590, quente: 165, muda: .08, escorre: .7, flama: .25, ign: 420, queima: 24, poeira: 1 });
const CACAU = pozinho('Chocolate em pó', ['#4b2a1a', '#5a3421', '#69402a', '#7a4c33'], { dens: 1300, leve: 30, flama: .25, ign: 400, queima: 24, resto: 'CINZA', restop: .3, poeira: 1 });
const LEITEPO = pozinho('Leite em pó', ['#efe8d2', '#f7f1de', '#fffaea'], { dens: 1280, leve: 30, flama: .25, ign: 400, queima: 20, poeira: 1 });
const CAFEPO = pozinho('Café em pó', ['#2c1a12', '#38221a', '#452c20', '#553828'], { dens: 1150, flama: .05, ign: 380, queima: 60 });
const FARINHA = pozinho('Farinha', ['#ece3d0', '#f5eddc', '#fdf7ea'], { dens: 1250, leve: 20, escorre: .4, flama: .5, ign: 380, queima: 18, resto: 'CINZA', restop: .3, poeira: 1 });
const AMIDO = pozinho('Amido de milho', ['#f1eee4', '#f9f7ef', '#ffffff'], { dens: 1260, leve: 18, escorre: .42, flama: .5, ign: 380, queima: 16, poeira: 1 });
const FERMENTO = pozinho('Fermento de pão', ['#a98a5c', '#b9996a', '#c8a97b'], { dens: 1200 });
const GELPO = pozinho('Gelatina em pó', ['#ffd6dc', '#ffe4e8', '#fff2f4'], { dens: 1270 }); ACEITA[GELPO] = 1;
const MILHO = pozinho('Milho de pipoca', ['#d98f1c', '#eeab2c', '#f7c244', '#ffd868'], { dens: 1300, quente: 178, muda: .05, flama: .02, ign: 420, queima: 80 });
const PIPOCA = pozinho('Pipoca', ['#f4e6c0', '#fff6dc', '#ffffff', '#f0cf86'], { dens: 90, leve: 34, escorre: .3, flama: .3, ign: 260, queima: 30 });
const PIPDOCE = pozinho('Pipoca doce', ['#c86a1c', '#dd8428', '#eea040', '#fff0c8'], { dens: 160, leve: 40, escorre: .16, flama: .3, ign: 260, queima: 30 });
const SUCOPO = pozinho('Suco em pó', ['#f6e6dc', '#fcf0e8', '#fffaf4'], { dens: 1500 }); ACEITA[SUCOPO] = 1;
const EFERV = pozinho('Vitamina C', ['#ff9a3a', '#ffae52', '#ffc57a'], { dens: 1550, escorre: .4 });
const ERVA = pozinho('Chá em folhas', ['#3c4a22', '#4c5a2c', '#5e6c38', '#33401e'], { dens: 1060, flama: .2, ign: 260, queima: 40, resto: 'CINZA', restop: .4 });

/* ---------- cozinha: liquidos ---------- */
const CAFE = aguado('Café', ['#2a160e', '#341d13', '#402619'], { t: 70, opaco: 244 }); PEGACOR[CAFE] = .2;
const CHA = aguado('Chá', ['#a85a1c', '#b86a26', '#c97c34'], { t: 65, opaco: 170 });
const CAFELEITE = aguado('Café com leite', ['#a8754c', '#b6845a', '#c4946a'], { t: 50, opaco: 250 }); PEGACOR[CAFELEITE] = .6;
const ACHOCO = aguado('Achocolatado', ['#7e4c33', '#8d5940', '#9c684d'], { dens: 1060, opaco: 252 }); PEGACOR[ACHOCO] = .5;
const CAPUCCINO = aguado('Cappuccino', ['#8a5a3c', '#9a6a4a', '#d9b48c'], { dens: 1050, opaco: 252 }); PEGACOR[CAPUCCINO] = .5;
const SUCO = aguado('Suco', ['#f0e0d4', '#f6eae0', '#fcf4ee'], { dens: 1040, opaco: 215 });
const LIMAO = aguado('Suco de limão', ['#cfe06a', '#dbe97c', '#e6f092'], { dens: 1030, opaco: 190 });
const LIMAGUA = aguado('Limonada azeda', ['#dfeaa0', '#e6efae', '#edf4bc'], { dens: 1015, opaco: 165 });
const LIMONADA = aguado('Limonada', ['#eaf08a', '#f0f59a', '#f6faae'], { dens: 1035, opaco: 185 });
const AGUADOCE = aguado('Água com açúcar', ['#5c9ae0', '#68a6ea', '#7ab4f2'], { dens: 1060, opaco: 160, elet: .9 });
const AGUAGAS = aguado('Água com gás', ['#68a8ec', '#7ab6f4', '#9accff'], { dens: 1002, opaco: 150 });
const XAROPE = grosso('Calda de açúcar', ['#e4c88a', '#eed49a', '#f7e0ac'], { dens: 1330, opaco: 150, escorre: .25, quente: 140, muda: .03 }); AMOLECE[XAROPE] = 1;
const CARALIQ = grosso('Caramelo quente', ['#b85a10', '#cc6c18', '#e08428'], { dens: 1450, opaco: 205, t: 160, escorre: .2, frio: 105, quente: 250, muda: .03, flama: .01, ign: 420, queima: 60 }); AMOLECE[CARALIQ] = 1;
const LEITEMOR = aguado('Milk-shake', ['#f2e2dc', '#f8ece8', '#fff6f4'], { dens: 1070, espalha: 4, escorre: .5, t: 4, opaco: 252 });
const LEITEDOCE = aguado('Leite com açúcar', ['#efe8d8', '#f6f0e4', '#fdf9f0'], { dens: 1070, opaco: 250, semgelo: 1, frio: -4, muda: .1 });
const LEITECON = grosso('Leite condensado', ['#f0dfb0', '#f6e8c0', '#fcf1d2'], { dens: 1300, quente: 100, muda: .01 }); AMOLECE[LEITECON] = 1;
const CREME = grosso('Creme de leite', ['#f4ecdc', '#faf4e8', '#fffcf4'], { dens: 1000, escorre: .3, espalha: 4 });
const CHANTILLY = pozinho('Chantilly', ['#f8f2ea', '#fffaf4', '#ffffff'], { dens: 320, escorre: .06 }); ACEITA[CHANTILLY] = 1;
const MASSABRI = grosso('Massa de brigadeiro', ['#7a4a30', '#8a583c', '#9a6848'], { dens: 1290, quente: 92, muda: .012 }); PEGACOR[MASSABRI] = .4;
const BRIGA = grosso('Brigadeiro', ['#40210f', '#4e2b18', '#5d3823'], { dens: 1320, escorre: .05, espalha: 1 }); PEGACOR[BRIGA] = .2; AMOLECE[BRIGA] = 1;
const MOUSSE = grosso('Mousse de limão', ['#f0eeb0', '#f6f4c0', '#fcfad2'], { dens: 760, escorre: .05, espalha: 1 });
const DOCELEITE = grosso('Doce de leite', ['#a8632a', '#b87236', '#c98444'], { dens: 1340, escorre: .07, espalha: 1 }); AMOLECE[DOCELEITE] = 1; PEGACOR[DOCELEITE] = .4;
const IOGURTE = grosso('Iogurte', ['#f2eee8', '#f9f6f1', '#ffffff'], { dens: 1040, escorre: .25, espalha: 3 });
const OVO = grosso('Ovo cru', ['#f2b834', '#f6c244', '#f9cc56', '#fcd66a'], { dens: 1060, escorre: .3, espalha: 3, quente: 66, muda: .05, opaco: 225 });
const MASSA = grosso('Massa de pão', ['#e0cda4', '#e9d8b4', '#f1e3c6'], { dens: 1180, escorre: .03, espalha: 1, quente: 125, muda: .02 });
const MASSABOLO = grosso('Massa de bolo', ['#e8c878', '#f0d48a', '#f7e09e'], { dens: 1150, escorre: .12, quente: 108, muda: .02 });
const GELALIQ = aguado('Gelatina mole', ['#e8b8c0', '#f0c8ce', '#f8d8dc'], { dens: 1020, t: 60, escorre: .6, opaco: 170, semgelo: 1, frio: 27, muda: .012 });
const OOBLECK = grosso('Oobleck', ['#dfe6e2', '#e9efeb', '#f4f8f5'], { dens: 1250, escorre: .22, espalha: 2, quente: 74, muda: .03 });
const MINGAU = grosso('Mingau', ['#eadfc4', '#f1e8d2', '#f8f1e0'], { dens: 1100, escorre: .07, espalha: 1 });
const MANTLIQ = grosso('Manteiga derretida', ['#e8b820', '#f2c634', '#fad650'], { dens: 911, escorre: .6, espalha: 5, t: 45, frio: 28, muda: .02, flama: .03, ign: 330, queima: 150, opaco: 210 }); MIS[MANTLIQ] = ACEITA[MANTLIQ] = 0;
const MAIONESE = grosso('Maionese', ['#f4e6a8', '#f9eebc', '#fef6d0'], { dens: 950, escorre: .04, espalha: 1 });
const KETCHUP = grosso('Ketchup', ['#b01c14', '#c4261c', '#d83426'], { dens: 1140, escorre: .1 });
const ROSE = grosso('Molho rosé', ['#ee9a78', '#f4ac8a', '#fabe9e'], { dens: 1040, escorre: .07 });
const MOLHOSAL = grosso('Molho de salada', ['#c0a040', '#ccae50', '#d8be64'], { dens: 960, escorre: .5, espalha: 5, opaco: 200 });

/* ---------- cozinha: o que fica firme ---------- */
const BALA = firmeza('Bala de caramelo', ['#a8500c', '#c0661a', '#d8802c', '#f0a850'], { quente: 138, muda: .05, duro: 9, opaco: 205, textura: 'vidro', atrito: .5 });
const MANTEIGA = firmeza('Manteiga', ['#f0cc50', '#f6d868', '#fce488'], { quente: 34, muda: .04, duro: 3, atrito: .1 });
const GELATINA = firmeza('Gelatina', ['#e6b0ba', '#f0c2ca', '#fbd8de'], { quente: 38, muda: .03, duro: 3, opaco: 170, pula: .8, textura: 'vidro' });
const PAO = firmeza('Pão', ['#a8662a', '#c48040', '#dca05c', '#eec48c'], { quente: 270, muda: .01, flama: .08, ign: 330, queima: 90, duro: 6, textura: 'pedra' });
const BOLO = firmeza('Bolo', ['#c88838', '#dca04e', '#ecb868', '#f6cc84'], { quente: 260, muda: .01, flama: .08, ign: 330, queima: 90, duro: 4, textura: 'pedra' });
const OVOFRITO = firmeza('Ovo mexido', ['#eebc48', '#f6cc5c', '#fbda78', '#ffeaa4'], { quente: 260, muda: .01, duro: 3, textura: 'pedra' });
const SORVETE = pozinho('Sorvete', ['#f0e6d6', '#f8f0e4', '#fffaf2'], { dens: 620, t: -10, quente: 3, muda: .01, cap: 3, escorre: .05 }); ACEITA[SORVETE] = 1;
const PICOLE = firmeza('Picolé', ['#eadccf', '#f4e9de', '#fdf6ef'], { t: -12, quente: 1, muda: .1, cap: 2.6, duro: 10, opaco: 215, textura: 'vidro', atrito: .05 });

/* ---------- cores ---------- */
const CORANTE = aguado('Corante', ['#eceef4', '#f4f6fa', '#ffffff'], { dens: 1008, opaco: 235 });
const POCOR = pozinho('Pó colorido', ['#e4e4ea', '#f2f2f6', '#ffffff'], { dens: 900, leve: 22, escorre: .4 }); ACEITA[POCOR] = 1;
const GUACHE = grosso('Tinta guache', ['#e8e8ee', '#f2f2f6', '#ffffff'], { dens: 1150, escorre: .35, espalha: 4 });
const GLITTER = pozinho('Glitter', ['#ffd24a', '#ff6ab8', '#5ad0ff', '#b8ff8a', '#ffffff', '#c89aff'], { dens: 1350, leve: 26, escorre: .5 }); CINTILA[GLITTER] = 1;
const INDIC = aguado('Repolho roxo', ['#7a4ab0', '#8656bc', '#9464c8'], { dens: 1012, opaco: 205 });

/* ---------- slime ---------- */
const melequento = (nome, cores, f) => { const m = grosso(nome, cores, Object.assign({ dens: 1090, escorre: .09, espalha: 1, quente: 190, muda: .02 }, f)); return m; };
const BORICADA = aguado('Água boricada', ['#8ab4e4', '#9ac2ee', '#acd0f6'], { dens: 1004, opaco: 110 });
const BORICO = pozinho('Pó bórico', ['#e4eef0', '#f0f8fa', '#ffffff'], { dens: 1430 });
const SLIME = melequento('Slime', ['#dfeede', '#eaf6ea', '#f8fff8'], { opaco: 236 });
const SLIMEFOFO = melequento('Slime fofo', ['#f0eef4', '#f8f6fa', '#ffffff'], { dens: 520, escorre: .035 });
const SLIMEGL = melequento('Slime com glitter', ['#dce6f2', '#e8f0fa', '#f6faff'], { opaco: 225 }); CINTILA[SLIMEGL] = 2;
const SLIMEMAG = melequento('Slime magnético', ['#2c2e38', '#383a46', '#484a58'], { dens: 1600 }); PEGACOR[SLIMEMAG] = .25; ELET[SLIMEMAG] = .95;
const SLIMECROC = melequento('Slime crocante', ['#e0eef4', '#ffffff', '#eef6fa', '#d0e2ec'], { dens: 600, escorre: .04 });
const SLIMENEON = melequento('Slime que brilha', ['#7cf05a', '#92fa70', '#b0ff90'], { luz: [.16, .36, .1], brilha: 20 });
const ESPBARB = pozinho('Espuma de barbear', ['#eef4f6', '#f8fcfd', '#ffffff'], { dens: 90, escorre: .08 }); ACEITA[ESPBARB] = 1;
const AREIACIN = pozinho('Areia de modelar', ['#d8b070', '#e2bc80', '#ecca92'], { dens: 1500, escorre: .02 }); ACEITA[AREIACIN] = 1;

/* ---------- experiencias: liquidos ---------- */
const PEROX = aguado('Água oxigenada', ['#9cc8ee', '#aad4f6', '#bce0fc'], { dens: 1110, opaco: 120 });
const PEROXSAB = aguado('Oxigenada com detergente', ['#8ad0c8', '#98dad2', '#a8e6de'], { dens: 1090, opaco: 170 });
const SANITARIA = aguado('Água sanitária', ['#dce6a8', '#e4ecb6', '#ecf2c6'], { dens: 1080, opaco: 130 });
const IODO = aguado('Tintura de iodo', ['#6a2a0c', '#7a3614', '#8c441e'], { dens: 1020, opaco: 215 }); PEGACOR[IODO] = .3;
const AZULIODO = aguado('Amido com iodo', ['#14163c', '#1c1e4c', '#26285c'], { dens: 1060, opaco: 250 }); PEGACOR[AZULIODO] = .1;
const SOLCOBRE = aguado('Água azul de cobre', ['#1a78d8', '#2488e6', '#3a9cf4'], { dens: 1100, opaco: 200, elet: .994 });
const SOLFERRO = aguado('Água verde de ferro', ['#7cb088', '#8abc96', '#9ac8a4'], { dens: 1080, opaco: 170, elet: .99 });
const AGUACAL = aguado('Água de cal', ['#cfe0e8', '#dae8ee', '#e6f0f4'], { dens: 1010, opaco: 100 });
const CALTURVA = aguado('Água de cal turva', ['#e2e6e8', '#eceff0', '#f6f8f8'], { dens: 1030, opaco: 245 });
const AGUASODA = aguado('Água com soda', ['#b8d0e0', '#c4dae8', '#d2e4f0'], { dens: 1120, opaco: 130, elet: .996, acida: 0 });
const AGUACLO = aguado('Água com cálcio', ['#a0c4e4', '#aed0ec', '#bedcf4'], { dens: 1120, opaco: 120, elet: .996 });
const ACETONA = material('Acetona', T_LIQ, { dens: 784, espalha: 9, cap: 2, cond: .14, flama: .7, ign: 400, queima: 40, vivo: 1, quente: 57, muda: .02, opaco: 80, cores: ['#dfe8f4', '#e8eff8', '#f2f6fc'] });
const GLICERINA = grosso('Glicerina', ['#cfe2ec', '#dcebf3', '#eaf4f9'], { dens: 1260, escorre: .2, opaco: 110 });
const SABAOFORTE = aguado('Sabão de bolha gigante', ['#8ad8e0', '#9ae2ea', '#aceef4'], { dens: 1040, escorre: .6, opaco: 160 });
const LATEX = grosso('Látex', ['#eceade', '#f4f2e8', '#fcfbf4'], { dens: 950, escorre: .5, espalha: 5 });
const ALGINATO = grosso('Alginato', ['#e8dcc0', '#f0e6ce', '#f8f0de'], { dens: 1030, escorre: .25, espalha: 3, opaco: 160 });
const LUMIA = aguado('Líquido de pulseira', ['#c0d878', '#cce288', '#d8ec9a'], { dens: 1040, opaco: 140, elet: 0 });
const NEON = aguado('Líquido brilhante', ['#5cf03c', '#74fa50', '#a0ff7c'], { dens: 1050, opaco: 235, luz: [.16, .4, .1], brilha: 0, elet: 0 });
const GELOQUENTE = aguado('Gelo quente', ['#b0d8f0', '#bee2f6', '#ceecfc'], { dens: 1280, opaco: 120, semgelo: 1 });
const ALCVERDE = material('Álcool com boro', T_LIQ, { dens: 800, espalha: 9, cap: 2, cond: .14, flama: .6, ign: 360, queima: 70, vivo: 1, quente: 79, muda: .03, opaco: 100, cores: ['#d2efdc', '#def5e6', '#eafaf0'] });
const FERROFLU = material('Ferrofluido', T_LIQ, { dens: 1300, espalha: 5, escorre: .5, cap: 1.8, cond: .4, vivo: 1, elet: .9, cores: ['#0e0e14', '#181820', '#3a3a48'] });

/* ---------- experiencias: pos ---------- */
const IODETO = pozinho('Iodeto de potássio', ['#dfe2ea', '#eceef4', '#fafbff'], { dens: 2600, escorre: .7 });
const SULFATO = pozinho('Sulfato de cobre', ['#1258b8', '#1a6ccc', '#2a82e0', '#56a4f2'], { dens: 2280, escorre: .6 });
const FERRO = pozinho('Limalha de ferro', ['#3c3e46', '#4c4e58', '#5e606c', '#8a8c98'], { dens: 5000, elet: 1, cond: .6, flama: .06, ign: 620, queima: 20, quente: 1520, resto: 'FERRUGEM', restop: .7, acida: .06 });
const COBREPO = pozinho('Cobre em pó', ['#a44c24', '#b85a2e', '#cc6e3e', '#e08a58'], { dens: 6000, elet: 1, cond: .8, acida: 0 });
const MAGNESIO = pozinho('Magnésio', ['#a8aab2', '#bcbec6', '#d2d4dc'], { dens: 1740, cond: .6, elet: 1, flama: .12, ign: 480, queima: 90, resto: 'CINZA', restop: .8 });
const ENXOFRE = pozinho('Enxofre', ['#d8c020', '#e6d02e', '#f2e04a'], { dens: 2000, flama: .1, ign: 240, queima: 120 });
const SULFETO = pozinho('Sulfeto de ferro', ['#26221e', '#322c26', '#40382e'], { dens: 4800, escorre: .3 });
const CALVIVA = pozinho('Cal viva', ['#dedcd4', '#eae8e2', '#f6f5f0'], { dens: 2500 });
const GIZ = pozinho('Giz em pó', ['#e6e8ec', '#f2f4f6', '#ffffff'], { dens: 2400, leve: 30 }); ACEITA[GIZ] = 1;
const GESSOPO = pozinho('Gesso em pó', ['#dcd8d2', '#e8e4de', '#f4f1ec'], { dens: 2300, leve: 34 });
const SODA = pozinho('Soda cáustica', ['#e8eef4', '#f4f8fc', '#ffffff'], { dens: 2130 });
const CLORETO = pozinho('Cloreto de cálcio', ['#dce6ea', '#eaf0f4', '#f8fcfe'], { dens: 2150 });
const UREIA = pozinho('Ureia', ['#e4ecf4', '#f0f6fc', '#ffffff'], { dens: 1320, escorre: .8 });
const ALUMEN = pozinho('Pedra-ume', ['#dfeae8', '#ecf4f2', '#fbffff'], { dens: 1720 });
const POLIMERO = pozinho('Pó de fralda', ['#e6e6ea', '#f2f2f5', '#ffffff'], { dens: 1200 });
const NEVEFALSA = pozinho('Neve de mentira', ['#e6eef8', '#f2f7fd', '#ffffff'], { dens: 420, cap: 3.6, cond: .3, leve: 30, escorre: .3, quente: 110, muda: .01 }); ACEITA[NEVEFALSA] = 1;
const BOLINHA = pozinho('Bolinhas de gelatina', ['#e8c8a0', '#f2d8b4', '#fff0d8'], { dens: 1060, cap: 3.4, cond: .3, escorre: .9, opaco: 205 }); ACEITA[BOLINHA] = 1;
const ISOBOL = pozinho('Bolinhas de isopor', ['#e6eaee', '#f4f6f8', '#ffffff'], { dens: 40, leve: 12, escorre: .8, flama: .2, ign: 300, queima: 24, fumaca: .3 });
const AREIAMOL = pozinho('Areia molhada', ['#a87e42', '#b48a4c', '#c09658'], { dens: 1900, cap: 2.4, cond: .2, escorre: .03, quente: 100, muda: .03 });
const AREIAMAG = pozinho('Areia mágica', ['#3a78e0', '#4a8af0', '#6aa4ff'], { dens: 1620, escorre: .7 }); ACEITA[AREIAMAG] = 0;
const PAPELAO = firmeza('Papel', ['#e8e2d4', '#f2ede2', '#fbf8f0'], { duro: 2, flama: .35, ign: 230, queima: 40, resto: 'CINZA', restop: .5 });
const FOGAO = material('Fogão', T_SOLIDO, { cap: 3, cond: .95, duro: 60, vivo: 1, cores: ['#3c3038', '#4c3a40', '#5e444a'], atrito: .6, textura: 'metal' });
const FREEZER = material('Placa de gelar', T_SOLIDO, { cap: 3, cond: .95, duro: 60, vivo: 1, cores: ['#5c86a8', '#74a0c0', '#90bad6'], atrito: .3, textura: 'metal' });
const ESPEL = grosso('Pasta de elefante', ['#f0f2f4', '#fafbfc', '#ffffff', '#e2e6ea'], { dens: 45, t: 62, cap: .7, cond: .04, escorre: .6, espalha: 4, acida: 0 }); ACEITA[ESPEL] = 1;

/* ---------- experiencias: blocos e cristais ---------- */
const ISOPOR = firmeza('Isopor', ['#e4e8ec', '#f0f3f5', '#ffffff'], { duro: 4, cond: .01, flama: .2, ign: 300, queima: 40, fumaca: .4, acida: 0 });
const GESSO = firmeza('Gesso', ['#d4d0ca', '#e2deda', '#f0eeea'], { duro: 18, textura: 'pedra' });
const SABAODURO = firmeza('Sabão em barra', ['#c8d878', '#d4e28a', '#e2ec9e'], { duro: 9, atrito: .06 });
const COBRE = firmeza('Cobre', ['#9c4a24', '#b45c30', '#cc7444', '#e69a6a'], { duro: 90, cap: 2.4, cond: .98, elet: 1, acida: 0, atrito: .45, textura: 'metal' });
const CRISAZUL = firmeza('Cristal azul', ['#0c4cc0', '#1a66dc', '#3c8cf6', '#8cc4ff'], { duro: 12, opaco: 215, textura: 'vidro' });
const CRISSAL = firmeza('Cristal de gelo quente', ['#c8e4f2', '#dcf0fa', '#f4fcff', '#ffffff'], { duro: 8, quente: 62, muda: .03, textura: 'vidro' });
const PENEIRA = firmeza('Peneira', ['#8a8f9a', '#a4a9b4', '#c4c8d2'], { duro: 40, acida: 0, textura: 'xadrez' });
const GESSOMOLE = grosso('Gesso molhado', ['#d6d2cc', '#e0dcd6', '#eae7e2'], { dens: 1700, escorre: .3 });

/* ---------- gases e chama nova ---------- */
const CLORO = material('Gás tóxico', T_GAS, { cap: .1, cond: .04, sobe: -.35, some: .0016, vivo: 1, opaco: 84, cores: ['#a8c83c', '#b6d44c', '#c6e062'] });
const ENXOGAS = material('Gás de enxofre', T_GAS, { cap: .1, cond: .04, sobe: .2, some: .005, opaco: 70, cores: ['#d8d4a0', '#e2deb0', '#ecead0'] });
const FOGOVERDE = material('Fogo verde', T_FOGO, { t: 1000, cap: .3, cond: .6, luz: [.2, .9, .25], brilha: 0, cores: ['#4cf06a'] });
const NMAT2 = _prox;
for (const m of [MILHO, OVO, OVOFRITO, MASSA, PAO, MASSABOLO, BOLO]) COND[m] = .6; // assa por igual, sem levar a vida toda
for (const f of MAT) if (f.id >= NMAT && f.tipo === T_SOLIDO && ![ISOPOR, COBRE, CRISAZUL, CRISSAL, PENEIRA, FOGAO, FREEZER, MANTEIGA, OVOFRITO].includes(f.id)) ACEITA[f.id] = 1;
for (const m of [GELO, CERA, BORRACHA, CONCRETO, AREIA, SAL, ACUCAR, FARINHA]) ACEITA[m] = 1; PEGACOR[PAO] = .6; PEGACOR[BOLO] = .8; for (let m = 0; m < NMAT2; m++) if (MIS[m]) VIVO[m] = 1;

/* ---------- mudancas de estado ---------- */
vira(ACUCAR, null, CARALIQ); vira(CARALIQ, BALA, CARVAO); vira(BALA, null, CARALIQ); vira(XAROPE, null, CARALIQ); vira(LEITEDOCE, SORVETE, VAPOR); vira(SORVETE, null, LEITEMOR); vira(LEITEMOR, SORVETE, VAPOR); vira(LEITECON, null, DOCELEITE); vira(MASSABRI, null, BRIGA); vira(OVO, null, OVOFRITO); vira(MASSA, null, PAO); vira(MASSABOLO, null, BOLO);
vira(PAO, null, CARVAO); vira(BOLO, null, CARVAO); vira(OVOFRITO, null, CARVAO); vira(GELALIQ, GELATINA, VAPOR); vira(GELATINA, null, GELALIQ); vira(OOBLECK, null, MINGAU); vira(MANTLIQ, MANTEIGA, null); vira(MANTEIGA, null, MANTLIQ); vira(PICOLE, null, SUCO); vira(MILHO, null, PIPOCA);
for (const m of [SUCO, LIMONADA, LIMAGUA, LIMAO, AGUADOCE, ACHOCO]) { FRIO[m] = -5; FRIOV[m] = PICOLE; } vira(AREIAMOL, null, AREIA); vira(NEVEFALSA, null, POLIMERO); vira(CRISSAL, null, GELOQUENTE); vira(ACETONA, null, GAS); vira(ALCVERDE, null, GAS); vira(FERRO, null, METALIQ);
for (const m of [SLIME, SLIMEFOFO, SLIMEGL, SLIMEMAG, SLIMECROC, SLIMENEON]) vira(m, null, BORRACHA);
/* o que sobra no fundo quando a agua ferve */
for (const [m, r, p] of [[AGUADOCE, XAROPE, .4], [SOLCOBRE, CRISAZUL, .35], [SUCO, XAROPE, .2], [LIMONADA, XAROPE, .2], [LEITE, LEITEPO, .12], [LEITEDOCE, DOCELEITE, .5], [LEITEMOR, DOCELEITE, .4], [CALTURVA, GIZ, .2], [AGUASODA, SODA, .2], [AGUACLO, CLORETO, .2], [BORICADA, BORICO, .15], [CAFE, CAFEPO, .08]]) { FICA[m] = r; FICAP[m] = p; }
for (const f of MAT) if (f.resto && f.id >= NMAT) { RESTO[f.id] = { CINZA, FERRUGEM }[f.resto]; RESTOP[f.id] = f.restop; }
for (let m = NMAT; m < NMAT2; m++) CHAMA[m] = FOGO; CHAMA[ACETONA] = CHAMA[ENXOFRE] = FOGOAZUL; CHAMA[ALCVERDE] = FOGOVERDE; CHAMA[MAGNESIO] = PLASMA;
const SLIMES = [SLIME, SLIMEFOFO, SLIMEGL, SLIMEMAG, SLIMECROC, SLIMENEON], AGUADOS = []; for (let m = 0; m < NMAT2; m++) if (MIS[m] && QUENTEV[m] === VAPOR) AGUADOS.push(m);

/* ---------- corante: cada quadradinho guarda quanto tem de vermelho, amarelo, azul e rosa (0 a 255 cada).
   Ao misturar, as quantidades se repartem e nada some: azul com amarelo da verde, tudo junto da marrom escuro. ---------- */
const TINTAS = { vermelho: [255, 16, 0, 0], amarelo: [0, 255, 0, 0], azul: [0, 0, 255, 0], verde: [0, 210, 150, 0], rosa: [0, 0, 0, 255], roxo: [180, 0, 200, 0], laranja: [200, 220, 0, 0], preto: [255, 255, 255, 0], laranjada: [26, 70, 0, 0], uva: [70, 0, 70, 0], morango: [60, 0, 0, 40], marrom: [110, 90, 46, 0], limao: [0, 60, 12, 0] };
const pigDe = a => { a = TINTAS[a] || a; return (a[0] | a[1] << 8 | a[2] << 16 | a[3] << 24) >>> 0; };
const TABP = new Uint32Array(65536), _pq = new Uint32Array(256); // cor pronta de cada mistura; o A diz o quanto ela cobre
(() => {
  for (let v = 0; v < 256; v++) _pq[v] = v ? Math.max(1, Math.round(15 * Math.sqrt(v / 255))) : 0;
  const C = ['#ffffff', '#ff1c2c', '#ffe208', '#ff8a0a', '#1468ff', '#8a2ce0', '#1cba48', '#241a1c'].map(h => { const c = hex(h); return [c & 255, (c >> 8) & 255, (c >> 16) & 255]; }), rosa = [255, 62, 178]; // vertices: bit 1 vermelho, bit 2 amarelo, bit 4 azul
  for (let q = 1; q < 65536; q++) {
    const n = [q & 15, (q >> 4) & 15, (q >> 8) & 15, q >> 12].map(l => l * l / 225), mx = Math.max(n[0], n[1], n[2]), c = [0, 0, 0];
    if (mx > 0) for (let k = 0; k < 8; k++) { let w = 1; for (let e = 0; e < 3; e++) { const u = n[e] / mx; w *= k & (1 << e) ? u : 1 - u; } for (let e = 0; e < 3; e++) c[e] += C[k][e] * w; }
    const f = n[3] / (n[3] + mx), a = 1 - Math.exp(-(mx + n[3]) * 13); TABP[q] = ((rgb(...c.map((v, e) => v + (rosa[e] - v) * f)) & 0xffffff) | (Math.round(a * 255) << 24)) >>> 0;
  }
})();
const corPig = p => TABP[_pq[p & 255] | _pq[(p >> 8) & 255] << 4 | _pq[(p >> 16) & 255] << 8 | _pq[p >>> 24] << 12];
const pinte = (c, m, p) => { const t = corPig(p); return mix(c, t, (t >>> 24) * PEGACOR[m]); };
const maisPig = (p, q, f = 1) => { let r = 0; for (let e = 0; e < 32; e += 8) r |= Math.min(255, ((p >>> e) & 255) + (((q >>> e) & 255) * f | 0)) << e; return r >>> 0; };
const EAGUA = new Uint8Array(256); for (const m of AGUADOS) EAGUA[m] = 1;
