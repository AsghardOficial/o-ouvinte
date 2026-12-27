// Tira do roteiro tudo o que a trilha e a revisao precisam, ja em segundos de filme:
//   node --experimental-default-type=module ferramentas/roteiro.mjs [saida.json]     (sem saida: so lista os textos)
import fs from 'fs'; import { fileURLToPath } from 'url'; import { lerModelo } from '../js/modelo.js'; import { Rig } from '../js/rig.js'; import { ATOS } from '../js/roteiros.js';
const pasta = fileURLToPath(new URL('../dados/', import.meta.url)), ler = n => { const b = fs.readFileSync(`${pasta}${n}_leve.bin`); return lerModelo(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const rigs = { breu: new Rig(ler('breu')), bronze: new Rig(ler('bronze')) }, sai = { atos: [], sons: [], textos: [], cortes: [], eventos: [], ritmo: [] }; let T0 = 0;
for (const m of ATOS) {
  const a = m(m.resta ? 600 - T0 : undefined); a.finalizar(rigs); const F = t => +(T0 + a.filme(t)).toFixed(4); sai.atos.push({ nome: a.nome, T0: +T0.toFixed(4), dur: +a.dur.toFixed(4) });
  for (const s of a.sons) if (s.t <= a.fimA) sai.sons.push({ ...s, T: F(s.t), ato: a.nome }); for (const l of a.leg) sai.textos.push({ ...l, T: +(T0 + l.T0).toFixed(3), d: +(l.T1 - l.T0).toFixed(3), ato: a.nome });
  for (const c of a.cams) sai.cortes.push(F(c.t)); for (const e of a.eventos) if (/^(raio|trovao|esfera|sinoLuz|queda|impacto)$/.test(e.tipo)) sai.eventos.push({ T: F(e.t), tipo: e.tipo, f: e.f ?? e.r ?? 1 }); for (let s = 0; s < a.dur; s += .1) sai.ritmo.push([+(T0 + s).toFixed(2), +((a.acao(s + .05) - a.acao(Math.max(0, s - .05))) / .1).toFixed(3)]); T0 += a.dur;
}
sai.sons.sort((x, y) => x.T - y.T); sai.dur = +T0.toFixed(4); const arq = process.argv[2]; if (arq) fs.writeFileSync(arq, JSON.stringify(sai)); let at = '';
for (const l of sai.textos) { if (l.ato !== at) { at = l.ato; const a = sai.atos.find(x => x.nome === at); console.log(`\n== ${at}  ${a.T0.toFixed(2)}  dura ${a.dur.toFixed(2)}`); } const n = (l.txt || '').length; console.log(l.T.toFixed(2).padStart(7), l.d.toFixed(2), l.tipo.padEnd(9), l.n || '', l.txt || '', l.sub ? '| ' + l.sub : '', l.tipo === 'fala' && n / l.d > 16 ? `   <<< rapido (${(n / l.d).toFixed(0)} letras/s)` : ''); }
console.log('\ntotal', sai.dur, 's; sons', sai.sons.length, '; cortes', sai.cortes.length);
