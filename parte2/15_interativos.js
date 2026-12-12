// parte2/interativos.js — registro de tudo que da para usar no mundo (portas, interruptores, computador, radio...).
// A historia troca o texto e a acao de cada um conforme o dia; a mira do jogador acha o objeto por raio.
(function (P) {
  P.estado = P.estado || { energia: true };
  const W = P.mundo = { lista: [], porId: {} };
  // reg(id, objeto3D, dica() -> texto ou null, usar(), { dist })
  W.reg = (id, obj, dica, usar, o) => {
    const it = Object.assign({ id, obj, dica, usar, dist: 2.2, ativo: true }, o || {});
    obj.traverse(m => { m.userData.interativo = it; });
    W.lista.push(it); W.porId[id] = it; return it;
  };
  W.int = id => W.porId[id];
  // muda o texto/acao de um interativo (a historia usa para os passos de cada dia)
  W.definir = (id, dica, usar) => { const it = W.porId[id]; if (!it) return; if (dica !== undefined) it.dica = typeof dica === 'function' ? dica : () => dica; if (usar !== undefined) it.usar = usar; return it; };
  const ray = new THREE.Raycaster(), centro = new THREE.Vector2(0, 0), alvos = [];
  // o que esta na mira (ate a distancia de cada objeto)
  W.mira = (cam) => {
    ray.setFromCamera(centro, cam); ray.far = 3.2;
    alvos.length = 0; for (const it of W.lista) if (it.ativo && it.obj.visible !== false) alvos.push(it.obj);
    const hits = ray.intersectObjects(alvos, true);
    for (const h of hits) {
      if (h.object.material && h.object.material.transparent && h.object.material.opacity < 0.3 && !h.object.userData.interativo) continue;
      const it = h.object.userData.interativo; if (!it) continue;
      if (h.distance > it.dist) return null;
      // nao atravessa parede: confere se algo opaco esta na frente
      const txt = it.dica && it.dica(); if (!txt) return null;
      return { it, txt, dist: h.distance, ponto: h.point };
    }
    return null;
  };
})(J.p2);
