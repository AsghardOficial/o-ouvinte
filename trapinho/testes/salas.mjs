// liga cada sala do laboratorio, aperta todos os botoes e confere se nada quebra
import { carrega, confere, fim } from './base.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const F = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fontes'), lista = fs.readdirSync(F).filter(n => n.endsWith('.js') && n < '18').sort();
const T = carrega(lista, 'const window={devicePixelRatio:1},innerWidth=844,innerHeight=390;function avanca(){}', 'MAPAS,abreMapa,umQuadro,corpos,bonecos,maquinas,tocaMaquina,mudaDeLugar,semear,pontoTela');
for (const M of T.MAPAS) {
  let erro = ''; const L = []; try {
    T.semear(5); T.abreMapa(M.id); const b = T.bonecos[0]; for (let k = 0; k < 200; k++) T.umQuadro(); L.push('parado ' + b.vida.toFixed(0) + ' ' + b.estado);
    const B = T.maquinas.flatMap(m => m.bot || []); let pior = 0; for (let v = 0; v < 3; v++) { for (const [x, y] of B) T.tocaMaquina(x, y, true); for (let k = 0; k < 260; k++) { const a = performance.now(); T.umQuadro(); pior = Math.max(pior, performance.now() - a); if (k % 20 === 0) for (const m of T.maquinas) if (m.desenha) m.desenha(); } L.push(b.vida.toFixed(0)); }
    for (const c of T.corpos) if (!(Math.abs(c.x) < 5000 && Math.abs(c.y) < 5000)) erro = 'corpo fora'; L.push(`botoes ${B.length}, pior quadro ${pior.toFixed(0)} ms`);
  } catch (e) { erro = e.message + ' ' + (e.stack || '').split('\n')[1]; } confere(M.id, !erro, erro || L.join(' | '));
} fim();
