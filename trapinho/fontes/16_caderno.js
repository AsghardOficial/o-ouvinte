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
pag('Oficina', 'osso', 'marreta', 'Palito quebrado', 'Uma pancada forte num braço ou perna.', 'Por dentro o Trapinho tem palitos de madeira. Costurar conserta.');
pag('Oficina', 'membro', 'tesoura', 'Desmontado', 'Arranque um braço ou uma perna.', 'As costuras aguentam bastante, mas não tudo.');
pag('Oficina', 'cabeca', 'machado', 'Perdeu a cabeça', 'Imagine…', 'Ele ainda dá uns passos antes de perceber.');
pag('Oficina', 'reviveu', 'desfib', 'De volta!', 'Use o Choque no peito em quem parou.', 'Um choque na hora certa faz o coração voltar ao ritmo.');
pag('Oficina', 'congelou', 'gelo', 'Boneco picolé', 'Congele o boneco inteiro.', 'Congelado ele não se mexe e fica duro como vidro.');
pag('Oficina', 'quebragelo', 'marreta', 'Em caquinhos', 'Bata num boneco congelado.', 'Muito frio deixa tudo quebradiço, até borracha.');
pag('Oficina', 'banana', 'banana', 'Escorregão', 'Deixe uma casca no caminho dele.', 'Sem atrito o pé foge, e o resto do corpo fica para trás.');
pag('Oficina', 'grampo', 'grampeador', 'Quadro na parede', 'Grampeie o boneco.', 'Um grampo só não segura muito. Vários seguram.');
pag('Oficina', 'abelha', 'colmeia', 'Fumaça acalma', 'Solte fumaça perto das abelhas.', 'Os apicultores fazem isso: com fumaça elas não sentem o cheiro de alarme.');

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

const _sabe = new Set(guarda.le('caderno', []).filter(id => PAGINA[id]));
function descobre(id) { if (_sabe.has(id)) return; _sabe.add(id); const p = PAGINA[id]; if (!p) return; guarda.poe('caderno', [..._sabe]); avisar('descoberta', p); }
const sabe = id => _sabe.has(id);
function esqueceTudo() { _sabe.clear(); guarda.poe('caderno', []); }
