# Laboratório do Caos

Parquinho de física em pixel art com um boneco branco numa sala de teste. O jogo inteiro é o arquivo `index.html`: abre no navegador, sem internet.

## Como jogar
- Toque em **JOGAR** e toque na cena para usar o item da vez.
- O quadrado grande embaixo, à esquerda, abre o menu: **ITENS** (objetos, poderes, bonecos e busca), **MUNDO** (mapas, clima e limpar) e **OPÇÕES**.
- **Luta** (**ITENS > PODERES > LUTA**): **Duelo** põe dois bonecos para lutar sozinhos, com barras de vida, raios que se empurram e domínio próprio; **Despertar** dá uma de quatro formas a um boneco; **Choque de domínios** abre dois domínios juntos (toque num lado para empurrar). **Esfera Nula**, **Flecha do Sol** e **Espada do Juízo** ficam em **ANIME**.
- **Contar golpes**: sequência com nota de D a SSS. Liga e desliga em **OPÇÕES**.
- **Domínios**: em **ITENS > PODERES > DOMÍNIOS**. Toque no boneco: o selo se fecha, a sala vira outro lugar e o golpe acerta todo mundo. São dez: Céu Sem Fim, Templo das Lâminas, Noite Líquida, Maré Sem Fim, Mil Mãos, Roleta da Sorte, Sino Submerso, Relojoeiro, Forja Rubra e Jardim de Papel.
- **Mapa das misturas**: dois toques no fogão (ou na fôrma gelada) ligam e desligam. Toque em **PEGAR** para levantar a tigela, arraste até a panela e solte: ela vira e volta sozinha.
- Ao lado dele: mão (segure e arraste), borracha e recomeçar. À direita: tamanho ou girar.
- Em cima: pausa, velocidade, **CURAR**, **LIMPAR**, desfazer, menu e **CAOS** (um acontecimento sorteado).
- Nas salas do laboratório, toque no botão da parede para ligar a máquina.

## Misturas
São 209 materiais. Em **ITENS** > **PODERES** ficam **LÍQUIDOS**, **PÓS**, **CORES** e **POTES**. O mapa **Misturas** já vem com os potes prontos. Algumas receitas:
- **Achocolatado**: Leite + Chocolate em pó.
- **Slime**: Cola + Corante (a cor que quiser) + Água boricada. Depois: Glitter, Espuma de barbear, Bolinhas de isopor ou Limalha de ferro.
- **Pasta de elefante**: no Frasco de ciência, Água oxigenada + Detergente + Corante e, por último, Iodeto de potássio ou Fermento.
- **Vulcão**: Vinagre + Corante + Bicarbonato.
- **Brigadeiro**: na Panela no fogão, Leite condensado + Chocolate em pó.

O caderno (**OPÇÕES**) dá a dica de cada descoberta. São experiências de jogo: na vida real, só com um adulto, e nunca misture produtos de limpeza.

## Para mexer no código
Edite os arquivos em `fontes/` (não o `index.html`) e rode `python3 montar.py`.
- Testes: `node testes/misturas.mjs` (cada receita), `node testes/elementos.mjs`, `node testes/corpos.mjs`, `node testes/boneco.mjs 1` (também `2` e `3`), `node testes/salas.mjs`, `node testes/caos.mjs`, `node testes/dominios.mjs`, `node testes/tudo.mjs todos 0 1`.
- As salas do laboratório têm miniatura desenhada (`mini`). Mudou outro mapa? `node ferramentas/capas.mjs` refaz as fotos; rode `montar.py` de novo.
