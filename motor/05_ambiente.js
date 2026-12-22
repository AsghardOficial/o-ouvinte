// ambiente.js — reflexos: um estudio escuro com poucas luzes vira o "ambiente" dos metais, do couro e do provador.
// Cada renderizador (jogo e torre) tem o seu, porque uma textura feita em um nao serve no outro.
J.criarAmbiente = function (renderer) {
  const todos = J._ambientes || (J._ambientes = new WeakMap()); if (todos.has(renderer)) return J.ambiente3D = todos.get(renderer);
  try {
    const c = new THREE.Scene(), cor = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide }), geos = [];
    const caixa = new THREE.BoxGeometry(12, 7, 12), cs = [], p = caixa.attributes.position; geos.push(caixa);
    for (let i = 0; i < p.count; i++) { const k = (p.getY(i) + 3.5) / 7, l = 0.012 + 0.030 * k; cs.push(l * 1.12, l, l * 0.88); } caixa.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    c.add(new THREE.Mesh(caixa, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const luz = (w, h, x, y, z, m) => { const g = new THREE.PlaneGeometry(w, h); geos.push(g); const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.lookAt(0, 0, 0); c.add(me); };
    luz(2.4, 1.6, 3.2, 2.8, 3.6, cor(5.2, 4.7, 4.0)); luz(0.7, 3.4, -4.6, 0.8, 2.0, cor(0.9, 1.15, 1.7)); luz(1.4, 0.5, -2.6, 1.8, -4.6, cor(4.2, 2.3, 1.0)); luz(0.5, 2.2, 4.4, 0.6, -3.4, cor(1.1, 0.35, 0.22)); luz(7, 7, 0, -3.3, 0, cor(0.020, 0.013, 0.010));
    const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(c, 0.02, 0.1, 40); pm.dispose(); geos.forEach(g => g.dispose()); todos.set(renderer, rt.texture); J.ambiente3D = rt.texture;
  } catch (e) { console.warn('ambiente', e); J.ambiente3D = null; }
  return J.ambiente3D;
};
