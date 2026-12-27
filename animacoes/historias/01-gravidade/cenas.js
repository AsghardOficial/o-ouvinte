// Historia 1: junta as partes. Cada plano = [nome, instante em que comeca, funcao que monta a cena].
import { sequencia, tempos } from '/motor/direcao.js';
import p1 from './cenas/1-quarto.js';
import p2 from './cenas/2-corredor-aula.js';
import p3 from './cenas/3-refeitorio.js';
import p4 from './cenas/4-lutas.js';
import p5 from './cenas/5-final.js';
export const alturas = { q1: .655, 'q2': .20, 'q2.0': .30, 'q2.1': .74, 'q2.2': .20, q3: .68, q4: .72, 'q4.2': .30, q5: .74, q6: .76, c1: .70, c2: .72, c3: .85, c4: .76, a1: .74, 'a1.2': .24, 'a1.3': .24, a2: .80, a3: .77, a4: .24, r1: .80, 'r1.1': .88, 'r1.2': .755, r2: .80, r3: .80, r4: .80, r5: .88, 'r5.2': .80, k1: .80, k2: .84, l1: .82, l2: .84, l3: .84, 'l3.2': .82, l4: .84, z1: .84, z2: .84, 'z3': .84, z4: .84, f1: .82, f2: .84, f3: .84, f4: .84, f5: .80, f6: .86, f7: .84, f8: .84, f9: .86, e1: .82, e2: .84, e3: .86, e4: .86 };
export const planos = tempo => { const F = tempos(tempo); return sequencia([...p1(F), ...p2(F), ...p3(F), ...p4(F), ...p5(F)], tempo.duracao); };
