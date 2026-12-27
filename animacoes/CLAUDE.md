# Animações — esta parte é só para vídeo

Quem cuida do jogo pediu: **a conversa e esta pasta são apenas para animação**. Pedido de vídeo ou história nova se resolve
aqui. Não mexa no `index.html`, na versão do jogo nem em `assets/`, e não use a regra de "publicar no `main`" do jogo.

## O estilo combinado ("2D meio 3D")

- Vídeo em pé, 1080x1920, 30 quadros por segundo, cerca de 2 min 40 s. Cenário e objetos em 3D; **personagens em 2D**, como recortes.
- Narrador fala com "tu", em frases curtas. História de escola de poderes: apresenta o herói e o elemento dele, mostra o poder num dia
  comum (acordar, corredor, aula, almoço), nasce a rixa, e termina em **batalhas no Coliseu**, da mais fácil para a mais absurda.
- A luta final se ganha com uma ideia, não com mais força. Sempre tem uma piada recorrente (aqui: pudim e travesseiro), um fato
  de ciência de verdade em cada cena, e a pergunta final "Qual elemento tu queria ter?" com um gancho.
- Um plano novo a cada 1 a 3 segundos; câmera nunca parada; todo golpe tem preparação, clarão, tremida e pausa curta.
- Legenda grande, em maiúsculas, um pedaço por vez, com a palavra importante em amarelo; altura entre .12 e .75 da tela (abaixo disso o
  nome e a descrição do TikTok cobrem) e nunca em cima de rosto ou número. Números na tela (kg, km/h, g) e faixa do elemento.
- Nomes, roteiro, desenhos, voz e som são **nossos**. Vídeo de referência serve para ritmo e linguagem; não copiar texto, personagem, áudio nem @.

## Como criar uma história nova

1. `historias/NN-nome/roteiro.json`: as falas (`/` separa os pedaços da legenda, `*palavra*` fica amarela, o número é a pausa depois).
2. `python3 ferramentas/narrar.py historias/NN-nome` gera `narracao.flac` e `tempo.json` (precisa do modelo Kokoro em `KOKORO_DIR`).
3. `historias/NN-nome/cenas.js` e `cenas/*.js`: cada plano é `[id, início, () => { monta; return { cena, quadro(t, T, D) } }]`.
   O início vem da fala: `F0('id da fala', pedaço) - .1`. Copie a história 01 como modelo.
4. Confira antes de renderizar tudo: `node ferramentas/renderizar.mjs NN-nome --saida /tmp/x --amostra plano:A1,A2:5 --folha /tmp/x.jpg --escala .3`.
5. `historias/NN-nome/som.py`: `efeitos(M, P, F)` e `musica(M, P, F)`, presos ao início de cada plano (`P['A1']`) e fala (`F('id', 1)`).
6. `ferramentas/montar.sh NN-nome pasta` renderiza, mixa e cria o MP4 (uns 25 minutos sem placa de vídeo; se parar, rode de novo que continua).

O `three` vem do npm; aponte `THREE_DIR` para a pasta `three/build`. Quadros, modelos de voz e vídeos prontos não vão para o repositório.

## Peças prontas (reaproveite)

- `motor/personagem.js`: Téo (gravidade), Dante (fogo), Íris (gelo), Zeca (raio), professora e `aluno(semente)`; poses, rostos, andar, sentar.
- `motor/cenarios.js`: quarto, pátio, corredor, sala, refeitório, Coliseu por dentro e por fora, e objetos.
- `motor/efeitos.js`: sol, chama, raio, gelo, fumaça, cacos, penas, rachadura, cratera, anel. `lente()` em `motor/direcao.js` faz o buraco negro.
- `motor/legendas.js`: legenda, faixa do elemento, medida, placar, balão de pancada. `motor/som.py`: efeitos e instrumentos sintetizados.

## Cuidados que já deram trabalho

- A tela é estreita: meia largura visível = distância × tan(fov/2) × 0,5625. Confira se ninguém ficou cortado.
- Sobrancelha: `sobr.ang` negativo é bravo, positivo é triste. Lente perto de rosto: `f` até 0,13, senão deforma.
- Voz sempre bem acima do fundo (uns 12 dB na faixa da fala). `mixar.py` já abaixa a música quando o narrador fala.
