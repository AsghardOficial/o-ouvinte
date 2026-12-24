// contas.js — Modo desempenho, parte 3: menos conta para o processador do celular.
// A cada quadro o three.js refazia a posicao de TODOS os objetos da casa (mais de mil), ate dos moveis parados e do que esta escondido.
// Aqui so refaz quem mudou de lugar (ou cujo dono mudou) e, na hora de desenhar, pula o que nao aparece. O resultado e o mesmo.
(() => {
  if (!J.leve) return; const P = THREE.Object3D.prototype; let pula = false; J.leve.desenhando = v => { pula = v; };
  P.updateMatrix = function () {
    const p = this.position, q = this.quaternion, s = this.scale; let c = this.__m;
    if (c) { if (c[0] === p.x && c[1] === p.y && c[2] === p.z && c[3] === q._x && c[4] === q._y && c[5] === q._z && c[6] === q._w && c[7] === s.x && c[8] === s.y && c[9] === s.z) return; } else c = this.__m = new Float64Array(10);
    c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q._x; c[4] = q._y; c[5] = q._z; c[6] = q._w; c[7] = s.x; c[8] = s.y; c[9] = s.z; this.matrix.compose(p, q, s); this.matrixWorldNeedsUpdate = true;
  };
  P.updateMatrixWorld = function (f) {
    if (this.__sujo) { this.__sujo = false; f = true; }
    if (this.matrixAutoUpdate) this.updateMatrix();
    if (this.matrixWorldNeedsUpdate || f) { if (this.parent === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); this.matrixWorldNeedsUpdate = false; f = true; }
    const c = this.children; for (let i = 0, n = c.length; i < n; i++) { const o = c[i]; if (pula && o.visible === false && !o.__vivo) { if (f || o.matrixWorldNeedsUpdate) o.__sujo = true; } else o.updateMatrixWorld(f); } // (escondido: refaz quando aparecer; __vivo = gente e monstro, que outras partes do jogo consultam mesmo escondidos)
  };
  // trocou de dono (add): a posicao no mundo muda mesmo sem o objeto se mexer. "__fora": caixa vazia tirada da lista (veja enxuga)
  const add = P.add; const volta = o => { if (o.__fora) { o.__fora = false; o.__sujo = true; if (o.parent) { volta(o.parent); if (!o.parent.children.includes(o)) o.parent.children.push(o); } } };
  const marca = o => { while (o && !o.isScene && !o.__vivo) { o.__vivo = true; o = o.parent; } };
  P.add = function (...os) { volta(this); for (const x of os) if (x && x.isObject3D) { x.__sujo = true; x.__fora = false; if (x.isBone || x.isSkinnedMesh || x.__vivo) marca(this); } return add.apply(this, os); };
  // depois de assar a casa sobram centenas de caixas vazias (o movel virou parte da peca grande): saem da lista que e percorrida a cada
  // quadro, mas continuam sabendo quem e o dono (a posicao delas ainda serve) e voltam sozinhas se alguem puser algo dentro
  J.leve.grupos = raiz => { const l = []; raiz.traverse(o => { if (!o.isMesh && !o.isBone && o.children.filter(c => c.isMesh && !c.isSkinnedMesh).length > 1) l.push(o); }); return l; }; // grupos com varias pecas soltas (a lanterna da mao)
  J.leve.enxuga = raiz => {
    let n = 0; const ve = o => { for (let i = o.children.length - 1; i >= 0; i--) { const c = o.children[i]; if (c.__vivo || c.userData.dinamico) continue; ve(c); if (!c.children.length && (c.type === 'Group' || c.type === 'Object3D') && !c.isBone && !c.isScene && !c.userData.fica) { c.updateMatrixWorld(); o.children.splice(i, 1); c.__fora = true; n++; } } };
    ve(raiz); return n;
  };
})();
