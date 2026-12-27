// Historia 1: junta as partes. Cada plano = [nome, instante em que comeca, funcao que monta a cena].
import { sequencia, tempos } from '/motor/direcao.js';
import p1 from './cenas/1-quarto.js';
import p2 from './cenas/2-corredor-aula.js';
import p3 from './cenas/3-refeitorio.js';
import p4 from './cenas/4-lutas.js';
import p5 from './cenas/5-final.js';
export const alturas = { q1: .655, 'q2': .20, 'q2.0': .30, 'q2.1': .735, 'q2.2': .20, q3: .68, q4: .72, 'q4.2': .30, q5: .735, q6: .735, c1: .70, c2: .72, c3: .33, c4: .735, a1: .735, 'a1.2': .24, 'a1.3': .24, a2: .735, a3: .735, a4: .215, r1: .735, 'r1.1': .735, 'r1.2': .735, r2: .735, r3: .735, r4: .735, r5: .735, 'r5.2': .735, k1: .735, k2: .735, l1: .735, l2: .735, l3: .735, 'l3.2': .735, l4: .735, z1: .735, z2: .735, 'z3': .735, z4: .735, f1: .735, f2: .735, f3: .735, f4: .735, f5: .735, f6: .735, f7: .735, f8: .735, f9: .735, e1: .735, e2: .15, 'e2.1': .125, e3: .735, e4: .75, 'e4.3': .735 };
export const planos = tempo => { const F = tempos(tempo); return sequencia([...p1(F), ...p2(F), ...p3(F), ...p4(F), ...p5(F)], tempo.duracao); };
