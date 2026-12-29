/* ============================================================================
   02_materiais: tudo que pode existir num quadradinho do mundo
   Densidade em kg/m3, temperatura em graus Celsius. Os valores seguem os reais
   (por isso o oleo boia na agua, a gasolina boia no oleo e o ferro afunda, mas
   boia no mercurio).
   ========================================================================== */
const T_VAZIO = 0, T_SOLIDO = 1, T_PO = 2, T_LIQ = 3, T_GAS = 4, T_FOGO = 5;

const TIPO = new Uint8Array(256), DENS = new Float32Array(256), ESPALHA = new Uint8Array(256), ESCORRE = new Float32Array(256).fill(1),
  CAP = new Float32Array(256).fill(1), COND = new Float32Array(256).fill(.1), TINI = new Float32Array(256).fill(NaN),
  FLAMA = new Float32Array(256), IGNI = new Float32Array(256).fill(1e9), QUEIMA = new Uint16Array(256), CHAMA = new Uint8Array(256), RESTO = new Uint8Array(256), RESTOP = new Float32Array(256), FUMAR = new Float32Array(256),
  FRIO = new Float32Array(256).fill(-1e9), FRIOV = new Uint8Array(256), QUENTE = new Float32Array(256).fill(1e9), QUENTEV = new Uint8Array(256), MUDA = new Float32Array(256).fill(.2),
  ELET = new Float32Array(256), DURO = new Float32Array(256), ACIDA = new Float32Array(256), VIVO = new Uint8Array(256), SOBE = new Float32Array(256), SOME = new Float32Array(256),
  LUZ_R = new Float32Array(256), LUZ_G = new Float32Array(256), LUZ_B = new Float32Array(256), ATRITO = new Float32Array(256).fill(.7), PULA = new Float32Array(256), OPACO = new Uint8Array(256).fill(255), EXPLODE = new Float32Array(256),
  COR = new Uint32Array(256 * 16), CORB = new Uint32Array(256);
const MAT = [], NOME = [];   // MAT[id] = ficha completa
let _prox = 0;

/* cria um material. cores: ate 16 tons; a textura escolhe qual */
function material(nome, tipo, f) {
  const id = _prox++; f = f || {}; f.id = id; f.nome = nome; f.tipo = tipo; MAT[id] = f; NOME[id] = nome;
  TIPO[id] = tipo; DENS[id] = f.dens || 0; ESPALHA[id] = f.espalha || 0; ESCORRE[id] = f.escorre === undefined ? 1 : f.escorre;
  CAP[id] = f.cap || (tipo === T_GAS ? .1 : 2); COND[id] = f.cond === undefined ? .1 : f.cond; if (f.t !== undefined) TINI[id] = f.t;
  FLAMA[id] = f.flama || 0; if (f.ign) IGNI[id] = f.ign; QUEIMA[id] = f.queima || 0; FUMAR[id] = f.fumaca || 0;
  if (f.muda) MUDA[id] = f.muda;
  ELET[id] = f.elet || 0; DURO[id] = f.duro || 0; ACIDA[id] = f.acida === undefined ? 0 : f.acida; VIVO[id] = f.vivo ? 1 : 0; SOBE[id] = f.sobe || 0; SOME[id] = f.some || 0;
  if (f.luz) { const l = f.luz; LUZ_R[id] = l[0]; LUZ_G[id] = l[1]; LUZ_B[id] = l[2]; }
  if (f.atrito !== undefined) ATRITO[id] = f.atrito; PULA[id] = f.pula || 0; if (f.opaco !== undefined) OPACO[id] = f.opaco; EXPLODE[id] = f.explode || 0;
  const c = (f.cores || ['#ff00ff']).map(hex);
  for (let i = 0; i < 16; i++) { let q = c[Math.min(c.length - 1, (i * c.length / 16) | 0)]; if (f.brilha !== undefined) q = meiaLuz(q, f.brilha); COR[id * 16 + i] = q; }
  CORB[id] = c[c.length >> 1];
  return id;
}

/* ---------- vazio e solidos ---------- */
const VAZIO = material('Ar', T_VAZIO, { cap: .06, cond: .3 });
const PAREDE = material('Parede', T_SOLIDO, { cap: 3, cond: .015, duro: 1e9, cores: ['#5a3c34', '#6b483c', '#7a5444', '#8a614e'], atrito: .8 });
const MADEIRA = material('Madeira', T_SOLIDO, { cap: 1.6, cond: .06, duro: 26, flama: .09, ign: 300, queima: 60, resto: 'CINZA', restop: .35, fumaca: .05, acida: .06, vivo: 1, cores: ['#6e3f24', '#82502d', '#925d34', '#a56d3e', '#b57d49'], atrito: .7, textura: 'madeira' });
const METAL = material('Metal', T_SOLIDO, { cap: 2.4, cond: .95, duro: 110, elet: 1, quente: 1500, acida: .025, vivo: 1, cores: ['#5d6b78', '#738492', '#8798a5', '#9dafba', '#bccbd3'], atrito: .45, textura: 'metal' });
const VIDRO = material('Vidro', T_SOLIDO, { cap: 1.8, cond: .14, duro: 7, quente: 1200, muda: .05, vivo: 1, cores: ['#a9dcd6', '#bfe8e0', '#d9f5ee'], atrito: .35, opaco: 110, textura: 'vidro' });
const PEDRA = material('Pedra', T_SOLIDO, { cap: 2.4, cond: .22, duro: 60, quente: 1250, muda: .04, acida: .03, cores: ['#54505a', '#67626c', '#77727b', '#8a858c'], atrito: .85, textura: 'pedra' });
const TIJOLO = material('Tijolo', T_SOLIDO, { cap: 2, cond: .08, duro: 42, quente: 1600, acida: .03, cores: ['#d9c6a5', '#93412f', '#a64c36', '#b85a40', '#c76c4e'], atrito: .85, textura: 'tijolo' });
const CONCRETO = material('Concreto', T_SOLIDO, { cap: 2.2, cond: .1, duro: 85, acida: .03, cores: ['#8f8a80', '#9c978c', '#a8a397', '#b5b0a3'], atrito: .85, textura: 'pedra' });
const GELO = material('Gelo', T_SOLIDO, { cap: 2.6, cond: .4, duro: 12, t: -12, quente: 1, muda: .16, vivo: 1, elet: 0, cores: ['#8fcdea', '#a8dcf2', '#c4eafa', '#e6f8ff'], atrito: .02, opaco: 190, textura: 'vidro' });
const BORRACHA = material('Borracha', T_SOLIDO, { cap: 1.6, cond: .03, duro: 60, flama: .02, ign: 380, queima: 500, resto: 'CINZA', restop: .2, fumaca: .3, acida: .015, vivo: 1, cores: ['#b8344a', '#c94458', '#d75a68'], atrito: 1.1, pula: .92, textura: 'liso' });
const PLANTA = material('Planta', T_SOLIDO, { cap: 2, cond: .08, duro: 6, flama: .2, ign: 230, queima: 90, resto: 'CINZA', restop: .25, fumaca: .12, acida: .2, vivo: 1, cores: ['#2f7d3a', '#3c9446', '#51ab50', '#74c365'], atrito: .8 });
const ESPONJA = material('Esponja', T_SOLIDO, { cap: 1, cond: .04, duro: 8, flama: .12, ign: 260, queima: 80, fumaca: .15, acida: .2, vivo: 1, cores: ['#e0a93c', '#edbd52', '#f5cf6c', '#c98f2c'], atrito: .9, pula: .3 });
const CERA = material('Cera', T_SOLIDO, { cap: 1.6, cond: .1, duro: 6, flama: .02, ign: 260, queima: 260, quente: 58, muda: .08, vivo: 1, acida: .04, cores: ['#f0dfae', '#f7eac2', '#fdf4d8'], atrito: .5, textura: 'liso' });
const CHOCOLATE = material('Chocolate', T_SOLIDO, { cap: 1.8, cond: .12, duro: 6, flama: .01, ign: 330, queima: 120, quente: 33, muda: .06, vivo: 1, acida: .1, cores: ['#4a2616', '#5b3020', '#6d3d29', '#7d4a33'], atrito: .6, textura: 'chocolate' });
const TECIDO = material('Tecido', T_SOLIDO, { cap: .9, cond: .03, duro: 9, flama: .16, ign: 230, queima: 110, resto: 'CINZA', restop: .3, fumaca: .08, acida: .2, vivo: 1, cores: ['#c94f45', '#d65c50', '#e07060'], atrito: .95, textura: 'tecido' });
const DINAMITE = material('Bloco explosivo', T_SOLIDO, { cap: 1.4, cond: .05, duro: 9, flama: .4, ign: 210, queima: 4, vivo: 1, acida: .1, explode: 17, cores: ['#a8322b', '#bf3d33', '#d24c3e', '#e8c878'], atrito: .7, textura: 'dinamite' });
const ESTEIRA_D = material('Esteira para a direita', T_SOLIDO, { cap: 2, cond: .05, duro: 1e9, cores: ['#3a3340', '#4a4252', '#5a5164'], atrito: 1.3, textura: 'esteira' });
const ESTEIRA_E = material('Esteira para a esquerda', T_SOLIDO, { cap: 2, cond: .05, duro: 1e9, cores: ['#3a3340', '#4a4252', '#5a5164'], atrito: 1.3, textura: 'esteira' });
const MOLEJO = material('Cama elástica', T_SOLIDO, { cap: 1, cond: .05, duro: 1e9, cores: ['#2f6f9c', '#3d86b5', '#57a0cc'], atrito: .9, pula: 1.12, textura: 'liso' });
const RESIST = material('Chapa quente', T_SOLIDO, { cap: 3, cond: .9, duro: 1e9, vivo: 1, cores: ['#4b4650', '#5a5460', '#6a6370'], atrito: .5, textura: 'metal' });
const GELADA = material('Chapa gelada', T_SOLIDO, { cap: 3, cond: .9, duro: 1e9, vivo: 1, cores: ['#7fa9c4', '#94bdd4', '#acd2e4'], atrito: .5, textura: 'metal' });
const TORNEIRA = material('Copiador', T_SOLIDO, { cap: 2, cond: .02, duro: 90, vivo: 1, cores: ['#c69a2f', '#dbb045', '#efc75e'], textura: 'xadrez' });
const LOUCA = material('Louça', T_SOLIDO, { cap: 2, cond: .09, duro: 32, acida: .008, cores: ['#cfcad6', '#dedae4', '#eeecf2', '#ffffff'], atrito: .4, textura: 'louca' });
const ENCERADO = material('Pista encerada', T_SOLIDO, { cap: 2, cond: .05, duro: 1e9, cores: ['#7d8fc0', '#93a6d4', '#acbde6', '#d2def8'], atrito: .02, pula: .12, textura: 'louca' });
const RALO = material('Ralo sem fim', T_SOLIDO, { cap: 2, cond: .02, duro: 90, vivo: 1, cores: ['#1c1420', '#2a1d30', '#3b2943'], textura: 'xadrez' });

/* ---------- pos ---------- */
const AREIA = material('Areia', T_PO, { dens: 1600, cap: 1.4, cond: .12, quente: 1650, muda: .06, duro: 3, cores: ['#d3a55c', '#deb46b', '#e8c27a', '#f1d08c'], escorre: .75 });
const TERRA = material('Terra', T_PO, { dens: 1350, cap: 1.6, cond: .08, duro: 4, vivo: 1, cores: ['#5b3b26', '#694631', '#78523a', '#865f45'], escorre: .28 });
const SAL = material('Sal', T_PO, { dens: 2160, cap: 1.2, cond: .15, duro: 2, vivo: 1, cores: ['#e6e1e4', '#f2eef0', '#ffffff', '#d8d3da'], escorre: .7 });
const NEVE = material('Neve', T_PO, { dens: 300, cap: 1.6, cond: .1, t: -8, quente: .5, muda: .14, duro: 1, vivo: 1, cores: ['#dcecf5', '#eaf5fb', '#ffffff'], escorre: .22, atrito: .3 });
const POLVORA = material('Pólvora', T_PO, { dens: 950, cap: 1, cond: .06, flama: .95, ign: 190, queima: 5, duro: 2, vivo: 1, acida: .2, cores: ['#38333b', '#454049', '#524c57'], escorre: .7 });
const CARVAO = material('Carvão', T_PO, { dens: 1400, cap: 1.3, cond: .1, flama: .02, ign: 380, queima: 1100, duro: 9, vivo: 1, resto: 'CINZA', restop: .7, fumaca: .02, acida: .03, cores: ['#221d25', '#2c2630', '#39323d'], escorre: .3 });
const CINZA = material('Cinza', T_PO, { dens: 420, cap: .8, cond: .04, duro: 1, cores: ['#857f86', '#959097', '#a7a2a8'], escorre: .6 });
const CIMENTO = material('Cimento em pó', T_PO, { dens: 1500, cap: 1.2, cond: .06, duro: 2, vivo: 1, cores: ['#a7a196', '#b3ada2', '#bfbaae'], escorre: .55 });
const BICARB = material('Bicarbonato', T_PO, { dens: 2200, cap: 1.2, cond: .08, duro: 2, vivo: 1, cores: ['#e4eaf0', '#f0f4f8', '#ffffff'], escorre: .65 });
const SODIO = material('Sódio', T_PO, { dens: 968, cap: 1.2, cond: .6, duro: 2, vivo: 1, elet: 1, cores: ['#a9a3ad', '#c0bac4', '#d9d4dc'], escorre: .4 });
const TERMITE = material('Termite', T_PO, { dens: 2300, cap: 1.4, cond: .3, flama: .012, ign: 850, queima: 70, duro: 6, vivo: 1, acida: .05, cores: ['#7a4438', '#8c5144', '#9b9298'], escorre: .5 });
const SEMENTE = material('Sementes', T_PO, { dens: 1100, cap: 1, cond: .05, flama: .1, ign: 230, queima: 40, duro: 2, vivo: 1, acida: .2, cores: ['#c5974e', '#a97a36', '#dcb36c'], escorre: .5 });
const CACOS = material('Cacos de vidro', T_PO, { dens: 2400, cap: 1.6, cond: .12, quente: 1200, muda: .05, duro: 4, cores: ['#a7dcd4', '#c9f0e8', '#ecfffb'], escorre: .45, opaco: 170 });
const MENTA = material('Bala de menta', T_PO, { dens: 1500, cap: 1, cond: .06, duro: 2, vivo: 1, acida: .15, cores: ['#c9f2de', '#f3fff8', '#9be0c0'], escorre: .6 });
const GELOSECO = material('Gelo seco', T_PO, { dens: 1560, cap: 2.4, cond: .5, t: -79, quente: -70, muda: .012, duro: 4, vivo: 1, cores: ['#e3f1f8', '#f3fbff', '#cfe4ef'], escorre: .4 });
const CONFETE = material('Confete', T_PO, { dens: 200, cap: .5, cond: .03, flama: .25, ign: 230, queima: 30, resto: 'CINZA', restop: .3, duro: 1, acida: .2, cores: ['#e5533d', '#f0b43c', '#39a78e', '#4f7fc4', '#a86fc0', '#f3e3c3', '#ee86a4', '#7fc25a'], escorre: .5 });
const FERRUGEM = material('Ferrugem', T_PO, { dens: 2700, cap: 1.4, cond: .2, duro: 4, acida: .1, cores: ['#8c4426', '#a05330', '#b5653b'], escorre: .3 });
const BRASA = material('Brasa', T_PO, { dens: 700, cap: 1.2, cond: .4, t: 720, duro: 2, vivo: 1, luz: [1, .42, .1], brilha: 30, cores: ['#ff7a24', '#ffb03a', '#e5481c', '#ffd668'], escorre: .4 });
const FELPA = material('Algodão', T_PO, { dens: 130, cap: .5, cond: .02, flama: .5, ign: 210, queima: 26, fumaca: .05, duro: 1, vivo: 1, acida: .25, cores: ['#efe4cf', '#fbf3e2', '#ffffff', '#e0d2b8'], escorre: .12 });

/* ---------- liquidos ---------- */
const AGUA = material('Água', T_LIQ, { dens: 1000, espalha: 8, cap: 4, cond: .5, t: 21, frio: 0, quente: 100, elet: .986, vivo: 1, opaco: 150, cores: ['#3a9fd0', '#42a9d8', '#4bb3df'] });
const AGUASAL = material('Água salgada', T_LIQ, { dens: 1030, espalha: 8, cap: 3.8, cond: .5, t: 21, frio: -14, quente: 104, elet: .998, vivo: 1, opaco: 160, cores: ['#4fb1c9', '#5abccf', '#66c6d6'] });
const OLEO = material('Óleo', T_LIQ, { dens: 920, espalha: 5, escorre: .7, cap: 2, cond: .16, flama: .05, ign: 340, queima: 190, fumaca: .16, vivo: 1, acida: .05, opaco: 200, cores: ['#c89a24', '#d5a930', '#e0b640'] });
const GASOLINA = material('Gasolina', T_LIQ, { dens: 740, espalha: 9, cap: 1.8, cond: .12, flama: .85, ign: 260, queima: 46, fumaca: .1, vivo: 1, acida: .05, opaco: 160, cores: ['#e8a0a8', '#efabb2', '#f4b8bc'] });
const ALCOOL = material('Álcool', T_LIQ, { dens: 789, espalha: 9, cap: 2, cond: .14, flama: .6, ign: 360, queima: 60, vivo: 1, quente: 79, muda: .03, opaco: 90, cores: ['#d7e6f2', '#e1edf6', '#ebf4fa'] });
const ACIDO = material('Ácido', T_LIQ, { dens: 1220, espalha: 7, cap: 3, cond: .4, elet: .996, quente: 180, vivo: 1, luz: [.12, .3, .04], brilha: 150, opaco: 190, cores: ['#8fd02e', '#9edb3a', '#b2e84e'] });
const LAVA = material('Lava', T_LIQ, { dens: 2800, espalha: 2, escorre: .22, cap: 3.4, cond: .3, t: 1180, frio: 720, muda: .25, vivo: 1, luz: [1.25, .46, .08], brilha: 0, cores: ['#d8370f', '#f0561a', '#ff8126', '#ffb23c'] });
const MEL = material('Mel', T_LIQ, { dens: 1420, espalha: 1, escorre: .12, cap: 2.4, cond: .1, flama: .01, ign: 420, queima: 90, vivo: 1, acida: .1, opaco: 215, cores: ['#d98a1a', '#e79a24', '#f3ad38'] });
const TINTA = material('Recheio', T_LIQ, { dens: 1060, espalha: 4, escorre: .55, cap: 3, cond: .3, frio: -4, quente: 104, elet: .99, vivo: 1, opaco: 235, cores: ['#8f2fa8', '#a03bb8', '#b44ccb', '#c863dc'] });
const NITROG = material('Nitrogênio líquido', T_LIQ, { dens: 807, espalha: 9, cap: 2.2, cond: .7, t: -196, quente: -185, muda: .02, vivo: 1, opaco: 130, cores: ['#bfe9ff', '#d3f1ff', '#e7f9ff'] });
const MERCURIO = material('Mercúrio', T_LIQ, { dens: 13600, espalha: 8, cap: 1.4, cond: .8, elet: 1, cores: ['#9aa5b0', '#b4bec7', '#d6dee4', '#eef4f8'] });
const NITRO = material('Nitroglicerina', T_LIQ, { dens: 1600, espalha: 6, escorre: .8, cap: 2, cond: .15, flama: .9, ign: 205, queima: 2, vivo: 1, explode: 15, opaco: 200, cores: ['#dfe08a', '#e8e99a', '#f1f2ac'] });
const VINAGRE = material('Vinagre', T_LIQ, { dens: 1010, espalha: 8, cap: 3.8, cond: .45, frio: -2, quente: 101, elet: .985, vivo: 1, opaco: 130, cores: ['#d6b58a', '#dfc099', '#e8ccaa'] });
const REFRI = material('Refrigerante', T_LIQ, { dens: 1040, espalha: 8, cap: 3.8, cond: .45, frio: -2, quente: 101, vivo: 1, opaco: 225, cores: ['#5a2a1c', '#683424', '#77402d', '#a87354'] });
const SABAO = material('Detergente', T_LIQ, { dens: 1035, espalha: 5, escorre: .5, cap: 3, cond: .3, vivo: 1, quente: 110, opaco: 170, cores: ['#5fc9a4', '#70d4b0', '#84dfbe'] });
const METALIQ = material('Metal derretido', T_LIQ, { dens: 7000, espalha: 4, escorre: .6, cap: 3, cond: .8, t: 1650, frio: 1380, elet: 1, vivo: 1, luz: [1.3, .75, .3], brilha: 0, cores: ['#ff9a34', '#ffc055', '#ffe39a'] });
const VIDROLIQ = material('Vidro derretido', T_LIQ, { dens: 2500, espalha: 2, escorre: .2, cap: 2.4, cond: .3, t: 1300, frio: 840, muda: .15, vivo: 1, luz: [1, .45, .15], brilha: 20, cores: ['#ff8a3c', '#ffa95c', '#ffc988'] });
const CERALIQ = material('Cera derretida', T_LIQ, { dens: 880, espalha: 4, escorre: .45, cap: 1.8, cond: .12, t: 75, frio: 52, muda: .05, flama: .03, ign: 250, queima: 200, fumaca: .04, vivo: 1, opaco: 200, cores: ['#f4e4b2', '#faedc6', '#fff6de'] });
const CHOCOLIQ = material('Chocolate derretido', T_LIQ, { dens: 1200, espalha: 2, escorre: .22, cap: 2.2, cond: .12, t: 42, frio: 26, muda: .02, flama: .01, ign: 330, queima: 120, vivo: 1, acida: .1, cores: ['#5a2f1d', '#693a26', '#7a4731'] });
const COLA = material('Cola', T_LIQ, { dens: 1100, espalha: 2, escorre: .14, cap: 2, cond: .1, vivo: 1, flama: .05, ign: 300, queima: 100, acida: .1, opaco: 215, cores: ['#ece7da', '#f5f1e6', '#fffdf6'] });
const CIMOLE = material('Cimento molhado', T_LIQ, { dens: 1950, espalha: 2, escorre: .3, cap: 2.6, cond: .15, vivo: 1, cores: ['#7e7a72', '#89857c', '#948f86'] });
const LEITE = material('Leite', T_LIQ, { dens: 1031, espalha: 7, cap: 3.9, cond: .45, frio: -1, quente: 101, elet: .984, vivo: 1, opaco: 246, cores: ['#e9e4da', '#f3efe6', '#fbf9f4', '#ffffff'] });
const COALHO = material('Coalhada', T_PO, { dens: 1090, cap: 3, cond: .2, acida: .2, cores: ['#efe0b6', '#f6ecca', '#fdf6e0'] });
const LAMA = material('Lama', T_LIQ, { dens: 1700, espalha: 2, escorre: .16, cap: 2.8, cond: .15, quente: 100, muda: .04, vivo: 1, cores: ['#4a3022', '#563929', '#634331'] });

/* ---------- gases e espuma ---------- */
const VAPOR = material('Vapor', T_GAS, { t: 112, cap: .35, cond: .12, frio: 78, muda: .035, sobe: .7, some: .0012, vivo: 1, opaco: 78, cores: ['#dfe9ee', '#eaf2f5', '#f6fbfc'] });
const FUMACA = material('Fumaça', T_GAS, { cap: .1, cond: .05, sobe: .55, some: .009, opaco: 95, cores: ['#3c3540', '#4b4350', '#5d5463'] });
const GAS = material('Gás de cozinha', T_GAS, { cap: .1, cond: .06, sobe: -.18, flama: 1, ign: 460, queima: 1, vivo: 1, opaco: 48, cores: ['#b8c46a', '#c4cf7a', '#d0da8c'] });
const HIDROG = material('Hidrogênio', T_GAS, { cap: .1, cond: .1, sobe: .95, flama: 1, ign: 500, queima: 1, vivo: 1, opaco: 36, cores: ['#f0c8d8', '#f6d5e2', '#fbe2ec'] });
const CO2 = material('Gás carbônico', T_GAS, { cap: .1, cond: .04, sobe: -.5, some: .002, vivo: 1, opaco: 58, cores: ['#c9d5e0', '#d5dfe8', '#e2eaf0'] });
const OXIG = material('Oxigênio', T_GAS, { cap: .1, cond: .06, sobe: -.03, vivo: 1, opaco: 34, cores: ['#9fd0f5', '#aedaf8', '#bfe4fb'] });
const SONO = material('Gás do sono', T_GAS, { cap: .1, cond: .04, sobe: -.05, some: .0022, opaco: 90, cores: ['#a58be0', '#b59eea', '#c7b4f2'] });
const NEVOA = material('Névoa gelada', T_GAS, { cap: .4, cond: .2, t: -60, sobe: -.25, some: .012, quente: 12, muda: .05, opaco: 80, cores: ['#d5eefa', '#e3f5fd', '#f2fbff'] });
const ESPUMA = material('Espuma', T_PO, { dens: 60, cap: .5, cond: .02, duro: 1, vivo: 1, escorre: .5, opaco: 225, cores: ['#e9f0ee', '#f6fbfa', '#ffffff', '#dbe6e4'] });
const BOLHA = material('Bolha de sabão', T_GAS, { cap: .1, cond: .02, sobe: .3, some: .006, opaco: 120, cores: ['#a8e6ff', '#ffd0f0', '#d8ffd8', '#fff2b8'] });

/* ---------- energia ---------- */
const FOGO = material('Fogo', T_FOGO, { t: 900, cap: .3, cond: .6, luz: [.82, .45, .17], brilha: 0, cores: ['#ff8a1e'] });
const FOGOAZUL = material('Fogo azul', T_FOGO, { t: 1700, cap: .5, cond: .8, luz: [.18, .5, 1.1], brilha: 0, cores: ['#38a0ff'] });
const PLASMA = material('Plasma', T_FOGO, { t: 5200, cap: .7, cond: .9, luz: [1, .5, 1.2], brilha: 0, cores: ['#f0a8ff'] });
const FAISCA = material('Faísca elétrica', T_FOGO, { t: 300, cap: .1, cond: .1, luz: [.5, .7, 1.3], brilha: 0, cores: ['#d8f2ff'] });
const NMAT = _prox;

/* ---------- mudancas de estado (precisam dos nomes ja criados) ---------- */
const vira = (m, frio, quente) => { const f = MAT[m]; if (frio !== null) { FRIO[m] = f.frio; FRIOV[m] = frio; } if (quente !== null) { QUENTE[m] = f.quente; QUENTEV[m] = quente; } };
vira(METAL, null, METALIQ); vira(VIDRO, null, VIDROLIQ); vira(PEDRA, null, LAVA); vira(TIJOLO, null, LAVA); vira(GELO, null, AGUA); vira(CERA, null, CERALIQ); vira(CHOCOLATE, null, CHOCOLIQ);
vira(AREIA, null, VIDROLIQ); vira(NEVE, null, AGUA); vira(CACOS, null, VIDROLIQ); vira(GELOSECO, null, CO2);
vira(AGUA, GELO, VAPOR); vira(AGUASAL, GELO, VAPOR); vira(ALCOOL, null, GAS); vira(ACIDO, null, VAPOR); vira(LAVA, PEDRA, null); vira(TINTA, GELO, VAPOR); vira(NITROG, null, NEVOA);
vira(VINAGRE, GELO, VAPOR); vira(REFRI, GELO, VAPOR); vira(LEITE, GELO, VAPOR); vira(SABAO, null, VAPOR); vira(METALIQ, METAL, null); vira(VIDROLIQ, VIDRO, null); vira(CERALIQ, CERA, null); vira(CHOCOLIQ, CHOCOLATE, null); vira(LAMA, null, TERRA);
vira(VAPOR, AGUA, null); vira(NEVOA, null, VAZIO);
for (const f of MAT) if (f.resto) { RESTO[f.id] = { CINZA }[f.resto]; RESTOP[f.id] = f.restop; }
for (let m = 0; m < NMAT; m++) CHAMA[m] = FOGO; CHAMA[ALCOOL] = CHAMA[HIDROG] = CHAMA[GAS] = FOGOAZUL; CHAMA[TERMITE] = PLASMA; CHAMA[GAS] = FOGO;

/* cores do fogo: do miolo quente ate virar fumaca */
const COR_FOGO = new Uint32Array(64), COR_AZUL = new Uint32Array(64), COR_PLASMA = new Uint32Array(64);
(() => {
  const rampa = (alvo, tons) => { for (let i = 0; i < 64; i++) { const p = i / 63 * (tons.length - 1), k = Math.min(tons.length - 2, p | 0); alvo[i] = brilha(mix(hex(tons[k]), hex(tons[k + 1]), ((p - k) * 256) | 0)); } };
  rampa(COR_FOGO, ['#5a1a16', '#a82a14', '#e8501a', '#ff8a24', '#ffc044', '#ffe98e', '#fffbe0']);
  rampa(COR_AZUL, ['#1a1c5e', '#1f3fb0', '#2a78e8', '#48b4ff', '#8fe2ff', '#e6fbff']);
  rampa(COR_PLASMA, ['#3a1460', '#7a2ac0', '#c85af0', '#f6a8ff', '#ffe8ff', '#ffffff']);
})();
/* brilho do que esta em brasa, por temperatura (500 a 1500 graus) */
const COR_BRASA = new Uint32Array(64);
(() => { const t = ['#4a0f10', '#8a1a10', '#d23a12', '#ff7a1e', '#ffb84a', '#fff0c0']; for (let i = 0; i < 64; i++) { const p = i / 63 * (t.length - 1), k = Math.min(t.length - 2, p | 0); COR_BRASA[i] = brilha(mix(hex(t[k]), hex(t[k + 1]), ((p - k) * 256) | 0)); } })();

/* textura: escolhe o tom (0 a 255) de um solido pela posicao, para tijolo parecer tijolo */
const TEXTURAS = {
  madeira: (x, y) => { const t = (y / 6) | 0, d = (t * 37) % 53, junta = (x + d) % 46 === 0 || y % 6 === 0; return junta ? 8 : 60 + ((ruido((x + d) >> 3, y, t) * 110 + ruido(x >> 1, y, 3) * 70) | 0); },
  metal: (x, y) => { const px = x % 24, py = y % 16; if (px === 0 || py === 0) return 10; if (px === 1 || py === 1) return 235; if ((px === 4 || px === 20) && (py === 4 || py === 12)) return 250; return 100 + ((ruido(x >> 2, y, 5) * 70) | 0); },
  vidro: (x, y) => ((x + y) % 19 < 3 ? 240 : (x + y) % 19 < 5 ? 130 : 40),
  pedra: (x, y) => (nuvem(x / 5, y / 5, 7) * 150 + ruido(x, y, 9) * 90) | 0,
  tijolo: (x, y) => { const l = (y / 6) | 0, dx = (x + (l & 1) * 6) % 12; return (y % 6 === 0 || dx === 0) ? 10 : 70 + ((ruido(((x + (l & 1) * 6) / 12) | 0, l, 3) * 120 + ruido(x, y, 8) * 50) | 0); },
  liso: (x, y) => 60 + ((ruido(x, y, 4) * 120) | 0),
  chocolate: (x, y) => { const px = x % 10, py = y % 8; return px === 0 || py === 0 ? 20 : px === 1 || py === 1 ? 240 : 130; },
  tecido: (x, y) => ((x & 1) ^ (y & 1) ? 200 : 60) + ((ruido(x, y, 2) * 40) | 0),
  dinamite: (x, y) => { const px = x % 7; return y % 14 < 2 ? 240 : px === 0 ? 10 : px < 3 ? 150 : 90; },
  esteira: (x, y) => (y & 1 ? 120 : 60) + ((ruido(x, y, 4) * 60) | 0),
  xadrez: (x, y) => (((x >> 2) ^ (y >> 2)) & 1 ? 230 : 60),
};
function tomDe(m, x, y) { const t = MAT[m].textura; return t ? lim(TEXTURAS[t](x, y), 0, 255) : ri(256); }
