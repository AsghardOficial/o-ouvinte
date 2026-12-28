// Historia 3: tudo que tu desenha vira real. Cada plano = [nome, instante em que comeca, funcao que monta a cena].
import { sequencia, tempos } from '/motor/direcao.js';
import p1 from './cenas/1-dormiu.js';
import p2 from './cenas/2-manha.js';
import p3 from './cenas/3-rua.js';
import p4 from './cenas/4-rabisco.js';
import p5 from './cenas/5-fim.js';
export const alturas = { d4: .49, 'e2.1': .75, 'e2.2': .75, e3: .75, 'e4.0': .75, 'r8.0': .75, 'r8.1': .75, t6: .455, 'u2.1': .13, 'u5.0': .13, 'u6.1': .75, 'u6.2': .75 };
export const planos = tempo => { const F = tempos(tempo); return sequencia([...p1(F), ...p2(F), ...p3(F), ...p4(F), ...p5(F)], tempo.duracao); };
