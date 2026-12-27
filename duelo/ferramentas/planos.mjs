// Lista os planos de camera de um ato com o tempo do filme (segundos dentro do ato) e o tempo de acao:
//   node --experimental-default-type=module ferramentas/planos.mjs papel 18 24
import fs from 'fs'; import { fileURLToPath } from 'url'; import { lerModelo, deBase64 } from '../js/modelo.js'; import { Rig } from '../js/rig.js'; import { ATOS } from '../js/roteiros.js';
const pasta = fileURLToPath(new URL('../dados/', import.meta.url)), ler = n => lerModelo(deBase64(JSON.parse(fs.readFileSync(`${pasta}${n}_leve.json`)).dados));
const rigs = { breu: new Rig(ler('breu')), bronze: new Rig(ler('bronze')) }, [, , nome, de = 0, ate = 999] = process.argv; let T0 = 0;
for (const m of ATOS) {
  const a = m(m.resta ? 600 - T0 : undefined); a.finalizar(rigs); T0 += a.dur; if (a.nome !== nome) continue;
  for (const c of a.cams) { if (c.T1 < +de || c.T0 > +ate) continue; const { t, T0: x, T1: y, ...o } = c; const V = q => { const f = a.fig[q]; if (!f) return ''; const p = { set(X, Y, Z) { this.r = [X, Y, Z]; return this; } }; try { const v = f.raizEm(t + .01, p); return q + '=' + [v.x ?? p.r[0], v.y ?? p.r[1], v.z ?? p.r[2]].map(k => k.toFixed(1)).join(','); } catch (e) { return ''; } };
    console.log(`filme ${x.toFixed(2)}–${y.toFixed(2)}  acao ${t.toFixed(2)}  ${V('n')} ${V('b')}  ${JSON.stringify(o, (k, v) => typeof v === 'function' ? 'funcao' : typeof v === 'number' ? +v.toFixed(2) : v)}`); }
}
