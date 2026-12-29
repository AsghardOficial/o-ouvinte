// O Elevador: a lista dos planos, na ordem em que aparecem.
import { sequencia, tempos } from '/motor/direcao.js';
import { p1 } from './cenas/1-cidade.js'; import { p2 } from './cenas/2-subida.js'; import { p3 } from './cenas/3-nuvens.js';
/** altura da legenda (0 topo, 1 base) quando a de costume cobriria um rosto ou uma palavra escrita */
export const alturas = { 'b2.2': .17, 'c3.1': .15, 'c7.0': .13 };
export const planos = tempo => { const F = tempos(tempo); return sequencia([...p1(F), ...p2(F), ...p3(F)], tempo.duracao); };
