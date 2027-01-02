/* ============================================================================
   16_caderno: o caderno de descobertas. Toda reacao de verdade que acontece no
   jogo vira uma pagina, com uma explicacao curta de como e na vida real.
   ========================================================================== */
const guarda = { // memoria do aparelho (se o navegador nao deixar, o jogo segue sem guardar)
  le(k, padrao) { try { const v = JSON.parse(localStorage.getItem('trapinho.' + k)); return v === null || v === undefined ? padrao : v; } catch (e) { return padrao; } },
  poe(k, v) { try { localStorage.setItem('trapinho.' + k, JSON.stringify(v)); } catch (e) { /* sem espaco ou sem permissao */ } },
};
const CADERNO = [], PAGINA = {};
const pag = (secao, id, icone, nome, pista, fato) => { const p = { secao, id, icone, nome, pista, fato }; CADERNO.push(p); PAGINA[id] = p; };

/* ---------- misturas ---------- */
pag('Misturas', 'oleo', 'e_oleo', 'Óleo boia na água', 'Jogue água em cima do óleo.', 'O óleo é mais leve e não se mistura: a água desce e o óleo fica em cima.');
pag('Misturas', 'salgada', 'e_sal', 'Água salgada', 'Ponha sal na água.', 'O sal some, mas continua lá: ele se dissolveu.');
pag('Misturas', 'mercurio', 'e_mercurio', 'Mercúrio afunda tudo', 'Derrame mercúrio na água.', 'É um metal líquido 13 vezes mais pesado que a água. Até ferro boia nele!');
pag('Misturas', 'gordura', 'e_sabao', 'Tchau, gordura', 'Detergente contra óleo.', 'O detergente gruda no óleo e na água ao mesmo tempo. Assim a gordura vai embora.');
pag('Misturas', 'bolha', 'e_sabao', 'Bolhas de sabão', 'Misture água e detergente.', 'O sabão deixa a água elástica. Ela vira uma pele fininha cheia de ar.');
pag('Misturas', 'lama', 'e_lama', 'Lama', 'Terra e água.', 'A água entra entre os grãos de terra e eles escorregam uns nos outros.');
pag('Misturas', 'concreto', 'e_cimento', 'Concreto', 'Molhe o cimento e espere.', 'O cimento não seca: ele reage com a água e endurece, até debaixo dela.');
pag('Misturas', 'esponja', 'e_esponja', 'Esponja cheia', 'Encoste uma esponja na água.', 'Os furinhos da esponja puxam a água para dentro.');
pag('Misturas', 'planta', 'e_semente', 'Brotou!', 'Semente, terra e água.', 'A semente só acorda quando bebe água. As plantas crescem bebendo mais.');
pag('Misturas', 'ferrugem', 'e_metal', 'Ferrugem', 'Deixe o metal na água salgada.', 'O sal ajuda a ferrugem a comer o ferro muito mais depressa.');

pag('Misturas', 'coalhada', 'e_leite', 'Leite talhado', 'Ponha vinagre no leite.', 'O azedo junta a proteína do leite em gruminhos. A ricota começa assim.');

/* ---------- laboratorio ---------- */
pag('Laboratório', 'vulcao', 'e_vinagre', 'Vulcão de feira', 'Vinagre com bicarbonato.', 'Os dois reagem e soltam gás carbônico: a espuma sobe e transborda.');
pag('Laboratório', 'menta', 'e_menta', 'Chafariz de refrigerante', 'Bala de menta no refrigerante.', 'A bala é cheia de furinhos: todo o gás do refrigerante sai de uma vez.');
pag('Laboratório', 'acido', 'e_acido', 'Ácido', 'Pingue ácido em alguma coisa.', 'O ácido desmancha o material aos poucos. Vidro resiste bem.');
pag('Laboratório', 'acidometal', 'e_acido', 'Ácido no metal', 'Pingue ácido no metal.', 'Além de comer o metal, solta hidrogênio, que pega fogo fácil.');
pag('Laboratório', 'neutro', 'e_bicarb', 'Ácido vencido', 'Jogue bicarbonato no ácido.', 'O bicarbonato anula o ácido. Sobram água, sal e gás carbônico.');
pag('Laboratório', 'sodio', 'e_sodio', 'Sódio na água', 'Um pedacinho de sódio na água.', 'Esse metal reage com a água, solta hidrogênio e pega fogo sozinho.');
pag('Laboratório', 'eletrolise', 'e_faisca', 'Água vira gás', 'Dê muito choque na água.', 'A eletricidade separa a água em hidrogênio e oxigênio.');
pag('Laboratório', 'co2', 'e_co2', 'Fogo sufocado', 'Gás carbônico ou bicarbonato no fogo.', 'O gás carbônico é pesado e afasta o ar. Sem oxigênio a chama morre.');
pag('Laboratório', 'oxigenio', 'e_oxi', 'Oxigênio no fogo', 'Solte oxigênio perto da chama.', 'O oxigênio não queima, mas faz tudo queimar com muito mais força.');

/* ---------- cozinha ---------- */
pag('Cozinha', 'achocolatado', 'e_cacau', 'Achocolatado', 'Leite com chocolate em pó.', 'O pó se espalha em grãozinhos tão pequenos que o leite inteiro muda de cor e de gosto.');
pag('Cozinha', 'chocoagua', 'e_cacau', 'Chocolate sem leite', 'Chocolate em pó na água.', 'Era assim que os povos maias e astecas bebiam: com água, e sem açúcar.');
pag('Cozinha', 'leitepo', 'e_leitepo', 'Leite de volta', 'Leite em pó na água.', 'Leite em pó é leite que perdeu a água. É só devolver.');
pag('Cozinha', 'cafe', 'e_cafepo', 'Cafezinho', 'Café em pó na água quente.', 'A água quente arranca a cor, o cheiro e a cafeína do pó.');
pag('Cozinha', 'cha', 'e_erva', 'Chá', 'Chá em folhas na água quente.', 'Chá preto e chá verde vêm da mesma planta.');
pag('Cozinha', 'cafeleite', 'e_cafe', 'Café com leite', 'Café e leite no mesmo copo.', 'A gordura do leite deixa o café menos amargo.');
pag('Cozinha', 'capuccino', 'e_cacau', 'Cappuccino', 'Café com leite e chocolate.', 'O nome vem da cor da roupa dos frades capuchinhos.');
pag('Cozinha', 'chalimao', 'e_limao', 'O chá clareou', 'Pingue limão no chá.', 'O azedo muda a cor natural do chá.');
pag('Cozinha', 'aguadoce', 'e_acucar', 'Água doce', 'Açúcar na água.', 'O açúcar some da vista, mas cada pedacinho continua ali.');
pag('Cozinha', 'calda', 'e_acucar', 'Calda grossa', 'Mais açúcar na água com açúcar.', 'Cabem quase duas xícaras de açúcar em uma de água.');
pag('Cozinha', 'caramelo', 'e_acucar', 'Caramelo', 'Esquente o açúcar.', 'Perto de 170 graus ele derrete, escurece e ganha outro gosto.');
pag('Cozinha', 'bala', 'e_caramelo', 'Bala dura', 'Deixe o caramelo esfriar.', 'Bala é como vidro de açúcar: endurece sem virar cristal.');
pag('Cozinha', 'leitedoce', 'e_leite', 'Leite docinho', 'Açúcar no leite.', 'É a base do sorvete. Agora esfrie!');
pag('Cozinha', 'sorvete', 'e_sorvete', 'Sorvete', 'Congele leite com açúcar.', 'O açúcar não deixa congelar tudo, e por isso ele fica macio.');
pag('Cozinha', 'picole', 'e_laranja', 'Picolé', 'Congele um suco.', 'Um menino de 11 anos inventou o picolé ao esquecer um copo de suco no frio.');
pag('Cozinha', 'sorvetenitro', 'e_nitrogenio', 'Sorvete instantâneo', 'Nitrogênio líquido no leite com açúcar.', 'Gela tão rápido que o sorvete fica lisinho. Só adulto treinado faz.');
pag('Cozinha', 'milkshake', 'e_sorvete', 'Milk-shake', 'Sorvete com leite.', 'Bater põe ar na mistura, e ela cresce.');
pag('Cozinha', 'vacapreta', 'e_refri', 'Vaca-preta', 'Sorvete no refrigerante.', 'O gás agarra na gordura do sorvete e sobe em espuma.');
pag('Cozinha', 'leitecondensado', 'e_leitecon', 'Leite condensado', 'Leite em pó no leite com açúcar.', 'É leite com pouca água e muito açúcar. Assim ele dura mais.');
pag('Cozinha', 'doceleite', 'e_leitecon', 'Doce de leite', 'Esquente o leite condensado.', 'O açúcar e a proteína do leite reagem no calor e ficam marrons.');
pag('Cozinha', 'massabrigadeiro', 'e_cacau', 'Massa de brigadeiro', 'Chocolate em pó no leite condensado.', 'Falta só o fogo.');
pag('Cozinha', 'brigadeiro', 'e_leitecon', 'Brigadeiro', 'Esquente a massa de brigadeiro.', 'Nasceu no Brasil nos anos 1940. A água evapora e ele desgruda da panela.');
pag('Cozinha', 'mousse', 'e_limao', 'Mousse de limão', 'Limão no leite condensado.', 'O azedo engrossa a proteína do leite. Nem precisa de fogo.');
pag('Cozinha', 'chantilly', 'e_creme', 'Chantilly', 'Açúcar no creme de leite.', 'A gordura do creme segura bolhas de ar.');
pag('Cozinha', 'manteiga', 'v_colher', 'Manteiga', 'Bata o creme de leite com a Colher.', 'De tanto bater, a gordura se junta e solta a água.');
pag('Cozinha', 'manteigaderrete', 'e_manteiga', 'Manteiga derretida', 'Esquente a manteiga.', 'Ela amolece perto de 34 graus.');
pag('Cozinha', 'ganache', 'e_choco', 'Ganache', 'Chocolate derretido no creme de leite.', 'É o recheio das trufas.');
pag('Cozinha', 'suco', 'e_sucopo', 'Suco', 'Suco em pó na água.', 'O pó leva cor, açúcar e um azedinho.');
pag('Cozinha', 'limonada', 'e_limao', 'Limonada', 'Limão, água e açúcar.', 'O açúcar não tira o azedo: ele engana a língua.');
pag('Cozinha', 'soro', 'e_sal', 'Soro caseiro', 'Uma pitada de sal na água com açúcar.', 'O açúcar ajuda o corpo a puxar o sal e a água. Essa mistura salva muitas vidas.');
pag('Cozinha', 'aguagas', 'e_gasosa', 'Água com gás', 'Faça gás carbônico passar pela água.', 'Parte do gás se dissolve. É ele que faz cócegas na língua.');
pag('Cozinha', 'refricaseiro', 'e_refri', 'Refrigerante caseiro', 'Açúcar na água com gás.', 'Refrigerante é isso, mais cor e aroma.');
pag('Cozinha', 'sacudir', 'e_refri', 'Não sacuda!', 'Mexa o refrigerante com a Colher.', 'Sacudir cria bolhinhas, e o gás foge por elas de uma vez.');
pag('Cozinha', 'pipoca', 'e_milho', 'Pipoca', 'Esquente o milho.', 'A água dentro do grão vira vapor e estoura a casca, perto de 180 graus.');
pag('Cozinha', 'pipocadoce', 'e_caramelo', 'Pipoca doce', 'Pipoca no caramelo.', 'O caramelo quente gruda e vira uma casquinha quando esfria.');
pag('Cozinha', 'massa', 'e_farinha', 'Massa de pão', 'Farinha com água.', 'As proteínas da farinha formam uma rede elástica: o glúten.');
pag('Cozinha', 'cresce', 'e_fermento', 'A massa cresceu', 'Fermento na massa.', 'O fermento é vivo! Ele come o açúcar e solta gás, que estufa a massa.');
pag('Cozinha', 'fermenta', 'e_fermento', 'Fermento com fome', 'Fermento na água com açúcar.', 'As bolhas são o gás que ele solta enquanto come.');
pag('Cozinha', 'pao', 'e_farinha', 'Pão quentinho', 'Esquente a massa de pão.', 'O calor endurece a rede de glúten com as bolhas dentro.');
pag('Cozinha', 'massabolo', 'e_ovo', 'Massa de bolo', 'Farinha com ovo ou com leite.', 'O ovo segura tudo junto quando o bolo assa.');
pag('Cozinha', 'bolochoco', 'e_cacau', 'Bolo de chocolate', 'Chocolate em pó na massa de bolo.', 'O chocolate em pó vem da semente torrada do cacau.');
pag('Cozinha', 'bolo', 'e_ovo', 'Bolo', 'Esquente a massa de bolo.', 'A massa firma de fora para dentro. Abrir o forno cedo faz murchar.');
pag('Cozinha', 'ovofrito', 'e_ovo', 'Ovo mexido', 'Esquente o ovo.', 'No calor a proteína se desenrola e se prende: o ovo endurece e não volta mais.');
pag('Cozinha', 'maionese', 'e_ovo', 'Maionese', 'Ovo com óleo.', 'A gema faz o óleo e a água ficarem juntos.');
pag('Cozinha', 'rose', 'e_ketchup', 'Molho rosé', 'Ketchup com maionese.', 'Vermelho com branco dá rosa.');
pag('Cozinha', 'molho', 'v_colher', 'Molho de salada', 'Bata óleo com vinagre usando a Colher.', 'Eles se juntam por pouco tempo. Parou de bater, separa de novo.');
pag('Cozinha', 'gelatinamole', 'e_gelpo', 'Gelatina mole', 'Gelatina em pó na água quente.', 'O calor solta os fios de colágeno.');
pag('Cozinha', 'gelatina', 'e_gelatina', 'Gelatina', 'Esfrie a gelatina mole.', 'No frio os fios formam uma rede que prende a água.');
pag('Cozinha', 'mingau', 'e_amido', 'Mingau', 'Amido com leite quente.', 'No calor o amido incha, estoura e engrossa tudo.');
pag('Cozinha', 'iogurte', 'e_iogurte', 'Iogurte', 'Um pouco de iogurte em leite morno.', 'As bactérias boas comem o açúcar do leite e o deixam azedinho e firme.');
pag('Cozinha', 'filtro', 'e_peneira', 'Coado', 'Passe uma mistura pelo Coador.', 'O buraquinho deixa a água passar e segura o pó.');

/* ---------- cores ---------- */
pag('Cores', 'corante', 'c_azul', 'Cor na água', 'Pingue corante em um líquido.', 'As partículas se espalham sozinhas até ficar tudo igual.');
pag('Cores', 'corverde', 'c_verde', 'Azul + amarelo = verde', 'Junte corante azul e amarelo.', 'Cada cor engole uma parte da luz. Sobra o verde.');
pag('Cores', 'corlaranja', 'c_laranja', 'Vermelho + amarelo = laranja', 'Junte corante vermelho e amarelo.', 'Mude a quantidade e saem muitos tons de laranja.');
pag('Cores', 'corroxo', 'c_roxo', 'Azul + vermelho = roxo', 'Junte corante azul e vermelho.', 'O roxo já foi tão caro que só reis usavam.');
pag('Cores', 'leitecolorido', 'e_leite', 'Leite mágico', 'Corantes no leite e uma gota de detergente.', 'O detergente corre atrás da gordura do leite e arrasta as cores.');
pag('Cores', 'descora', 'e_sanitaria', 'Sumiu a cor', 'Água sanitária em algo colorido.', 'Ela quebra a parte do corante que dá cor. Por isso mancha roupa.');
pag('Cores', 'carvaofiltro', 'e_carvao', 'Filtro de carvão', 'Carvão na água colorida.', 'O carvão é cheio de buraquinhos que prendem o corante. Filtros de água usam isso.');
pag('Cores', 'papelcor', 'e_papel', 'Papel pintado', 'Água colorida no papel.', 'O papel puxa a água pelos seus fiapos.');
pag('Cores', 'tintainvisivel', 'e_limao', 'Tinta invisível', 'Molhe o Papel com limão e depois esquente.', 'O limão queima antes do papel e aparece marrom. Espiões já usaram!');
pag('Cores', 'phacido', 'e_repolho', 'Ficou rosa!', 'Repolho roxo com vinagre ou limão.', 'O suco do repolho muda de cor com coisas azedas (ácidas).');
pag('Cores', 'phbase', 'e_repolho', 'Ficou verde!', 'Repolho roxo com bicarbonato.', 'Coisas básicas puxam a cor para o azul e o verde.');
pag('Cores', 'iodoamido', 'e_iodo', 'Detetive de amido', 'Iodo no amido, na farinha ou no pão.', 'O iodo entra nas espirais do amido e fica azul bem escuro.');
pag('Cores', 'iodovitamina', 'e_eferv', 'Mancha some', 'Vitamina C no iodo.', 'A vitamina C transforma o iodo em algo sem cor.');

/* ---------- slime ---------- */
pag('Slime', 'boricada', 'e_borico', 'Água boricada', 'Pó bórico na água.', 'É usada em alguns slimes caseiros. Não é de beber!');
pag('Slime', 'slime', 'e_slime', 'Slime!', 'Cola com água boricada.', 'O boro prende os fios da cola uns nos outros. Vira uma rede que estica.');
pag('Slime', 'slimecor', 'c_rosa', 'Slime colorido', 'Cola, corante e água boricada.', 'O corante fica preso dentro da rede.');
pag('Slime', 'slimefofo', 'e_barbear', 'Slime fofo', 'Slime com espuma de barbear.', 'São milhares de bolhinhas de ar presas.');
pag('Slime', 'slimeglitter', 'e_glitter', 'Slime de glitter', 'Slime com glitter.', 'Glitter é plástico cortado bem fininho, com brilho de espelho.');
pag('Slime', 'slimemag', 'e_ferro', 'Slime de ferro', 'Slime com limalha de ferro.', 'Um ímã forte consegue puxar esse slime.');
pag('Slime', 'slimecroc', 'e_isobol', 'Slime crocante', 'Slime com bolinhas de isopor.', 'O barulhinho é das bolinhas se esfregando.');
pag('Slime', 'slimeneon', 'e_neon', 'Slime que brilha', 'Slime com líquido brilhante.', 'Apague a Luz em MUNDO para ver melhor.');
pag('Slime', 'slimederrete', 'e_vinagre', 'Slime derretido', 'Vinagre no slime.', 'O azedo solta os fios. É o truque para tirar slime da roupa.');
pag('Slime', 'colacaseira', 'e_cola', 'Cola de leite', 'Bicarbonato no leite talhado.', 'A proteína do leite vira cola de verdade. Já foi usada em móveis.');
pag('Slime', 'oobleck', 'e_amido', 'Oobleck', 'Amido de milho com água.', 'Parece líquido, mas aperte depressa e ele endurece.');
pag('Slime', 'oobleckduro', 'e_oobleck', 'Bateu, endureceu', 'Jogue algo com força no oobleck.', 'Na pancada os grãos se travam. Dá até para correr em cima!');
pag('Slime', 'areiamodelar', 'e_glicerina', 'Areia de modelar', 'Glicerina na areia.', 'Uma película grudenta segura os grãos juntos.');
pag('Slime', 'nevefalsa', 'e_fralda', 'Neve de mentira', 'Pó de fralda na água.', 'Esse pó segura centenas de vezes o próprio peso em água.');
pag('Slime', 'nevesal', 'e_sal', 'A neve virou água', 'Sal na neve de mentira.', 'O sal puxa a água de volta para fora.');
pag('Slime', 'esferas', 'e_alginato', 'Bolinhas moles', 'Alginato na água com cálcio.', 'Forma uma pele na hora. Cozinheiros fazem bolinhas de suco assim.');
pag('Slime', 'borracha', 'e_latex', 'Borracha', 'Vinagre no látex.', 'O látex sai da seringueira, árvore da Amazônia.');

/* ---------- experiencias ---------- */
pag('Experiências', 'oxisabao', 'e_perox', 'Quase pronta', 'Água oxigenada com detergente.', 'Agora falta quem solte o oxigênio: fermento ou iodeto.');
pag('Experiências', 'elefante', 'e_iodeto', 'Pasta de elefante', 'Fermento ou iodeto na água oxigenada com detergente.', 'O oxigênio sai todo de uma vez e o detergente prende em espuma. Ela sai quente!');
pag('Experiências', 'elefantecor', 'c_laranja', 'Pasta colorida', 'Ponha corante antes de fazer a pasta de elefante.', 'O nome vem da brincadeira: parece pasta de dente para elefante.');
pag('Experiências', 'oxigenada', 'e_perox', 'Oxigênio escondido', 'Fermento na água oxigenada.', 'Ela se quebra em água e oxigênio. No machucado, é o sangue que faz isso.');
pag('Experiências', 'vulcaocor', 'c_vermelho', 'Vulcão vermelho', 'Corante no vinagre, depois bicarbonato.', 'O vulcão da feira de ciências fica igualzinho a lava.');
pag('Experiências', 'limaobicarb', 'e_limao', 'Limão que ferve', 'Bicarbonato no limão.', 'Não está quente: as bolhas são gás carbônico.');
pag('Experiências', 'efervescente', 'e_eferv', 'Efervescente', 'Vitamina C na água.', 'Dentro dela há um ácido seco e bicarbonato. Só reagem molhados.');
pag('Experiências', 'lampada', 'e_eferv', 'Lâmpada de lava', 'Água, óleo por cima e vitamina C.', 'O gás carrega gotas de água para cima. Ele escapa e elas caem.');
pag('Experiências', 'espumar', 'v_colher', 'Espuma', 'Mexa o detergente com a Colher.', 'Mexer prende ar na pele do sabão.');
pag('Experiências', 'bolhona', 'e_glicerina', 'Bolha gigante', 'Glicerina no detergente.', 'A glicerina não deixa a água secar, e a bolha dura mais.');
pag('Experiências', 'giz', 'e_giz', 'Giz que borbulha', 'Giz em pó no vinagre.', 'Giz e casca de ovo são feitos de cálcio. O azedo solta gás deles.');
pag('Experiências', 'toxico', 'e_sanitaria', 'Nunca misture!', 'Água sanitária com vinagre.', 'Solta um gás venenoso. Em casa, nunca misture produtos de limpeza.');
pag('Experiências', 'aguaazul', 'e_sulfato', 'Água azul', 'Sulfato de cobre na água.', 'O azul vem do cobre dissolvido.');
pag('Experiências', 'cristalazul', 'e_sulfato', 'Cristal azul', 'Ferva a água azul até secar.', 'Sem água, os pedacinhos se arrumam em cristal.');
pag('Experiências', 'cobre', 'e_ferro', 'Ferro vira cobre?', 'Ferro na água azul.', 'O ferro entra na água e o cobre sai dela. Eles trocam de lugar.');
pag('Experiências', 'galvaniza', 'e_faisca', 'Cobre com eletricidade', 'Dê choque na água azul.', 'É assim que se cobre uma peça com metal.');
pag('Experiências', 'sulfeto', 'e_enxofre', 'Ferro com enxofre', 'Junte os dois pós e esquente.', 'Depois de reagir, o ímã já não puxa: virou outra coisa.');
pag('Experiências', 'magacido', 'e_magnesio', 'Metal que borbulha', 'Magnésio no vinagre.', 'As bolhas são hidrogênio.');
pag('Experiências', 'limpaferrugem', 'e_vinagre', 'Adeus, ferrugem', 'Vinagre na ferrugem.', 'O azedo dissolve a ferrugem e deixa o ferro.');
pag('Experiências', 'magnesio', 'e_magnesio', 'Luz branca', 'Fogo no magnésio.', 'As primeiras fotos com flash usavam isso. Não olhe direto!');
pag('Experiências', 'enxofre', 'e_enxofre', 'Fogo azul do enxofre', 'Fogo no enxofre.', 'Solta um gás que irrita muito. Alguns vulcões têm esse fogo azul.');
pag('Experiências', 'fagulha', 'e_ferro', 'Chuva de faíscas', 'Fogo na limalha de ferro.', 'Em pó, o ferro queima. Estrelinha de festa é feita assim.');
pag('Experiências', 'poeira', 'e_farinha', 'Poeira perigosa', 'Farinha caindo perto do fogo.', 'Solta no ar, a farinha queima toda de uma vez. Moinhos já explodiram.');
pag('Experiências', 'alcoolverde', 'e_borico', 'Álcool diferente', 'Pó bórico no álcool.', 'Agora ponha fogo.');
pag('Experiências', 'fogoverde', 'e_borico', 'Fogo verde', 'Acenda o álcool com pó bórico.', 'Cada elemento tem a sua cor no fogo. A do boro é verde.');
pag('Experiências', 'chamaverde', 'e_cobrepo', 'Fogo que muda de cor', 'Cobre em pó no fogo.', 'Cobre pinta a chama de verde e azul. Os fogos de artifício usam metais.');
pag('Experiências', 'cal', 'e_cal', 'Cal que ferve', 'Cal viva na água.', 'Ela reage com a água e solta muito calor. Queima a pele.');
pag('Experiências', 'calturva', 'e_co2', 'Gás que aparece', 'Gás carbônico na água de cal.', 'A água fica branca. É o teste para achar esse gás, até no seu sopro.');
pag('Experiências', 'gesso', 'e_gessopo', 'Gesso', 'Gesso em pó na água. Espere.', 'Os cristais crescem e se agarram. Ele esquenta enquanto endurece.');
pag('Experiências', 'soda', 'e_soda', 'Água que queima', 'Soda cáustica na água.', 'Esquenta sozinha e fere a pele. Só adulto com proteção mexe.');
pag('Experiências', 'sabao', 'e_soda', 'Sabão em barra', 'Óleo na água com soda.', 'Gordura com soda vira sabão. Dá para reciclar óleo de fritura assim.');
pag('Experiências', 'cobracarvao', 'e_acido', 'Cobra de carvão', 'Ácido no açúcar.', 'O ácido arranca a água do açúcar e sobra carvão.');
pag('Experiências', 'calorquimico', 'e_cloreto', 'Calor na água', 'Cloreto de cálcio na água.', 'Bolsas que esquentam sozinhas usam truques assim.');
pag('Experiências', 'frioquimico', 'e_ureia', 'Frio na água', 'Ureia na água.', 'Dissolver rouba calor. Bolsas de gelo instantâneo funcionam assim.');
pag('Experiências', 'limpaagua', 'e_alumen', 'Água limpa de novo', 'Pedra-ume na lama. Mexa.', 'A sujeira se junta em flocos e desce. Estações de água fazem isso.');
pag('Experiências', 'isopor', 'e_acetona', 'Isopor sumindo', 'Acetona no isopor.', 'O isopor é quase todo ar. Ele murcha e vira uma gosma.');
pag('Experiências', 'geloquente', 'e_geloquente', 'Gelo quente', 'Uma pitada de sal no gelo quente.', 'Ele estava só esperando um empurrão para virar cristal. Chega a uns 50 graus.');
pag('Experiências', 'pulseira', 'e_lumia', 'Luz fria', 'Líquido de pulseira com água oxigenada.', 'A reação solta luz em vez de calor. Os vaga-lumes fazem parecido.');
pag('Experiências', 'ferrofluido', 'e_ferroflu', 'Ferrofluido', 'Limalha de ferro no óleo.', 'O de verdade usa grãos minúsculos. Foi criado para foguetes.');
pag('Experiências', 'castelo', 'e_areia', 'Castelo de areia', 'Água na areia.', 'Um pouco de água gruda os grãos. Água demais derruba tudo.');
pag('Experiências', 'areiamagica', 'e_areiamag', 'Areia que não molha', 'Areia mágica na água.', 'Cada grão tem uma capa que foge da água.');

/* ---------- fogo ---------- */
pag('Fogo', 'gasolina', 'e_gasolina', 'Gasolina em chamas', 'Gasolina e um pinguinho de fogo.', 'Quem queima é o vapor que sai dela. Por isso o fogo corre tão rápido.');
pag('Fogo', 'alcool', 'e_alcool', 'Chama azul', 'Ponha fogo no álcool.', 'A chama do álcool é azul e difícil de ver. Na vida real, isso é perigoso.');
pag('Fogo', 'oleofogo', 'e_oleo', 'Óleo pegando fogo', 'Esquente muito o óleo.', 'Ele demora para acender, mas depois queima por muito tempo.');
pag('Fogo', 'oleoagua', 'e_oleo', 'Água no óleo, jamais!', 'Jogue água no óleo em chamas.', 'A água vira vapor na hora e espalha o fogo. Na vida real, abafe com uma tampa.');
pag('Fogo', 'apagar', 'e_agua', 'Água apaga fogo', 'Jogue água no fogo.', 'A água rouba o calor e vira vapor. Sem calor, a chama acaba.');
pag('Fogo', 'polvora', 'e_polvora', 'Pólvora', 'Uma faísca na pólvora.', 'Ela já leva o próprio oxigênio misturado. Por isso queima de uma vez.');
pag('Fogo', 'termite', 'e_termite', 'Termite', 'Acenda a termite.', 'Pó de alumínio com ferrugem. Passa de 2.000 graus e derrete metal.');
pag('Fogo', 'gas', 'e_gas', 'Vazamento de gás', 'Encha um canto de gás e acenda.', 'Gás misturado com ar explode com uma faísca. Sentiu o cheiro? Abra a janela.');
pag('Fogo', 'hidrogenio', 'e_hidro', 'Hidrogênio', 'Acenda uma nuvem de hidrogênio.', 'É o gás mais leve que existe. Queima num estouro e vira água.');
pag('Fogo', 'nitro', 'e_nitro', 'Não balance!', 'Deixe nitro cair do alto.', 'Nitroglicerina explode só com uma pancada. Dela nasceu a dinamite.');
pag('Fogo', 'fogopano', 'e_fogo', 'Pano pega fogo', 'Fogo no boneco de pano.', 'Pano e algodão acendem fácil. Água ou extintor resolvem.');
pag('Fogo', 'ensopado', 'galao', 'Encharcado', 'Molhe o boneco de gasolina e chegue perto do fogo.', 'O pano segura a gasolina, e aí basta uma faísca.');
pag('Fogo', 'ferro', 'ferro', 'Ferro esquecido', 'Encoste o ferro quente no pano.', 'Metal quente parado no pano queima. Por isso não se deixa o ferro ligado.');
pag('Fogo', 'fogos', 'rojao', 'Flor de fogo', 'Solte um rojão.', 'As cores vêm dos metais: cobre faz azul, estrôncio faz vermelho.');

/* ---------- quente e frio ---------- */
pag('Quente e frio', 'ferve', 'calor', 'Água fervendo', 'Esquente a água até 100 graus.', 'Ela vira vapor e passa a ocupar uns 1.700 vezes mais espaço.');
pag('Quente e frio', 'evapora', 'e_sal', 'O sal fica', 'Ferva água salgada até secar.', 'A água vai embora no vapor, o sal não. É assim que se faz sal.');
pag('Quente e frio', 'derrete', 'e_gelo', 'Gelo derretendo', 'Esquente o gelo.', 'Acima de 0 grau ele vira água. E ele boia, porque é mais leve que ela.');
pag('Quente e frio', 'congela', 'frio', 'Água congelada', 'Esfrie muito a água.', 'Abaixo de 0 grau ela vira gelo e cresce um pouco.');
pag('Quente e frio', 'vidro', 'e_vidro', 'Areia vira vidro', 'Esquente areia até brilhar.', 'Vidro é areia derretida, a uns 1.700 graus.');
pag('Quente e frio', 'fundir', 'e_metaliq', 'Metal derretido', 'Esquente metal de verdade.', 'O ferro derrete perto de 1.540 graus e escorre como água.');
pag('Quente e frio', 'chocolate', 'e_choco', 'Chocolate mole', 'Esquente um pouquinho o chocolate.', 'Ele derrete perto de 34 graus: menos que a sua boca.');
pag('Quente e frio', 'lava', 'e_lava', 'Lava vira pedra', 'Jogue água na lava.', 'Quando esfria, a lava endurece. Muitas ilhas nasceram assim.');
pag('Quente e frio', 'choquetermico', 'e_vidro', 'Vidro rachado', 'Jogue água no vidro quente.', 'Uma parte encolhe antes da outra, e o vidro racha.');
pag('Quente e frio', 'salgelo', 'e_sal', 'Sal derrete gelo', 'Ponha sal no gelo.', 'Água com sal congela bem abaixo de 0 grau. Por isso jogam sal na neve das ruas.');
pag('Quente e frio', 'geloseco', 'e_geloseco', 'Fumaça de show', 'Gelo seco na água.', 'É gás carbônico congelado. Ele vira gás direto, sem derreter.');
pag('Quente e frio', 'nitrogenio', 'e_nitrogenio', '196 graus abaixo de zero', 'Nitrogênio líquido na água.', 'Congela quase tudo na hora e some no ar.');

/* ---------- eletricidade ---------- */
pag('Eletricidade', 'choqueagua', 'e_faisca', 'Choque na água', 'Eletricidade na água.', 'A água leva o choque longe. Nunca mexa em tomada com a mão molhada.');
pag('Eletricidade', 'correnteraio', 'tesla', 'Raio que pula', 'Use a Arma de choque com várias coisas juntas.', 'A eletricidade procura o caminho mais fácil e pula de uma coisa para outra.');

/* ---------- boneco ---------- */
pag('Boneco', 'osso', 'marreta', 'Osso quebrado', 'Uma pancada forte num braço ou perna.', 'Por dentro o boneco tem ossinhos. Consertar põe tudo no lugar.');
pag('Boneco', 'membro', 'tesoura', 'Desmontado', 'Arranque um braço ou uma perna.', 'As juntas aguentam bastante, mas não tudo.');
pag('Boneco', 'cabeca', 'machado', 'Perdeu a cabeça', 'Imagine…', 'Ele ainda dá uns passos antes de perceber.');
pag('Boneco', 'reviveu', 'desfib', 'De volta!', 'Use o Choque no peito em quem parou.', 'Um choque na hora certa faz o coração voltar ao ritmo.');
pag('Boneco', 'congelou', 'gelo', 'Boneco picolé', 'Congele o boneco inteiro.', 'Congelado ele não se mexe e fica duro como vidro.');
pag('Boneco', 'quebragelo', 'marreta', 'Em caquinhos', 'Bata num boneco congelado.', 'Muito frio deixa tudo quebradiço, até borracha.');
pag('Boneco', 'banana', 'banana', 'Escorregão', 'Deixe uma casca no caminho dele.', 'Sem atrito o pé foge, e o resto do corpo fica para trás.');
pag('Boneco', 'grampo', 'grampeador', 'Quadro na parede', 'Grampeie o boneco.', 'Um grampo só não segura muito. Vários seguram.');
pag('Boneco', 'abelha', 'colmeia', 'Fumaça acalma', 'Solte fumaça perto das abelhas.', 'Os apicultores fazem isso: com fumaça elas não sentem o cheiro de alarme.');

/* ---------- lugares ---------- */
pag('Lugares', 'lavado', 'e_sabao', 'Ciclo completo', 'Na Lavanderia, deixe o boneco na máquina até o fim.', 'Na centrifugação a máquina gira tão rápido que a água escapa das roupas.');
pag('Lugares', 'descarga', 'e_agua', 'Cano abaixo', 'No Banheiro, puxe a descarga com o boneco no vaso.', 'A água cai de uma vez, enche a curva do cano e puxa todo o resto junto.');
pag('Lugares', 'gato', 'peixe', 'Olha quem veio', 'Espere um pouco no Aquário.', 'No escuro, a pupila do gato abre quase o olho inteiro para caçar luz.');
pag('Lugares', 'forno', 'e_lava', 'Fim da linha', 'Na Fábrica, siga a esteira até o fim.', 'O aço só derrete perto dos 1.500 graus.');
pag('Lugares', 'geiser', 'e_vapor', 'Elevador de vapor', 'No Vulcão, fique em cima da chaminé.', 'Um gêiser é água fervendo embaixo da terra, empurrada pelo próprio vapor.');
pag('Lugares', 'pararaio', 'e_metal', 'Para-raios', 'Na Noite de tempestade, espere um raio cair na casa.', 'O metal dá ao raio um caminho fácil até o chão. Assim a casa fica inteira.');
pag('Lugares', 'raiochamado', 'raio', 'Raio na hora', 'Na Noite de tempestade, toque nas nuvens com a Mão.', 'O raio procura o caminho mais curto. Nunca se esconda debaixo de árvore.');
pag('Lugares', 'rodamaluca', 'boliche', 'Roda maluca', 'No Parquinho, ponha a roda-gigante na velocidade máxima.', 'Quanto mais rápido ela gira, mais tudo quer escapar para fora.');
pag('Lugares', 'lancamento', 'foguete', 'Três, dois, um…', 'Toque no foguete da Lua.', 'Sair da Lua gasta muito menos combustível do que sair da Terra.');
pag('Lugares', 'recorde', 'rolha', 'Bolinha de pano', 'Faça 3.000 pontos no Pinball.', 'O pinball só ganhou palhetas em 1947. Antes, era só torcer.');

/* ---------- poderes ---------- */
pag('Poderes', 'solar', 'solar', 'Sol inteiro', 'Solte o Canhão Solar com a carga cheia.', 'O Sol manda para a Terra, em uma hora, mais energia do que usamos em um ano.');
pag('Poderes', 'buraco', 'buraco', 'Faminto', 'Faça o Buraco Negro engolir bastante coisa.', 'De um buraco negro de verdade nem a luz consegue sair.');
pag('Poderes', 'cortes', 'corte', 'Fatiado', 'Acerte seis partes com um só Corte Silencioso.', 'Uma lâmina fina corta porque junta toda a força num risquinho.');
pag('Poderes', 'punhao', 'punho', 'Mão pesada', 'Use o Punho Colossal.', 'O chão treme porque a pancada viaja por dentro dele.');
pag('Poderes', 'rajada', 'rajada', 'Sessenta golpes', 'Segure a Rajada de Punhos até perder a conta.', 'Muitos golpes pequenos somam a força de um golpe enorme.');
pag('Poderes', 'cristal', 'cristal', 'Jardim de cristal', 'Use os Espinhos de Cristal.', 'Cristais de verdade também crescem do chão, mas levam milhares de anos.');
pag('Poderes', 'domo', 'domo', 'Peso da Lua', 'Espere o Domo Lunar acabar.', 'Na Lua você pesaria seis vezes menos.');
pag('Poderes', 'mente', 'mente', 'Ciranda', 'Levante oito coisas com a Mente Magnética.', 'Ímãs muito fortes fazem até sapo flutuar. Já testaram!');
pag('Poderes', 'meteoro', 'meteoro', 'Impacto', 'Chame um Meteoro.', 'Todo dia caem uns 40 mil quilos de poeira do espaço na Terra.');
pag('Poderes', 'fogonado', 'redemoinho', 'Tornado de fogo', 'Leve o Redemoinho até o fogo.', 'Existe mesmo: o ar quente sobe girando e carrega as chamas.');
pag('Poderes', 'portal', 'portal', 'Atalho', 'Passe alguma coisa pelo Portal.', 'A velocidade continua: quem entra caindo sai caindo.');
pag('Poderes', 'onda', 'onda', 'Maré alta', 'Use a Onda Gigante.', 'Em mar fundo, um tsunami viaja tão rápido quanto um avião.');
pag('Poderes', 'terremoto', 'terremoto', 'Tudo no chão', 'Segure o Terremoto por alguns segundos.', 'O chão é feito de placas enormes que andam alguns centímetros por ano.');
pag('Poderes', 'estrelas', 'estrelas', 'Céu na mão', 'Encha a Bola de Estrelas até o fim.', 'Toda a matéria do seu corpo já passou por dentro de uma estrela.');
pag('Poderes', 'espelhos', 'espelhos', 'Vai e volta', 'Use o Raio dos Espelhos.', 'A luz sai do espelho no mesmo ângulo em que entrou.');
pag('Poderes', 'tita', 'tita', 'Palma de pedra', 'Chame o Titã de Pedra.', 'Montanhas continuam crescendo: o Himalaia sobe alguns milímetros por ano.');
pag('Poderes', 'flor', 'flor', 'Flor de luz', 'Use a Flor de Cometa.', 'A cauda do cometa aponta sempre para longe do Sol.');
pag('Poderes', 'dominio', 'd_relogio', 'Outro lugar', 'Abra um domínio e espere ele fechar.', 'Cada domínio troca a sala inteira por um cenário que só existe enquanto ele dura.');
pag('Poderes', 'd_ceu', 'd_ceu', 'Cabeça cheia', 'Abra o Céu Sem Fim.', 'Nossa galáxia tem pelo menos cem bilhões de estrelas.');
pag('Poderes', 'd_templo', 'd_templo', 'Mil cortes', 'Abra o Templo das Lâminas.', 'Uma lâmina corta bem porque junta toda a força numa linha muito fina.');
pag('Poderes', 'd_sombra', 'd_sombra', 'Dentes no escuro', 'Abra a Noite Líquida.', 'Lobos conseguem andar mais de vinte quilômetros numa noite.');
pag('Poderes', 'd_praia', 'd_praia', 'Férias ruins', 'Abra a Maré Sem Fim.', 'Os tubarões já nadavam nos mares antes de existirem árvores.');
pag('Poderes', 'd_maos', 'd_maos', 'Por todos os lados', 'Abra as Mil Mãos.', 'Sua mão tem 27 ossos. As duas juntas têm um quarto dos ossos do corpo.');
pag('Poderes', 'd_sorte', 'd_sorte', 'Três iguais', 'Abra a Roleta da Sorte.', 'Cada sorteio é novo: a máquina não lembra do que saiu antes.');
pag('Poderes', 'despertar', 'despertar', 'Forma desperta', 'Use Despertar num boneco.', 'São quatro formas, cada uma com cabelo de luz, cor e golpe especial próprios.');
pag('Poderes', 'duelo', 'duelo', 'Duelo', 'Ponha dois bonecos para lutar.', 'Apanhar também enche a energia: quem está perdendo pode abrir o domínio primeiro.');
pag('Poderes', 'choque', 'choque', 'Choque de domínios', 'Abra um domínio com outro já aberto.', 'Os dois dividem a sala até um quebrar. Um toque empurra o lado tocado.');
pag('Poderes', 'nula', 'nula', 'Menos que nada', 'Solte a Esfera Nula carregada.', 'Duas forças opostas do mesmo tamanho se anulam.');
pag('Poderes', 'flecha', 'flecha', 'Coluna de fogo', 'Solte a Flecha do Sol.', 'O ar quente sobe porque fica mais leve que o ar frio em volta.');
pag('Poderes', 'juizo', 'juizo', 'Vem de cima', 'Chame a Espada do Juízo.', 'Quanto mais fina a ponta, maior a pressão no mesmo lugar.');
pag('Poderes', 'd_sino', 'd_sino', 'Badalada no fundo', 'Abra o Sino Submerso.', 'Na água o som viaja mais de quatro vezes mais rápido do que no ar.');
pag('Poderes', 'd_relogio', 'd_relogio', 'Doze batidas', 'Abra o Relojoeiro.', 'O balanço de um pêndulo quase não muda de tempo, mesmo quando ele balança menos.');
pag('Poderes', 'd_forja', 'd_forja', 'Ferro quente', 'Abra a Forja Rubra.', 'O ferro avisa a temperatura pela cor: vermelho, laranja, amarelo e quase branco.');
pag('Poderes', 'd_papel', 'd_papel', 'Dobra sobre dobra', 'Abra o Jardim de Papel.', 'Se desse para dobrar uma folha 42 vezes, a pilha passaria da Lua.');

const _sabe = new Set(guarda.le('caderno', []).filter(id => PAGINA[id]));
function descobre(id) { if (_sabe.has(id)) return; _sabe.add(id); const p = PAGINA[id]; if (!p) return; guarda.poe('caderno', [..._sabe]); avisar('descoberta', p); }
const sabe = id => _sabe.has(id);
function esqueceTudo() { _sabe.clear(); guarda.poe('caderno', []); }
