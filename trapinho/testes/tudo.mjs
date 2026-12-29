// usa TODOS os itens, poderes e bichos em cima do boneco (sem navegador) e confere se nada quebra
import { carrega, confere, fim } from './base.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const F = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fontes'), lista = fs.readdirSync(F).filter(n => n.endsWith('.js') && n < '18').sort();
const T = carrega(lista, 'const window={devicePixelRatio:1},innerWidth=844,innerHeight=390;function avanca(){}', `ITENS,ITEM,TIPOS,CADERNO,PAGINA,sabe,abreMapa,MAPAS,poeToque,moveToque,tiraToque,umQuadro,corpos,juntas,bonecos,efeitos,toques,cena,cam,video,tempo,semear,Boneco,PELES,fotografa,desfaz,historia,limpa,poeItem,conta,AGUA,FOGO,TIPO,avisar,ouvir,desenha(){pintaMundo();pintaLinhas();for(const e of efeitos)if(e.desenha)e.desenha(e);for(const t of toques.values())if(TIPOS[t.f.tipo].desenha)TIPOS[t.f.tipo].desenha(t);pintaPregos();pintaRastros();pintaCoracoes();pintaCravadas();pintaBichos();pintaAbelhas();pintaParticulas();pintaBaloes();passoLuz();},mats:()=>mat,particulas:()=>pN,W:()=>W,H:()=>H`);
const parte = process.argv[2] || 'todos', de = +(process.argv[3] || 0), cada = +(process.argv[4] || 1), so = process.env.SO;
const saude = () => { for (const b of T.corpos) if (!(Math.abs(b.x) < 5000 && Math.abs(b.y) < 5000 && Math.abs(b.vx) < 1e5 && b.a === b.a)) return `corpo ruim: ${b.item ? b.item.id : b.parte || 'pedaco'} x=${b.x} y=${b.y}`; for (const b of T.bonecos) if (b.vida !== b.vida) return 'vida NaN'; return ''; };
const ITS = T.ITENS.filter(i => i.cat !== 'oculto').filter((_, k) => k % cada === de).filter(i => !so || so.split(',').includes(i.id));
console.log(`${ITS.length} itens`); let lentos = [];
for (const it of ITS) {
  T.semear(77); T.abreMapa('oficina'); for (let k = 0; k < 30; k++) T.umQuadro(); const b = T.bonecos[0], C = b.corpo(), n0 = T.corpos.length; let erro = '', q = 0, pior = 0; const mede = f => { const a = performance.now(); f(); const d = performance.now() - a; if (d > pior) pior = d; return d; };
  try {
    let soma = 0, qn = 0; T.poeToque(1, C.x + 1, C.y - 2, it);
    for (; q < 150; q++) { const m = it.tipo === 'corta' || it.tipo === 'corrente' ? 24 : it.tipo === 'treco' ? 0 : 5; T.moveToque(1, C.x + Math.sin(q * .25) * m + (it.tipo === 'treco' ? 40 : 0), C.y - 4 + Math.cos(q * .2) * m * .6 - (it.tipo === 'treco' ? 30 : 0)); if (q === (it.tipo === 'treco' ? 20 : 100)) T.tiraToque(1); soma += mede(T.umQuadro); qn++; if (q % 5 === 0) T.desenha(); erro = saude(); if (erro) break; }
    for (let k = 0; k < 240 && !erro; k++, q++) { soma += mede(T.umQuadro); qn++; if (k % 20 === 0) T.desenha(); erro = saude(); } if (soma / qn > 7) lentos.push(`${it.id} ${(soma / qn).toFixed(1)}`);
    confere(`${it.cat.padEnd(8)} ${it.nome}`, !erro, erro || `vida ${b.vida.toFixed(0)} ${b.estado}${b.morto ? ' (' + b.causa + ')' : ''}, corpos ${n0}->${T.corpos.length}, ${(soma / qn).toFixed(1)} ms`);
  } catch (e) { confere(`${it.cat} ${it.nome}`, false, `quadro ${q}: ${e.message} @ ${(e.stack || '').split('\n').slice(1, 4).map(s => s.trim().replace(/eval at.*?,/, '')).join(' < ')}`); T.toques.clear(); T.efeitos.length = 0; }
}
if (lentos.length) console.log('mais lentos (ms por quadro): ' + lentos.join(', ')); console.log('descobertas feitas: ' + T.CADERNO.filter(p => T.sabe(p.id)).map(p => p.id).join(' ')); fim();
