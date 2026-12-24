// contas.js — Modo desempenho, parte 3: menos conta para o processador do celular.
// A cada quadro o three.js refazia a posicao de TODOS os objetos da casa (mais de mil), ate dos moveis parados e do que esta escondido.
// Aqui so refaz quem mudou de lugar (ou cujo dono mudou) e pula o que nao aparece. O resultado e o mesmo.
(() => {
  if (!J.leve) return; const P = THREE.Object3D.prototype;
  P.updateMatrix = function () {
    const p = this.position, q = this.quaternion, s = this.scale; let c = this.__m;
    if (c) { if (c[0] === p.x && c[1] === p.y && c[2] === p.z && c[3] === q._x && c[4] === q._y && c[5] === q._z && c[6] === q._w && c[7] === s.x && c[8] === s.y && c[9] === s.z) return; } else c = this.__m = new Float64Array(10);
    c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q._x; c[4] = q._y; c[5] = q._z; c[6] = q._w; c[7] = s.x; c[8] = s.y; c[9] = s.z; this.matrix.compose(p, q, s); this.matrixWorldNeedsUpdate = true;
  };
  P.updateMatrixWorld = function (f) {
    if (!this.visible && this.parent) { if (f || this.matrixWorldNeedsUpdate) this.__sujo = true; return; } // escondido: refaz quando aparecer
    if (this.__sujo) { this.__sujo = false; f = true; }
    if (this.matrixAutoUpdate) this.updateMatrix();
    if (this.matrixWorldNeedsUpdate || f) { if (this.parent === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); this.matrixWorldNeedsUpdate = false; f = true; }
    const c = this.children; for (let i = 0, n = c.length; i < n; i++) c[i].updateMatrixWorld(f);
  };
  // trocou de dono (add): a posicao no mundo muda mesmo sem o objeto se mexer
  const add = P.add; P.add = function (o) { if (arguments.length === 1 && o && o.isObject3D) o.__sujo = true; else for (const x of arguments) if (x && x.isObject3D) x.__sujo = true; return add.apply(this, arguments); };
})();
