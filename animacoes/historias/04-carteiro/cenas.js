// O Carteiro do Amanha: a lista dos planos, na ordem em que aparecem.
import { sequencia, tempos } from '/motor/direcao.js';
import { p1 } from './cenas/1-cartas.js'; import { p2 } from './cenas/2-branco.js'; import { p3 } from './cenas/3-errar.js'; import { p4 } from './cenas/4-carteiro.js'; import { p5 } from './cenas/5-velho.js'; import { p6 } from './cenas/6-chuva.js'; import { p7 } from './cenas/7-amanha.js';
/** altura da legenda (0 topo, 1 base) quando a de costume cobriria um rosto ou uma palavra escrita */
export const alturas = { 'a1.1': .74, 'a3.0': .74, 'a2.0': .72, 'b4.2': .75, 'b4.3': .75, 'b5.0': .14, 'b5.1': .74, 'c3.1': .75, 'd2.1': .16, 'd3.1': .14, 'd5.1': .75, 'd5.2': .75, 'd6.1': .70, 'e3.1': .72, 'e7.1': .75, 'f1.1': .70, 'f6.1': .16, 'f6.2': .16, 'g3.0': .74, 'g3.1': .74, 'g2.0': .20, 'g1.1': .75, 'g1.2': .75, 'g4.1': .75 };
export const planos = tempo => { const F = tempos(tempo); return sequencia([...p1(F), ...p2(F), ...p3(F), ...p4(F), ...p5(F), ...p6(F), ...p7(F)], tempo.duracao); };
