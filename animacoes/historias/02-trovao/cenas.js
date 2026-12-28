// Historia 2: o menino do trovao roxo. Cada plano = [nome, instante em que comeca, funcao que monta a cena].
import { sequencia, tempos } from '/motor/direcao.js';
import p1 from './cenas/1-nasceu.js';
import p2 from './cenas/2-escola.js';
import p3 from './cenas/3-lutas.js';
import p4 from './cenas/4-final.js';
export const alturas = {};
export const planos = tempo => { const F = tempos(tempo); return sequencia([...p1(F), ...p2(F), ...p3(F), ...p4(F)], tempo.duracao); };
