// A Arvore: a lista dos planos, na ordem em que aparecem.
import { sequencia, tempos } from '/motor/direcao.js';
import { p1 } from './cenas/1-cidade.js'; import { p2 } from './cenas/2-quinze-anos.js'; import { p3, p4 } from './cenas/3-pistas.js'; import { p5 } from './cenas/4-machado.js'; import { p6, p7 } from './cenas/5-descida.js'; import { p8 } from './cenas/6-abraco.js'; import { p9 } from './cenas/7-regar.js'; import { p10 } from './cenas/8-folha.js';
/** altura da legenda (0 topo, 1 base) quando a de costume cobriria um rosto ou uma palavra escrita */
export const alturas = { 'b3.1': .16, 'c4.0': .74, 'c4.1': .745 };
export const planos = tempo => { const F = tempos(tempo); return sequencia([...p1(F), ...p2(F), ...p3(F), ...p4(F), ...p5(F), ...p6(F), ...p7(F), ...p8(F), ...p9(F), ...p10(F)], tempo.duracao); };
