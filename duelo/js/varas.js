// Os quatro bambus que vergam com o peso dos lutadores. O cenario dobra o caule no shader; o roteiro usa a mesma conta para
// saber onde esta a ponta. a = [ax, az]: direcao e quanto dobra (em radianos na ponta).
export const VARAS = [{ x: -4.6, z: -1.2, h: 12.6 }, { x: 4.6, z: -1.4, h: 12.9 }, { x: -4.9, z: 4.4, h: 12.2 }, { x: 1.2, z: -5.2, h: 13.2 }];
export function ponta(i, a, k = 1) {
  const v = VARAS[i], A = Math.hypot(a[0], a[1]), A2 = A * A; if (A < 1e-4) return [v.x, v.h * k, v.z];
  const o = v.h * (A * k ** 3 / 3 - A * A2 * k ** 7 / 42 + A * A2 * A2 * k ** 11 / 1320), y = v.h * (k - A2 * k ** 5 / 10 + A2 * A2 * k ** 9 / 216 - A2 ** 3 * k ** 13 / 9360);
  return [v.x + a[0] / A * o, y, v.z + a[1] / A * o];
}
