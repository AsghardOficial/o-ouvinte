// Temporada 2 — Capitulo 1 (dados). O roteiro fica em 35_roteiro.js.
window.J = window.J || {};
J.T2 = J.T2 || {};
J.T2.caps = J.T2.caps || [];
J.T2.caps[0] = {
  temporada: 2, n: 1, mapa: 'shopping',
  titulo: 'Capítulo 1: Solar das Acácias',
  resumo: 'Logo depois da casa dos Moura. Você e o Davi fogem pela estrada escura até um shopping abandonado… e a criatura entra atrás. Sozinho, o Davi fala com você pelo rádio. Online, em dupla: um é o irmão mais velho, o outro é o Davi.',
  inicio: [0, 0, 33.2, 0],
  intro: [], fim: 'A grade desceu. Do outro lado, uma voz igual à do Davi pede para entrar.',
  passos: [], itens: []
};
// roteiro provisorio (substituido pelo de verdade em 35_roteiro.js)
J.T2.criarRoteiro = J.T2.criarRoteiro || function (n, ctx) {
  const cap = J.T2.caps[n - 21];
  return {
    cap, inicio: { pos: new THREE.Vector3(cap.inicio[0], cap.inicio[1], cap.inicio[2]), yaw: cap.inicio[3] },
    iniciar() { ctx.monstro.ativo = false; ctx.objetivo('Explore o shopping.'); },
    evento() {}, usavel: () => false, setPasso() {}, acao() {}, concluir: () => false, atualizar() {}, destruir() {}
  };
};
