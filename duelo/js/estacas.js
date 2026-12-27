// Campo de estacas do lago: 19 troncos em colmeia. Fica separado porque o cenario desenha e o roteiro usa as mesmas posicoes.
export const CX = 21, CZ = -1.6; const D = 1.32;
export const ESTACAS = [];
for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (Math.abs(a + b) <= 2) ESTACAS.push({ a, b, x: CX + D * (a + b / 2), z: CZ + D * b * .866, h: 2.15 - .10 * b + .16 * Math.sin(a * 1.7 + b * 2.3 + .6) + .10 * Math.sin(a * 3.1 - b * 1.9) });
export const qual = (a, b) => ESTACAS.findIndex(e => e.a === a && e.b === b);
