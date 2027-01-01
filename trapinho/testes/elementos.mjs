import { carrega, confere, fim } from './base.mjs';
const T = carrega(['01_base.js', '02_materiais.js', '02b_ingredientes.js', '03_celulas.js', '03b_misturas.js', '04_particulas.js', '05_fisica.js', '06_corpos.js'],
  `function descobre(n){_desc.add(n);} function som(n){_sons.push(n);} function avanca(n){ for(let k=0;k<n;k++){ passoFisica(1/60); passoCorpos(1/60); carimba(); deslocaCelulas(); passoCelulas(); if(k&1) passoCalor(); passoEletrico(); passoAr(); passoBum(); passoParticulas(1/60); passoOndas(1/60); cena.quadro++; } }`,
  `novoMundo,mudaTemperatura,bloco,poe,pinta,conta,mat:()=>mat,tem:()=>tem,vid:()=>vid,W:()=>W,H:()=>H,clima,choque,explode,corpos,juntas,NOME,cel:(x,y)=>mat[y*W+x],semear,DENS,
   AGUA,OLEO,GASOLINA,FOGO,PAREDE,AREIA,GELO,LAVA,PEDRA,VAPOR,METAL,MERCURIO,SAL,AGUASAL,ACIDO,MADEIRA,TERRA,LAMA,NITRO,POLVORA,VINAGRE,BICARB,REFRI,MENTA,ESPUMA,HIDROG,CO2,GAS,VIDRO,CACOS,CHOCOLATE,CHOCOLIQ,CERA,SODIO,MEL,NEVE,TERMITE,METALIQ,CIMENTO,CIMOLE,CONCRETO,SEMENTE,PLANTA,NITROG,FUMACA,VIDROLIQ,ESPONJA,GELOSECO,pN:()=>pN`);
const mundo = (w = 160, h = 120) => { T.semear(12345); T.novoMundo(w, h); T._desc.clear(); T.corpos.length = 0; T.clima.temp = 22; T.clima.g = 1; T.bloco(0, 0, w - 1, h - 1, T.PAREDE); T.bloco(4, 4, w - 5, h - 9, 0); };
const media = m => { let s = 0, n = 0; const M = T.mat(), W = T.W(); for (let i = 0; i < M.length; i++) if (M[i] === m) { s += (i / W) | 0; n++; } return n ? s / n : -1; };

console.log('agua, oleo e gasolina');
mundo(); T.bloco(20, 20, 60, 50, T.AGUA); T.bloco(61, 20, 100, 50, T.OLEO); const a0 = T.conta(T.AGUA), o0 = T.conta(T.OLEO); T.avanca(900);
confere('agua embaixo, oleo em cima', media(T.AGUA) > media(T.OLEO) + 4, `agua y=${media(T.AGUA).toFixed(1)} oleo y=${media(T.OLEO).toFixed(1)}`);
confere('nenhuma agua some', T.conta(T.AGUA) === a0, `${a0} -> ${T.conta(T.AGUA)}`); confere('nenhum oleo some', T.conta(T.OLEO) === o0, `${o0} -> ${T.conta(T.OLEO)}`);
{ const M = T.mat(), W = T.W(); let trocas = 0; for (let x = 6; x < 154; x++) for (let y = 5; y < 110; y++) if (M[y * W + x] === T.AGUA && M[(y + 1) * W + x] === T.OLEO) trocas++; confere('camadas separadas (quase nada fora do lugar)', trocas < 40, trocas); }
mundo(); T.bloco(20, 60, 140, 70, T.AGUA); T.avanca(200); T.bloco(60, 20, 90, 40, T.GASOLINA); T.avanca(500); confere('gasolina boia na agua', media(T.GASOLINA) < media(T.AGUA) - 2, `${media(T.GASOLINA).toFixed(1)} / ${media(T.AGUA).toFixed(1)}`);
const g0 = T.conta(T.GASOLINA); T.pinta(75, media(T.GASOLINA) - 5 | 0, 2, T.FOGO); let mxF = 0; for (let k = 0; k < 60; k++) { T.avanca(4); mxF = Math.max(mxF, T.conta(T.FOGO)); } confere('um pingo de fogo acende a poca inteira', mxF > 180 && T._desc.has('gasolina'), `fogo max ${mxF}`); T.avanca(900); confere('gasolina queima ate acabar', T.conta(T.GASOLINA) < g0 * .05, `${g0} -> ${T.conta(T.GASOLINA)}`); confere('a agua embaixo continua la', T.conta(T.AGUA) > 800, T.conta(T.AGUA));

console.log('calor e estados');
mundo(); T.bloco(60, 90, 80, 110, T.GELO); T.avanca(3000); confere('gelo derrete no calor', T.conta(T.GELO) < 60 && T._desc.has('derrete'), T.conta(T.GELO));
mundo(); T.clima.temp = -25; T.novoMundo(160, 120); T.bloco(0, 0, 159, 119, T.PAREDE); T.bloco(4, 4, 155, 110, 0); T.bloco(60, 100, 80, 110, T.AGUA); T.avanca(3000); confere('agua congela no frio', T.conta(T.GELO) > 80, T.conta(T.GELO));
mundo(); T.bloco(30, 100, 100, 110, T.AGUA); T.avanca(60); T.bloco(55, 60, 75, 70, T.LAVA); T.avanca(600); confere('lava na agua vira pedra e vapor', T.conta(T.PEDRA) > 60 && T._desc.has('lava') && T._desc.has('ferve'), `pedra ${T.conta(T.PEDRA)}`);
mundo(); T.bloco(40, 80, 100, 82, T.METAL); T.bloco(40, 70, 42, 80, T.METAL); T.bloco(98, 70, 100, 80, T.METAL); T.bloco(44, 74, 96, 79, T.AGUA); for (let k = 0; k < 500; k++) { T.pinta(70, 86, 5, T.FOGO, .3); T.avanca(3); } confere('panela no fogo: agua ferve', T._desc.has('ferve') && T.conta(T.AGUA) < 280, `agua ${T.conta(T.AGUA)}`);
mundo(); T.bloco(60, 90, 80, 110, T.CHOCOLATE); T.avanca(400); confere('chocolate firme no clima normal', T.conta(T.CHOCOLATE) > 400, T.conta(T.CHOCOLATE)); T.mudaTemperatura(45); T.avanca(4000); confere('chocolate derrete a 45 graus', T.conta(T.CHOCOLIQ) > 100, T.conta(T.CHOCOLIQ));
mundo(); T.bloco(60, 100, 90, 110, T.AREIA); T.bloco(60, 80, 90, 95, T.TERMITE); T.pinta(75, 80, 3, T.LAVA); T.avanca(900); confere('termite acende e fica muito quente', T._desc.has('termite'), [...T._desc].join());

console.log('reacoes');
const reage = (nome, a, b, quer, n = 500) => { mundo(); T.bloco(50, 95, 90, 110, a); T.bloco(60, 70, 80, 85, b); T.avanca(n); confere(nome, T._desc.has(quer), [...T._desc].join() || 'nada'); };
reage('sal dissolve na agua', T.AGUA, T.SAL, 'salgada'); reage('vinagre + bicarbonato espuma', T.VINAGRE, T.BICARB, 'vulcao'); reage('refrigerante + menta esguicha', T.REFRI, T.MENTA, 'menta'); reage('sodio + agua', T.AGUA, T.SODIO, 'sodio'); reage('acido come madeira', T.MADEIRA, T.ACIDO, 'acido'); reage('acido + metal solta hidrogenio', T.METAL, T.ACIDO, 'acidometal', 900); reage('nitrogenio congela agua', T.AGUA, T.NITROG, 'nitrogenio'); reage('sal derrete gelo', T.GELO, T.SAL, 'salgelo'); reage('gelo seco + agua', T.AGUA, T.GELOSECO, 'geloseco', 900); reage('esponja chupa agua', T.ESPONJA, T.AGUA, 'esponja'); reage('cimento endurece', T.AGUA, T.CIMENTO, 'concreto', 2500); reage('mercurio afunda', T.AGUA, T.MERCURIO, 'mercurio');
mundo(); T.bloco(10, 100, 150, 104, T.MERCURIO); T.avanca(300); T.bloco(70, 70, 80, 80, T.SODIO); T.avanca(200); confere('mercurio e o mais pesado', media(T.MERCURIO) > 100, media(T.MERCURIO).toFixed(1));

console.log('eletricidade');
mundo(); T.bloco(20, 100, 140, 110, T.AGUASAL); T.avanca(60); T.choque(107 * 160 + 22, 250); T.avanca(30); confere('choque corre na agua salgada', T._desc.has('choqueagua'), `celula ${T.cel(22, 107)} (agua salgada = ${T.AGUASAL}, ${T.conta(T.AGUASAL)} no total)`);
mundo(); T.bloco(20, 80, 120, 80, T.METAL); T.bloco(121, 74, 128, 82, T.POLVORA); T.choque(80 * 160 + 21, 250); T.avanca(120); confere('choque no fio de metal acende polvora longe', T._desc.has('polvora'), T.conta(T.POLVORA));

console.log('explosao e apagar fogo');
mundo(); T.bloco(40, 60, 110, 110, T.MADEIRA); const m0 = T.conta(T.MADEIRA); T.explode(75, 60, 22, 1); T.avanca(20); confere('explosao abre buraco na madeira', T.conta(T.MADEIRA) < m0 - 150, `${m0} -> ${T.conta(T.MADEIRA)}`);
mundo(); T.bloco(60, 90, 80, 110, T.NITRO); T.avanca(200); T.pinta(70, 88, 2, T.FOGO); T.avanca(60); confere('nitroglicerina explode', T.conta(T.NITRO) < 120, T.conta(T.NITRO));
mundo(); T.bloco(50, 90, 90, 110, T.MADEIRA); T.pinta(70, 88, 6, T.FOGO); T.avanca(200); const f1 = T.conta(T.FOGO); T.bloco(45, 20, 95, 50, T.AGUA); T.avanca(400); confere('agua apaga madeira em chamas', T.conta(T.FOGO) <= 2 && T._desc.has('apagar'), `${f1} -> ${T.conta(T.FOGO)}`);
{ mundo(480, 208); T.bloco(10, 100, 470, 190, T.AGUA); T.bloco(100, 40, 300, 90, T.AREIA); T.bloco(310, 30, 420, 90, T.OLEO); T.avanca(30); const t = performance.now(); T.avanca(120); console.log('  tempo por passo com o mundo cheio e mexendo:', ((performance.now() - t) / 120).toFixed(2), 'ms'); }
fim();
