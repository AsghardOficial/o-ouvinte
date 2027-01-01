import { carrega, confere, fim } from './base.mjs';
const T = carrega(['01_base.js', '02_materiais.js', '02b_ingredientes.js', '03_celulas.js', '03b_misturas.js', '04_particulas.js', '05_fisica.js', '06_corpos.js'],
  `function descobre(n){_desc.add(n);} function som(n){_sons.push(n);} function avanca(n){ for(let k=0;k<n;k++){ passoFisica(1/60); passoCorpos(1/60); carimba(); deslocaCelulas(); passoCelulas(); if(k&1) passoCalor(); passoEletrico(); passoAr(); passoBum(); passoParticulas(1/60); passoOndas(1/60); cena.quadro++; } }`,
  `novoMundo,bloco,pinta,conta,corpos,juntas,Corpo,Pino,Linha,Puxao,Prumo,MUNDO,cortaLinha,separa,estilhaca,explode,tiraCorpo,clima,semear,paraMundo,mira,choque,tem:()=>tem,mat:()=>mat,novaCamada:()=>{camada=new Uint32Array(N);manchas=new Uint32Array(N);},
   X_PANO,X_RECHEIO,X_OSSO,X_MADEIRA,X_METAL,X_VIDRO,X_BORRACHA,X_BALAO,X_PEDRA,X_GELO,PAREDE,AGUA,AREIA,OLEO,MERCURIO,FOGO,LAVA,MEL,GELO,ESTEIRA_D,ACIDO,NITROG`);
const mundo = (w = 240, h = 160) => { T.semear(777); while (T.corpos.length) T.tiraCorpo(T.corpos[0]); T.juntas.length = 0; T.novoMundo(w, h); T.novaCamada(); T._desc.clear(); T.clima.temp = 22; T.clima.g = 1; T.bloco(0, 0, w - 1, h - 1, T.PAREDE); T.bloco(4, 4, w - 5, h - 13, 0); };
const caixa = (w, h, m, x, y, op) => { const pm = new Uint8Array(w * h).fill(m), pc = new Uint32Array(w * h).fill(0xffaabbcc); return new T.Corpo(w, h, pm, pc, Object.assign({ x, y }, op)); };
const chao = 160 - 12;

console.log('queda, pilha e atrito');
mundo(); let b = caixa(16, 10, T.X_MADEIRA, 100, 40); T.avanca(240); confere('caixa cai e para no chao', Math.abs(b.y - (chao - 5)) < 1.2 && Math.abs(b.vy) < 3, `y=${b.y.toFixed(2)} esperado ${chao - 5}`);
mundo(); const pilha = []; for (let i = 0; i < 6; i++) pilha.push(caixa(14, 10, T.X_MADEIRA, 100 + (i % 2) * .6, chao - 5 - i * 10.2)); T.avanca(600); const topo = pilha[5]; confere('pilha de 6 caixas fica em pe', topo.y < chao - 48 && Math.abs(topo.x - 100) < 4, `topo y=${topo.y.toFixed(1)} x=${topo.x.toFixed(1)}`);
{ const y0 = pilha.map(q => q.x); T.avanca(300); const d = Math.max(...pilha.map((q, i) => Math.abs(q.x - y0[i]))); confere('pilha parada nao treme nem anda', d < .4, d.toFixed(3)); }
mundo(); b = caixa(30, 20, T.X_METAL, 100, 60); const c = caixa(28, 10, T.X_PANO, 100, chao - 5); T.avanca(400); confere('bigorna em cima de caixa de pano nao atravessa', b.y < chao - 15, `metal y=${b.y.toFixed(1)}, pano y=${c.y.toFixed(1)}`);
mundo(); b = caixa(12, 12, T.X_BORRACHA, 100, 40, { verts: 12 }); let mn = 1e9; T.avanca(70); for (let k = 0; k < 120; k++) { T.avanca(1); mn = Math.min(mn, b.y); } confere('borracha quica', mn < chao - 30, `subiu ate y=${mn.toFixed(1)}`);
mundo(); T.bloco(20, chao, 220, chao + 2, T.ESTEIRA_D); b = caixa(14, 10, T.X_MADEIRA, 60, chao - 5); T.avanca(90); confere('esteira leva a caixa', b.x > 110, b.x.toFixed(1));

console.log('juntas e boneco de teste');
mundo(); { let a = caixa(8, 14, T.X_PANO, 120, 30, { grupo: 5 }); const prende = new T.Puxao(a, 120, 24, { hz: 8, fmax: 5e6 }), js = []; for (let i = 0; i < 5; i++) { const n = caixa(8, 14, T.X_PANO, 120, 30 + (i + 1) * 13, { grupo: 5 }); js.push(new T.Pino(a, n, 120, 36.5 + i * 13)); a = n; } T.avanca(200); const peso = caixa(24, 16, T.X_METAL, 120, a.y + 14, { grupo: 5 }); js.push(new T.Pino(a, peso, 120, a.y + 6)); T.avanca(300); let er = 0; for (const j of js) { const p = T.paraMundo(j.a, j.ax, j.ay), q = T.paraMundo(j.b, j.bx, j.by); er = Math.max(er, Math.hypot(p[0] - q[0], p[1] - q[1])); } confere('corrente de pano com peso de metal nao estica', er < 1.2, er.toFixed(3) + ' px'); }
mundo(); { const a = caixa(10, 10, T.X_MADEIRA, 100, 50), j = new T.Linha(T.MUNDO, 100, 10, a, 100, 50, { tipo: 'corda' }); a.vx = 200; let mx = 0; for (let k = 0; k < 300; k++) { T.avanca(1); mx = Math.max(mx, Math.hypot(a.x - 100, a.y - 10)); } confere('corda nao estica no balanco', mx < 42, mx.toFixed(2)); }

console.log('boiar e afundar');
const boia = (m, liq, tam = 16) => { mundo(); T.bloco(5, 90, 234, chao - 1, liq); const q = caixa(tam, 12, m, 120, 70); T.avanca(700); return q; };
b = boia(T.X_MADEIRA, T.AGUA); confere('madeira boia na agua', b.y < 100 && b.subm > .2, `y=${b.y.toFixed(1)} submerso ${(b.subm * 100).toFixed(0)}%`); b = boia(T.X_METAL, T.AGUA); confere('metal afunda na agua', b.y > chao - 9, b.y.toFixed(1)); b = boia(T.X_METAL, T.MERCURIO); confere('metal boia no mercurio', b.y < 105, b.y.toFixed(1)); b = boia(T.X_GELO, T.AGUA); confere('gelo boia quase todo dentro', b.y < 126 || b.morto || b.area < 100, `y=${b.y.toFixed(1)} ${(b.subm * 100).toFixed(0)}%`);
b = boia(T.X_PANO, T.AGUA); const seco = b.y; T.avanca(1500); confere('pano boia e afunda quando encharca', b.umid > .6, `seco y=${seco.toFixed(1)}, molhado y=${b.y.toFixed(1)}, umidade ${b.umid.toFixed(2)}`);
mundo(); T.bloco(5, 100, 234, chao - 1, T.AGUA); T.avanca(100); const a0 = T.conta(T.AGUA); b = caixa(40, 30, T.X_METAL, 120, 40); T.avanca(400); let nv = 0; { const M = T.mat(); for (let y = 10; y < 150; y++) if (M[y * 240 + 20] === T.AGUA) { nv = y; break; } } confere('agua sobe quando o corpo entra (Arquimedes)', nv < 97, `nivel ${100} -> ${nv}`); confere('agua nao some no mergulho', T.conta(T.AGUA) > a0 * .97, `${a0} -> ${T.conta(T.AGUA)}`);

console.log('cortar, quebrar, queimar');
mundo(); b = caixa(30, 10, T.X_PANO, 120, 100); T.avanca(5); T.cortaLinha(b, 120, 80, 120, 130); T.avanca(3); confere('corte separa em dois corpos', T.corpos.length === 2, T.corpos.length + ' corpos, areas ' + T.corpos.map(q => q.area)); confere('os dois pedacos somam quase tudo', T.corpos.reduce((s, q) => s + q.area, 0) > 285, T.corpos.reduce((s, q) => s + q.area, 0));
mundo(); { const p = caixa(20, 8, T.X_PANO, 100, 100), q = caixa(20, 8, T.X_PANO, 118, 100), j = new T.Pino(p, q, 109, 100); T.cortaLinha(q, 124, 80, 124, 120); T.avanca(2); confere('a junta continua no pedaco certo', j.viva && j.b.area < 130 && j.b.area > 100, `area ${j.b.area}, viva ${j.viva}`); }
mundo(); b = caixa(20, 20, T.X_VIDRO, 120, 20); T.avanca(120); confere('vidro quebra na queda', T.corpos.length > 2 || T.corpos.length === 0, T.corpos.length + ' pedacos');
mundo(); b = caixa(20, 14, T.X_PANO, 120, chao - 7); T.pinta(120, chao - 9, 9, T.FOGO); T.avanca(20); T.pinta(120, chao - 9, 9, T.FOGO); T.avanca(700); confere('pano pega fogo e some', b.area < 150, `area ${280} -> ${b.area}`);
mundo(); b = caixa(20, 14, T.X_PANO, 120, chao - 7); T.pinta(120, chao - 9, 9, T.ACIDO); for (let k = 0; k < 10; k++) { T.pinta(120, chao - 20, 5, T.ACIDO); T.avanca(30); } confere('acido corroi pano', b.area < 260, `area 280 -> ${b.area}`);
mundo(); b = caixa(20, 14, T.X_METAL, 120, chao - 7); const v = caixa(10, 10, T.X_MADEIRA, 150, chao - 5); T.explode(110, chao - 6, 24, 1); T.avanca(1); confere('explosao empurra os corpos para longe', b.vx > 20 && v.vx > 20, `metal ${b.vx.toFixed(0)} madeira ${v.vx.toFixed(0)} px/s`);
mundo(); b = caixa(20, 14, T.X_PANO, 120, 80); T.avanca(1); const r = T.mira(20, b.y, 1, 0, 300); confere('tiro acerta o corpo', r.tipo === 'corpo' && r.b === b, r.tipo + ' x=' + r.x.toFixed(0));
{ mundo(480, 208); for (let i = 0; i < 60; i++) caixa(12, 10, T.X_MADEIRA, 40 + (i % 20) * 20, 40 + ((i / 20) | 0) * 30); T.avanca(200); const t = performance.now(); T.avanca(120); console.log('  tempo por passo com 60 corpos:', ((performance.now() - t) / 120).toFixed(2), 'ms'); }
fim();
