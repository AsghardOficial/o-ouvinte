# O Ouvinte — como trabalhar neste jogo

## Regra combinada com quem cuida do jogo: publicar sem precisar pedir

Quando um **conjunto** de melhorias estiver pronto e testado (não precisa publicar cada coisinha, é quando
a leva de mudanças fica completa), publique direto, sem esperar pedido:

1. Suba a versão em 0,1 (`<div id="versaoJogo">` no `index.html`).
2. Confira que nenhum segredo nem dado pessoal entrou em nenhum arquivo e que o `index.html` tem menos de
   25.000.000 bytes.
3. Faça o commit e envie para a branch de trabalho e para o `main` (o GitHub Pages publica o `main`).
   Só avanço normal (nunca forçar o envio).
4. Confira que a publicação do site terminou com sucesso e avise, em português simples, a versão nova.

Nunca publique algo pela metade ou que quebre o jogo.

## Cuidados

- Edite os fontes (`motor/`, `temporada2/`, `parte2/`) e rode `tools/montar_motor.py`,
  `tools/montar_temporada2.py` ou `tools/montar_parte2.py`: o código dentro do `index.html` é compactado.
- Arquivo novo em `assets/` usa nome novo (o navegador guarda o antigo).
- Responda em português simples e curto, com o nome exato dos botões.
