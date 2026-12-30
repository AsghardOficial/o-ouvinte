// Quem aparece em "A Arvore". O dourado e SO da arvore do "tu": ninguem usa essa cor na roupa.
const LISO = { faixa: false, escudo: false };
const CABELO = { tipo: 'cacheado', cor: '#6a3420', mecha: '#a85a34', testa: 36 }, PALHA = { tipo: 'palha', cor: '#e6c88a', fita: '#d8402f' };
/** o "tu" com quinze anos */
export const TU = { pele: '#c68c5e', iris: '#3a7a9a', cabelo: CABELO, semente: 61, sardas: true, altura: .97, cabecao: 1.05, chapeu: PALHA, roupa: { tipo: 'moletom', cor: '#3a78c8', manga: 'dobrada', punho: '#dceaf8', barra: '#2f62a8', calca: '#6a4a38', pes: 'bota', corPes: '#d8402f', ...LISO } };
/** em outras idades: o chapeu e sempre o mesmo, entao sobra na cabeca do pequeno */
export const TU6 = { ...TU, altura: .66, cabecao: 1.30, chapeu: { ...PALHA, tam: 1.20 } };
export const TU9 = { ...TU, altura: .77, cabecao: 1.20, chapeu: { ...PALHA, tam: 1.12 } };
export const TU12 = { ...TU, altura: .87, cabecao: 1.12, chapeu: { ...PALHA, tam: 1.05 } };
export const SEM_CHAPEU = c => ({ ...c, chapeu: undefined });
export const MAE = { pele: '#c68c5e', iris: '#5a7a3a', cilios: true, brinco: true, cabelo: { tipo: 'coque', cor: '#6a3420', mecha: '#a85a34', testa: 36, topo: .08, faixa: '#ff8a6a' }, semente: 63, altura: 1.05, avental: '#fbf0dc', roupa: { tipo: 'prof', cor: '#3f9a7a', calca: '#5a3a4a', saia: '#2f7560', punho: '#dff6ea', pes: 'bota', corPes: '#7a4a38', ...LISO } };
/** a mae quinze anos antes */
export const MAE_JOVEM = { ...MAE, avental: undefined, cabelo: { ...MAE.cabelo, tipo: 'longo' }, roupa: { ...MAE.roupa, cor: '#4fae8a' } };
export const PADEIRO = { pele: '#e2ab7c', iris: '#5a3a24', bigode: 1, sobrGrossa: true, cabelo: { tipo: 'curto', cor: '#5a3020', testa: 36 }, semente: 65, altura: 1.08, chapeu: 'mestre', avental: '#fffaf0', roupa: { tipo: 'moletom', cor: '#d9703a', manga: 'dobrada', punho: '#ffe0c0', barra: '#a84f28', calca: '#5a5a7a', pes: 'tenis', corPes: '#3a3040', ...LISO } };
export const COSTUREIRA = { pele: '#8a5638', iris: '#4a2a5a', cilios: true, oculos: '#5a2a5a', cabelo: { tipo: 'puffs', cor: '#2a1a26', mecha: '#5a3a4a', laco: '#f28ab0', testa: 38 }, semente: 67, altura: 1.0, cachecol: { cor: '#f6e06a', listra: '#3a2a3a', comp: .36 }, roupa: { tipo: 'prof', cor: '#c84f8a', calca: '#4a2a4a', saia: '#8a3a78', punho: '#ffd8ea', pes: 'tenis', corPes: '#5a3a6a', ...LISO } };
export const PREFEITO = { pele: '#f0c4a0', iris: '#4a5a6a', bigode: 2, sobrGrossa: true, cabelo: { tipo: 'curto', cor: '#e4e0ec', testa: 38 }, semente: 69, altura: 1.20, chapeu: { tipo: 'cartola', cor: '#24483c', fita: '#c9302a' }, faixaP: ['#c9302a', '#fff3dc'], roupa: { tipo: 'prof', cor: '#2f6a56', calca: '#22382f', punho: '#fff3dc', pes: 'tenis', corPes: '#1f1828', ...LISO } };
export const PREFEITO_SEM = { ...PREFEITO, chapeu: undefined };
export const LENHADOR = { pele: '#c98f68', iris: '#4a3a2a', barba: '#3a2420', sobrGrossa: true, cabelo: { tipo: 'curto', cor: '#3a2420', testa: 34 }, semente: 73, altura: 1.16, roupa: { tipo: 'moletom', cor: '#8a3a34', manga: 'dobrada', punho: '#5a2420', barra: '#5a2420', calca: '#3a3a52', pes: 'bota', corPes: '#4a3028', ...LISO } };
// os colegas: cada um com a sua arvore no patio
export const LEO = { pele: '#f2c69c', iris: '#3a6a9a', cabelo: { tipo: 'zeca', cor: '#d8a03a', mecha: '#f2c860', testa: 38 }, semente: 75, altura: .74, cabecao: 1.20, roupa: { tipo: 'moletom', cor: '#8a6fd0', manga: 'curta', barra: '#6a4fb0', calca: '#3f4a6a', pes: 'tenis', corPes: '#fff', ...LISO } };
export const NINA = { pele: '#7a4a30', iris: '#5a2f1a', cilios: true, cabelo: { tipo: 'trancas', cor: '#221420', mecha: '#4a2a3a', testa: 38, laco: '#5fb0dc' }, semente: 77, altura: .73, cabecao: 1.20, roupa: { tipo: 'moletom', cor: '#4fa8d8', manga: 'dobrada', punho: '#e0f4ff', barra: '#2f7fb0', calca: '#4a3a6a', pes: 'tenis', corPes: '#ff8a6a', ...LISO } };
export const BETO = { pele: '#d8a070', iris: '#4a5a2a', cabelo: { tipo: 'dante', cor: '#c8502a', mecha: '#f0804a', testa: 38 }, semente: 79, altura: .76, cabecao: 1.20, sardas: true, roupa: { tipo: 'moletom', cor: '#e8742f', manga: 'curta', barra: '#b0501f', calca: '#4a5a3a', pes: 'tenis', corPes: '#fff1e0', ...LISO } };
const cresce = (c, h) => ({ ...c, altura: h, cabecao: 1.06 });
export const LEO15 = cresce(LEO, .99), NINA15 = cresce(NINA, .96), BETO15 = cresce(BETO, 1.0);
