// O Elevador: a lista dos planos, na ordem em que aparecem.
import { sequencia, tempos } from '/motor/direcao.js';
import { p1 } from './cenas/1-cidade.js'; import { p2 } from './cenas/2-subida.js'; import { p3 } from './cenas/3-nuvens.js'; import { p4 } from './cenas/4-caderno.js'; import { p5 } from './cenas/5-rosa.js'; import { p6 } from './cenas/6-nomes.js'; import { p7 } from './cenas/7-rua.js';
/** altura da legenda (0 topo, 1 base) quando a de costume cobriria um rosto ou uma palavra escrita */
export const alturas = { 'b2.2': .17, 'c3.1': .15, 'c7.0': .13, 'e5.1': .14, 'e8.2': .13, 'e10.1': .74, 'f3.2': .13, 'f3.3': .13, 'f6.0': .73, 'g5.3': .125, 'f7.0': .74 };
export const planos = tempo => { const F = tempos(tempo); return sequencia([...p1(F), ...p2(F), ...p3(F), ...p4(F), ...p5(F), ...p6(F), ...p7(F)], tempo.duracao); };
