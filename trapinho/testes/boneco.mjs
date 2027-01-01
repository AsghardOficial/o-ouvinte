import { carrega, confere, fim } from './base.mjs';
const T = carrega(['01_base.js', '02_materiais.js', '02b_ingredientes.js', '03_celulas.js', '03b_misturas.js', '04_particulas.js', '05_fisica.js', '06_corpos.js', '07_arte.js', '08_boneco.js'],
  `function descobre(n){_desc.add(n);} function som(n){_sons.push(n);} function avanca(n){ for(let k=0;k<n;k++){ for (const b of bonecos.slice()) b.passo1(1/60); passoFisica(1/60); passoCorpos(1/60); carimba(); deslocaCelulas(); passoCelulas(); if(k&1) passoCalor(); passoEletrico(); passoAr(); passoBum(); passoParticulas(1/60); passoOndas(1/60); cena.quadro++; } }`,
  `novoMundo,bloco,pinta,conta,corpos,juntas,Corpo,Boneco,bonecos,PELES,cortaLinha,estilhaca,explode,tiraCorpo,clima,semear,Puxao,tiraJunta,fura,choque,ajustes,foco,ameaca,acendeCorpo,novaCamada:()=>{camada=new Uint32Array(N);manchas=new Uint32Array(N);},
   X_METAL,X_MADEIRA,X_BORRACHA,PAREDE,AGUA,FOGO,GASOLINA,ACIDO`);
const mundo = (w = 480, h = 208) => { T.semear(4321); while (T.corpos.length) T.tiraCorpo(T.corpos[0]); T.juntas.length = 0; T.bonecos.length = 0; T.novoMundo(w, h); T.novaCamada(); T._desc.clear(); T.clima.temp = 22; T.clima.g = 1; T.ajustes.passeia = false; T.bloco(0, 0, w - 1, h - 1, T.PAREDE); T.bloco(4, 4, w - 5, h - 13, 0); };
const chao = 208 - 12, caixa = (w, h, m, x, y, op) => { const pm = new Uint8Array(w * h).fill(m), pc = new Uint32Array(w * h).fill(0xffaabbcc); return new T.Corpo(w, h, pm, pc, Object.assign({ x, y }, op)); };
const diz = b => `estado ${b.estado}, vida ${b.vida.toFixed(0)}, cons ${b.cons.toFixed(2)}, dor ${b.dor.toFixed(2)}, quadril y=${b.p.quadril.y.toFixed(1)} a=${b.p.peito.a.toFixed(2)}`;
const espera = (b, est, max) => { let n = 0; while (b.estado !== est && n < max) { T.avanca(1); n++; } return n; };

const so = process.argv[2], parte = (n, f) => { if (!so || so === String(n)) f(); };
let b;
parte(1, () => {
console.log('ficar em pe');
for (const t in T.PELES) { mundo(); const b = new T.Boneco(240, chao, t); let mn = 1e9, mx = -1e9, inc = 0, est = new Set(); T.avanca(60); const x0 = b.p.quadril.x; for (let k = 0; k < 900; k++) { T.avanca(1); mn = Math.min(mn, b.p.quadril.y); mx = Math.max(mx, b.p.quadril.y); inc = Math.max(inc, Math.abs(b.p.peito.a)); est.add(b.estado); } confere(`${t} fica em pe 15 s`, est.size === 1 && est.has('pe') && mx - mn < 5 && inc < .35 && b.vida > 99, `quadril ${mn.toFixed(1)}..${mx.toFixed(1)}, inclinou ${inc.toFixed(2)}, andou ${(b.p.quadril.x - x0).toFixed(1)}, massa ${b.massa.toFixed(0)}, ${[...est]}, vida ${b.vida.toFixed(0)}`); }

});
parte(2, () => {
console.log('apanhar, cair e levantar');
mundo(); b = new T.Boneco(240, chao); T.avanca(60); { const c = caixa(16, 16, T.X_MADEIRA, 180, 150); c.vx = 520; c.vy = -40; } const n1 = espera(b, 'caindo', 60); confere('caixa arremessada derruba', n1 < 60, diz(b)); const n2 = espera(b, 'pe', 1500); confere('levanta sozinho', b.estado === 'pe', `levou ${(n2 / 60).toFixed(1)} s, ` + diz(b));
mundo(); b = new T.Boneco(240, chao); T.avanca(30); { const c = caixa(8, 8, T.X_BORRACHA, 180, 160); c.vx = 200; } T.avanca(120); confere('bolinha de borracha nao derruba nem machuca', b.vida > 96, diz(b));
mundo(); b = new T.Boneco(240, 90); T.avanca(200); confere('queda de 1 altura e meia: nao morre nem desmonta', !b.morto && Object.values(b.j).every(j => j.viva), diz(b)); espera(b, 'pe', 1500); confere('e levanta', b.estado === 'pe', diz(b));
mundo(480, 700); b = new T.Boneco(240, 100); T.avanca(400); confere('queda enorme machuca bastante', b.vida < 80, diz(b) + ' juntas ' + Object.values(b.j).filter(j => j.viva).length);
mundo(); b = new T.Boneco(240, chao); T.avanca(30); caixa(40, 26, T.X_METAL, 240, 40); T.avanca(200); confere('bigorna na cabeca', b.vida < 75, diz(b) + (b.morto ? ' morto: ' + b.causa : ''));
mundo(); b = new T.Boneco(240, chao); T.avanca(30); const dedo = new T.Puxao(b.p.maoD, b.p.maoD.x, b.p.maoD.y, { hz: 7, fmax: b.massa * 420 * 14 }); let est = 0; for (let k = 0; k < 300; k++) { dedo.tx = 240 + Math.sin(k * .06) * 130; dedo.ty = 90 + Math.cos(k * .09) * 40; b.segurado = 6; T.avanca(1); for (const n in b.j) { const j = b.j[n]; if (!j.viva) continue; const p = [j.a.x + j.a.c * j.ax - j.a.s * j.ay, j.a.y + j.a.s * j.ax + j.a.c * j.ay], q = [j.b.x + j.b.c * j.bx - j.b.s * j.by, j.b.y + j.b.s * j.bx + j.b.c * j.by]; est = Math.max(est, Math.hypot(p[0] - q[0], p[1] - q[1])); } } confere('pendurado pela mao e sacudido: juntas nao esticam', est < 2.5 && Object.values(b.j).every(j => j.viva), `erro maximo ${est.toFixed(2)} px, ` + diz(b)); T.tiraJunta(dedo); espera(b, 'pe', 1500); confere('solto, volta a ficar em pe', b.estado === 'pe', diz(b));

});
parte(3, () => {
console.log('perigos');
mundo(); b = new T.Boneco(240, chao); T.avanca(30); T.acendeCorpo(b.p.peito, 30); T.avanca(1); const cr = new Set(); for (let k = 0; k < 900; k++) { T.avanca(1); cr.add(b.cara); } confere('pega fogo, corre e se machuca', b.vida < 70 && cr.has('quente'), diz(b) + ' caras ' + [...cr]);
mundo(); b = new T.Boneco(240, chao); T.bloco(5, 60, 474, chao - 1, T.AGUA); T.avanca(200); confere('dentro da agua ele nada', b.estado === 'nada' || b.estado === 'caindo', diz(b) + ` ar ${b.ar.toFixed(2)}`); T.avanca(3000); confere('sem ar por muito tempo, se afoga', b.ar < .3 || b.vida < 90, diz(b) + ` ar ${b.ar.toFixed(2)}`);
mundo(); b = new T.Boneco(240, chao); T.avanca(30); { const c = b.p.cabeca; const pe = b.j.pescoco, px = pe.a.x + pe.a.c * pe.ax - pe.a.s * pe.ay, py = pe.a.y + pe.a.s * pe.ax + pe.a.c * pe.ay; T.cortaLinha(b.p.cabeca, px - 16, py - 2, px + 16, py - 2); T.cortaLinha(b.p.peito, px - 16, py + 1, px + 16, py + 1); } T.avanca(400); confere('sem cabeca ele cai e morre', b.semCabeca && b.morto, diz(b) + ' causa ' + b.causa);
b.costura(); T.avanca(120); confere('COSTURAR deixa inteiro e em pe', !b.morto && b.estado === 'pe' && b.vida === 100 && Object.values(b.j).every(j => j.viva), diz(b));
mundo(); b = new T.Boneco(240, chao); T.avanca(30); T.explode(200, chao - 10, 26, 1); T.avanca(2); const voou = Math.abs(b.p.peito.vx); T.avanca(120); confere('explosao joga longe', voou > 60, `v=${voou.toFixed(0)} ` + diz(b));
mundo(); b = new T.Boneco(240, chao, 'louca'); T.avanca(30); { const c = caixa(16, 16, T.X_METAL, 180, 150); c.vx = 600; } T.avanca(120); confere('boneca de louca quebra', T.corpos.length > 14, T.corpos.length + ' corpos, ' + diz(b));
mundo(); b = new T.Boneco(240, chao); T.avanca(30); T.choque((b.p.peito.y | 0) * 480 + (b.p.peito.x | 0), 250); for (let k = 0; k < 60; k++) { T.choque((b.p.peito.y | 0) * 480 + (b.p.peito.x | 0), 250); T.avanca(1); } confere('choque faz tremer e cair', b.vida < 100, diz(b)); espera(b, 'pe', 2000); confere('depois do choque se recupera', b.estado === 'pe', diz(b));
{ mundo(); for (let k = 0; k < 6; k++) new T.Boneco(50 + k * 70, chao); T.avanca(60); const t = performance.now(); T.avanca(200); console.log('  tempo por passo com 6 bonecos:', ((performance.now() - t) / 200).toFixed(2), 'ms'); }
});
fim();
