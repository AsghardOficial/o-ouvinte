# O Ouvinte

Jogo de terror em primeira pessoa que roda no navegador. A casa dos Moura está abandonada desde 1987, e alguma coisa mora lá dentro. Ela não enxerga: caça pelo som. O microfone, os passos, as portas e as tábuas que rangem chamam o monstro.

## Modos

- **Modo história**: 4 capítulos (A casa dos Moura, O rádio, Silêncio e O quintal).
  - Um prólogo animado de 1987 passa antes do primeiro capítulo.
  - Um **narrador com voz neural** conta o prólogo, o epílogo, o título e a abertura de cada capítulo. A legenda acende palavra por palavra no ritmo da voz, e a música abaixa enquanto ele fala.
    - Há uma voz masculina e uma feminina. Nas configurações (aba Som) dá para escolher, ouvir uma amostra ou desligar o narrador.
  - Cada capítulo tem cenas de cinema na abertura, no meio e no fim.
  - Pela casa há bilhetes, **8 fitas cassete** e **4 fotografias** espalhados. Juntando as 12, o final secreto aparece.
    - As fitas tocam as gravações com as vozes dos personagens (Artur, Helena, Clara e Davi), com chiado de fita.
  - O último capítulo termina com o epílogo animado e os créditos.
  - Na tela de capítulos você pode reler a coleção, rever o prólogo e, depois de zerar, o final e os créditos.
- **Sobreviver sozinho**: ache 5 chaves e fuja pela porta da frente.
- **Multiplayer online** (PeerJS): sala para até 5 pessoas, com voz. Vocês podem jogar a sobrevivência ou um capítulo da história em grupo.
- **Personagem e loja**: roupas, chapéus, acessórios, lanternas, peles e visuais do monstro.
  - Há uma coleção de homenagens a séries, animes, filmes e jogos (fan art, sem marcas registradas).
  - Os itens são comprados com as moedas que você ganha jogando.
- **Configurações**: gráfico (baixa, alta, ultra ou máximo), pacote HD, volumes, narrador, microfone, sensibilidade e acessibilidade (legendas, sustos suaves, alto contraste, brilho…).

## Como rodar

O jogo é um único `index.html` acompanhado da pasta `assets/`, com cerca de 225 MB de conteúdo de alta qualidade.

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

- Por um servidor HTTP (ou publicado num site, como o GitHub Pages), o jogo baixa o **pacote HD**:
  - texturas PBR,
  - o monstro e o personagem esculpidos,
  - os sons gravados,
  - a narração e as fitas.
- Aberto direto do arquivo (`file://`), o jogo também funciona, mas sem o pacote HD. Nesse caso ele usa as texturas e os sons gerados na hora.
- O microfone só funciona em `https://` ou em `localhost`.

## Pacote HD (`assets/`)

| Pasta | Conteúdo |
| --- | --- |
| `assets/tex/{512,1k,2k,4k}` | 39 materiais PBR (cor, normal e rugosidade): madeiras, gesso, tijolo, azulejo, tecidos, pele do monstro, pele humana, roupas (lona, jeans, couro, malha), cabelo e os dos móveis (nogueira envernizada, carvalho, veludo, esmalte com ferrugem, metal velho, papelão, linho e mármore). A resolução segue a qualidade escolhida. O 4K (gráfico Máximo) existe nas superfícies mais vistas: tábuas do chão, pele do monstro, pele humana e couro. |
| `assets/monstro` | O Ouvinte esculpido (campos de distância, malha adaptativa) e preso ao esqueleto animado, com veias, tendões, costelas e rugas. São três versões: baixa, alta e ultra (cerca de 460 mil triângulos). |
| `assets/personagem` | O explorador esculpido, com esqueleto, dedos articulados e olhos. Veste as roupas da loja. Duas versões: baixa e alta. |
| `assets/voz` | Narração em duas vozes (`alex` e `dora`) e as 8 fitas cassete. Baixa só na hora de tocar. |
| `assets/som` | 56 sons sintetizados, entre eles: chuva, vento, trovões, passos, tábuas, portas, respiração, rosnados e urros do monstro, sussurros e a trilha completa (menu, tensão, perseguição, caixinha de música, prólogo e epílogo). |
| `assets/manifesto.json` | Lista de tudo o que o carregador baixa. |

## Ferramentas (`tools/`)

Os assets são gerados por estes scripts Python, que usam `numpy`, `scipy`, `scikit-image`, `Pillow` e `ffmpeg`:

- `gerar_texturas.py`: texturas PBR. Com `TEX_N=4096` gera também o nível 4K dos materiais pedidos.
- `escultura.py`: o kit de escultura em campos de distância usado pelo monstro e pelo personagem.
- `gerar_monstro.py`: o monstro esculpido.
- `gerar_personagem.py`: o personagem esculpido.
- `gerar_narracao.py` e `g2p_ptbr.py`: a narração e as fitas.
  - A voz é o modelo neural [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache-2.0), rodando no `onnxruntime`.
  - O modelo não vai no repositório. Indique a pasta com `kokoro-v1.0.int8.onnx` e `voices-v1.0.bin`: `KOKORO_DIR=/pasta python3 tools/gerar_narracao.py`.
  - A fonética do português (`g2p_ptbr.py`) foi portada das regras do [vozz](https://github.com/Pedro21062014/vozz) (Apache-2.0).
- `gerar_sons.py`: sons e música. Para refazer só alguns, passe os nomes: `python3 tools/gerar_sons.py chuva urro1`.
- `manifesto.py`: rode sempre que mudar algum asset.

## Controles

| Tecla | Ação |
| --- | --- |
| WASD / mouse | andar e olhar |
| Shift | correr (faz barulho) |
| C | agachar |
| F | lanterna |
| E | pegar, abrir gavetas e esconder-se |
| G | jogar garrafa |
| Clique | atirar (com a espingarda) |
| V | gritar (sem microfone) |
| Esc | pausar |

No celular, aparecem um joystick e botões na tela. Use fone de ouvido: o som é 3D.
