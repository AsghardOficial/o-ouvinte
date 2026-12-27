// Le os arquivos dados/*.json dos lutadores (binario em base64) e monta malha + esqueleto.
import * as THREE from './lib/three.js';

const TIPOS = { uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array, uint32: Uint32Array };

export function lerModelo(buf) {
  const dv = new DataView(buf);
  const n = dv.getUint32(4, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n)));
  const ini = 8 + n, V = {};
  for (const k in cab.vet) { const [t, o, q] = cab.vet[k]; V[k] = new TIPOS[t](buf, ini + o, q); }
  const g = new THREE.BufferGeometry(), N = cab.n;
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) {
    pos[i * 3 + a] = cab.lo[a] + V.pos[i * 3 + a] / 65535 * (cab.hi[a] - cab.lo[a]);
    nor[i * 3 + a] = V.nor[i * 3 + a] / 32767;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(V.osso, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(V.peso, 4, true));
  g.setAttribute('aCor', new THREE.BufferAttribute(V.cor, 4, true));
  g.setAttribute('aMat', new THREE.BufferAttribute(V.mat, 4));
  g.setAttribute('aUv', new THREE.BufferAttribute(V.uv, 2, true));
  g.setIndex(new THREE.BufferAttribute(V.idx, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3);
  return { geo: g, ossos: cab.ossos, medidas: cab.medidas, partes: cab.partes };
}

export function criarEsqueleto(modelo) {
  const lista = [], nome = {};
  for (const [n, pai, p] of modelo.ossos) {
    const b = new THREE.Bone(); b.name = n;
    b.bind = new THREE.Vector3(...p);
    b.position.copy(b.bind);
    if (pai >= 0) { b.position.sub(lista[pai].bind); lista[pai].add(b); }
    lista.push(b); nome[n] = b;
  }
  const inv = lista.map(b => new THREE.Matrix4().makeTranslation(-b.bind.x, -b.bind.y, -b.bind.z));
  return { ossos: lista, o: nome, esqueleto: new THREE.Skeleton(lista, inv) };
}

export function criarMalha(modelo, material) {
  const e = criarEsqueleto(modelo);
  const m = new THREE.SkinnedMesh(modelo.geo, material);
  m.add(e.ossos[0]);
  m.updateMatrixWorld(true);
  m.bind(e.esqueleto, new THREE.Matrix4());
  m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
  return { malha: m, ...e };
}

// recorta do modelo o pedaco de um chifre (tipo 13, lado x>0) acima do corte e devolve uma malha parada, com a origem no centro
export function pedacoChifre(modelo, corte) {
  const g = modelo.geo, P = g.attributes.position, M = g.attributes.aMat, U = g.attributes.aUv, C = g.attributes.aCor, N = g.attributes.normal, I = g.index.array, mapa = new Map(), pos = [], nor = [], cor = [], uv = [], mat = [], idx = [];
  const bom = i => Math.round(M.getX(i)) === 13 && P.getX(i) > 0 && U.getY(i) > corte - .02; const c = new THREE.Vector3();
  for (let k = 0; k < I.length; k += 3) { const t = [I[k], I[k + 1], I[k + 2]]; if (!t.every(bom)) continue; for (const i of t) { let j = mapa.get(i); if (j === undefined) { j = pos.length / 3; mapa.set(i, j); pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); cor.push(C.getX(i), C.getY(i), C.getZ(i), C.getW(i)); uv.push(U.getX(i), U.getY(i)); mat.push(M.getX(i), M.getY(i), M.getZ(i), M.getW(i)); c.add(new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i))); } idx.push(j); } }
  c.multiplyScalar(3 / Math.max(3, pos.length)); for (let i = 0; i < pos.length; i += 3) { pos[i] -= c.x; pos[i + 1] -= c.y; pos[i + 2] -= c.z; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); r.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); r.setIndex(idx); r.userData.centro = c; return r;
}

export const deBase64 = (t) => { const b = atob(t), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
export async function baixarModelo(url) { const r = await fetch(url); if (!r.ok) throw new Error('não consegui baixar ' + url); return lerModelo(deBase64((await r.json()).dados)); }
